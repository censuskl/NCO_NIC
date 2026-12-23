# NCO–NIC Ready Reckoner — GitHub Pages build (25,000-user readiness)

A static bilingual Progressive Web App for Census Population Enumeration:

- Q20 — Occupation (NCO)
- Q21 — Nature of Industry, Trade or Service (NIC)

## This build is prepared for GitHub Pages

This package is structured for publishing from the **repository root**. It does not require Cloudflare, Wrangler, Node.js, a database, a backend, or secrets.

### Important changes in this build

1. **GitHub Pages project-path support:** all app assets, datasets, manifest references and service-worker registration use repository-relative paths. This supports URLs such as `https://USERNAME.github.io/REPOSITORY/`.
2. **Lazy dataset loading:** NCO loads on first visit; NIC loads only when the user opens Q21. This avoids forcing every visitor to download both large datasets immediately.
3. **Search index prepared once:** normalized search text is precomputed when each dataset is loaded, rather than normalizing every description on every keystroke.
4. **Service-worker cache:** the small app shell is precached; each dataset is cached when first requested. The cache version is incremented for this release.
5. **Static-only delivery:** search and filtering run on the visitor's device. Search keystrokes do not generate server requests.
6. `.nojekyll` included for predictable static asset publishing.

## Publish on GitHub Pages

1. Create or open the target GitHub repository.
2. Upload **the contents of this folder** to the repository root (not the enclosing folder).
3. Commit the files to the `main` branch.
4. Open **Settings → Pages**.
5. Under **Build and deployment**, choose **Deploy from a branch**.
6. Select branch `main` and folder `/ (root)`, then Save.
7. Wait for the Pages deployment to finish. Open the published URL and test both Q20 and Q21.

Do not publish the old `public/` folder as a subfolder. `index.html` must be in the selected publishing root.

## Capacity and limits — read before a 25,000-user event

This is a static site and is a much better fit for GitHub Pages than a server-backed search application. Nevertheless, this package **does not certify or guarantee 25,000 simultaneous users**. GitHub Pages publishes a soft bandwidth limit of 100 GB/month, a 1 GB published-site size limit, and says rate limits may apply. See:

- https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits

Approximate dataset sizes in this release:

| Dataset | Raw JSON | gzip estimate |
|---|---:|---:|
| NCO | 591,760 bytes | 105,717 bytes |
| NIC | 843,338 bytes | 143,347 bytes |
| Both | 1,435,098 bytes | 249,064 bytes |

The gzip figures are local estimates, not a measurement of GitHub's actual transfer encoding. Browser requests for the initial app shell plus NCO are smaller than downloading both datasets. Visitors opening Q21 will additionally download NIC once. Repeat visits can use the service-worker cache on that device.

For 25,000 cold visits, the two datasets alone represent about 35.9 GB uncompressed, or about 6.2 GB at the local gzip estimate if served compressed. Actual monthly bandwidth also includes HTML, JS, CSS, icons, repeat visits, cache misses, and other requests. The number of simultaneous visitors is not itself the same as monthly bandwidth.

GitHub Pages is not a service with a published 25,000-concurrent-user SLA. Run the load test below against the actual published URL and coordinate with GitHub Support before a major public event if traffic could be exceptional. If GitHub Pages returns sustained 429/5xx responses or you approach its soft quota, a CDN-backed static host is the appropriate fallback.

## Load testing with k6

The `load-test/` folder contains a k6 script. It models cold sessions: each virtual user fetches the HTML, CSS, JavaScript, manifest, icon, and NCO dataset once; half of the users then request NIC as well; the virtual user remains active for the configured session duration. This is an HTTP-level test, not a full real-browser rendering test.

Install k6: https://grafana.com/docs/k6/latest/set-up/install-k6/

Run a small smoke test first:

```bash
k6 run -e BASE_URL=https://USERNAME.github.io/REPOSITORY/ -e TARGET_VUS=100 -e HOLD=1m load-test/k6-cold-load.js
```

Then increase gradually:

```bash
k6 run -e BASE_URL=https://USERNAME.github.io/REPOSITORY/ -e TARGET_VUS=1000 -e HOLD=3m load-test/k6-cold-load.js
k6 run -e BASE_URL=https://USERNAME.github.io/REPOSITORY/ -e TARGET_VUS=5000 -e HOLD=5m load-test/k6-cold-load.js
k6 run -e BASE_URL=https://USERNAME.github.io/REPOSITORY/ -e TARGET_VUS=10000 -e HOLD=5m load-test/k6-cold-load.js
k6 run -e BASE_URL=https://USERNAME.github.io/REPOSITORY/ -e TARGET_VUS=25000 -e HOLD=5m load-test/k6-cold-load.js
```

The 25,000-VU run should be performed only from a suitably provisioned load generator or distributed k6 environment. A weak office desktop or a single ordinary broadband connection can become the bottleneck and produce misleading results. Monitor the load generator CPU, RAM, network and dropped iterations. k6's guidance on large tests: https://grafana.com/docs/k6/latest/testing-guides/running-large-tests/.

### Suggested acceptance criteria

Treat these as proposed operational targets, not GitHub guarantees:

- HTTP request failure rate below 0.5% during steady state.
- 95th-percentile response time below 2 seconds for HTML and small assets, and below 3 seconds for JSON datasets.
- No sustained HTTP 429 or 5xx responses.
- All requested assets return 200 and both datasets parse successfully.
- Test at 100, 1,000, 5,000, 10,000 and finally 25,000 VUs; hold each stage long enough to observe steady state.
- Repeat a warm-cache test separately. A protocol-level warm test does not fully represent browser/service-worker cache behaviour.

Do not run the 25,000-user test against GitHub Pages without confirming that you are authorised to generate that traffic and that the test window is acceptable. Start with a staging copy if available.

## Application checks after deployment

- Open Q20 and search by code, English description and Malayalam description.
- Open Q21 and confirm the NIC dataset loads on demand.
- Search within full descriptions and confirm matching terms are highlighted.
- Toggle Malayalam/English.
- Install the PWA, reload, then test offline access to each dataset after opening it once online.
- Publish a later update and confirm the service worker activates the new cache version.
- Test the exact repository URL path, not only a local root URL.

## Dataset provenance

The `public/data` files in the supplied release are retained from the 23 December 2026 workbook refresh. Dataset counts recorded in that refresh: 464 unique NIC codes and 436 unique NCO codes, with no duplicate codes and no blank short descriptions.


## Homepage visitor statistics

This release adds three public counters directly below the application header:

- **Total Visitors:** unique visitors recorded by CounterAPI for the configured namespace/key.
- **Visitors in Last 24 Hours:** unique visitors in a rolling 24-hour window (not a calendar-day report).
- **Active in the Last 15 Minutes:** unique visitors seen in the last 15 minutes. This is a recent-activity estimate, not a precise live-online session count.

The counter uses the free public [CounterAPI](https://counterapi.com/) service. No account or API key is required for the basic widget. The service states that it anonymizes IP/browser information into hashes. The counter is a third-party dependency: if it is unavailable or rate-limited, the application search still works, but statistics may remain blank or stale.

CounterAPI documents a soft limit of 100,000 daily requests, which may be lifted after verification. A 25,000-person burst could exceed normal request patterns; contact CounterAPI before a large coordinated launch. Do not assume this free counter service is load-certified for 25,000 simultaneous visits. The counters are public and should not be treated as audited/official attendance figures.

The namespace and key are set in `index.html` as `censuskl.github.io` and `nco-nic-ready-reckoner`. Keep these values unchanged for continuity.



## Visual theme
This build uses the Government Blue colour palette. The theme is implemented in CSS and does not add image assets or JavaScript libraries.
