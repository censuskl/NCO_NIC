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


## Detailed description search

The NIC and NCO datasets now include the full bilingual descriptions from `NIC_NCO_final.xlsx`.

Search checks:
- NIC/NCO classification code
- Short English and Malayalam class description
- Full English and Malayalam class/occupation description

When a search returns a matching record, the app also displays its full bilingual description. The initial list stays compact until a search is entered.

The workbook contains full-description entries for some codes only. For codes without a full-description entry in the workbook, the app continues to search and display the short bilingual description.
