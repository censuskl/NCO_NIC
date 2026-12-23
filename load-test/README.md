# k6 load test

Run from the project root after publishing to GitHub Pages. Replace the example URL with the exact site URL.

```bash
k6 run -e BASE_URL=https://USERNAME.github.io/REPOSITORY/ -e TARGET_VUS=100 -e HOLD=1m load-test/k6-cold-load.js
```

Progress in steps: 100, 1,000, 5,000, 10,000, then 25,000 VUs. Example for the target run:

```bash
k6 run -e BASE_URL=https://USERNAME.github.io/REPOSITORY/ -e TARGET_VUS=25000 -e HOLD=5m -e RAMP=5m load-test/k6-cold-load.js
```

The test models an initial HTTP session, not browser rendering. It fetches the app shell and NCO dataset for every VU; every second VU also requests NIC. A VU then sleeps to represent a user reading/searching locally. Do not use a laptop as a 25k VU load generator unless it is provisioned and validated for that purpose.
