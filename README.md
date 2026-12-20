# NCO–NIC Ready Reckoner (simple text edition)

A static bilingual Progressive Web App for the two Population Enumeration questions:

- Q20 – Occupation (NCO)
- Q21 – Nature of Industry, Trade or Service (NIC)

The interface shows descriptions only. Code-number fields and copy-code controls have been removed. Search matches English and Malayalam descriptions. The selected language controls the displayed text.

## Cloudflare deployment

This is a static-assets Worker project. Keep `wrangler.jsonc` in the repository root and upload the contents of `public/` into the repository's `public/` folder.

Cloudflare build command: leave blank  
Cloudflare deploy command: `npx wrangler deploy`

No database, login or server-side search is required.
