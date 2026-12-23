# NCO–NIC Ready Reckoner

A static bilingual Progressive Web App for the two Population Enumeration questions:

- Q20 – Occupation (NCO)
- Q21 – Nature of Industry, Trade or Service (NIC)

The interface displays the short and full descriptions in English and Malayalam. Search covers the classification code, short descriptions, and full descriptions. Matching terms are highlighted in the results.

## Dataset refresh – 23 December 2026

The application datasets in `public/data/` have been rebuilt from the supplied Kerala Excel workbooks:

- `NIC-Kerala.xlsx` → `public/data/nic.json`
- `NCO Kerala.xlsx` → `public/data/nco.json`

The workbook's code, English description, Malayalam description, full English description and full Malayalam description columns are used. The duplicate English detail column in the NIC workbook is not needed by the app and is not duplicated in the JSON.

### Validation

| Dataset | Unique codes | Duplicate codes | Blank short descriptions |
|---|---:|---:|---:|
| NIC | 464 | 0 | 0 |
| NCO | 436 | 0 | 0 |

All code rows in the workbooks were included. Full descriptions are present for 463 NIC codes and 435 NCO codes; the remaining final special-service code in each workbook has no full-description text, so the app displays its short descriptions.

## Cloudflare deployment

This is a static-assets Worker project.

1. Keep `wrangler.jsonc` in the repository root.
2. Upload/push the contents of this project to the GitHub repository, retaining the `public/` folder.
3. Cloudflare build command: leave blank.
4. Cloudflare deploy command: `npx wrangler deploy`.

No database, login or server-side search is required.

## Updating the live app

The service-worker cache version has been incremented for this release. After deployment, users should receive the refreshed app and datasets. If an older version remains visible, close and reopen the app or refresh the browser.
