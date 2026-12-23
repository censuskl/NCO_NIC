import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter } from 'k6/metrics';

const failures = new Counter('asset_failures');
const functionalFailures = new Counter('functional_failures');
const BASE_URL = (__ENV.BASE_URL || '').replace(/\/$/, '');
const TARGET_VUS = Number(__ENV.TARGET_VUS || 100);
const HOLD = __ENV.HOLD || '5m';
const RAMP = __ENV.RAMP || '3m';

if (!BASE_URL) {
  throw new Error('Set BASE_URL, for example https://USERNAME.github.io/REPOSITORY/');
}

export const options = {
  scenarios: {
    cold_sessions: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: RAMP, target: TARGET_VUS },
        { duration: HOLD, target: TARGET_VUS },
        { duration: '1m', target: 0 },
      ],
      gracefulRampDown: '30s',
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.005'],
    'http_req_duration{asset:html}': ['p(95)<2000'],
    'http_req_duration{asset:json}': ['p(95)<3000'],
    asset_failures: ['count==0'],
    functional_failures: ['count==0'],
  },
  userAgent: 'NCO-NIC-Ready-Reckoner-k6-load-test',
};

function get(path, asset) {
  const response = http.get(`${BASE_URL}/${path}`, {
    tags: { asset },
    timeout: '30s',
  });
  const ok = check(response, {
    [`${asset} returns HTTP 200`]: r => r.status === 200,
  });
  if (!ok) failures.add(1, { asset });
  return response;
}

export default function () {
  const html = get('', 'html');
  const htmlOk = check(html, { 'HTML contains app title': r => r.body && r.body.includes('NCO') });
  if (!htmlOk) functionalFailures.add(1, { asset: 'html' });

  get('styles.css', 'css');
  get('app.js', 'js');
  get('manifest.webmanifest', 'manifest');
  get('icons/icon-192.png', 'icon');
  const nco = get('data/nco.json', 'json');
  const ncoOk = check(nco, { 'NCO JSON parses': r => {
    try { const rows = JSON.parse(r.body); return Array.isArray(rows) && rows.length === 436; }
    catch (_) { return false; }
  }});
  if (!ncoOk) functionalFailures.add(1, { asset: 'nco-json' });

  // Approximate half the visitors opening Q21 during their session.
  if (__VU % 2 === 0) {
    const nic = get('data/nic.json', 'json');
    const nicOk = check(nic, { 'NIC JSON parses': r => {
      try { const rows = JSON.parse(r.body); return Array.isArray(rows) && rows.length === 464; }
      catch (_) { return false; }
    }});
    if (!nicOk) functionalFailures.add(1, { asset: 'nic-json' });
  }

  // Keep each virtual user in one session; do not repeat the initial asset download.
  sleep(3600);
}
