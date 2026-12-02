# Aanvullende gemeentebelasting: official list of assessment year 2026

- **Publisher:** FOD Financiën / SPF Finances.
- **Page:** https://fin.belgium.be/nl/particulieren/belastingaangifte/aanslagbiljet/gemeentebelasting
- **File:** `taux-taxe-communale-2026.xlsx` (SHA-256 `d07c33695ecdca39729d2b578db2fe75f32f80391dd777d27e7aac47e340a931`, workbook saved 2026-03-17), downloaded by the owner on 2026-12-01 because the file address shows a CAPTCHA to agents. It is not stored in the repository.
- **Year:** the PDF edition of the same list (`municipal-tax-rate-2026.pdf`, SHA-256 `051211d85f05367002c31ad1879b294af50b8c14119d2127451bc976bd5e1606`) is titled "Municipal tax rates (%) for tax assessment year 2026": income year 2025.
- **Content:** 565 rows, one per municipality of the Statbel nomenclature (285 + 261 + 19), mergers of 2024-2025 included. Excel and PDF hold the same 565 values. In the text extracted from the PDF two blocks are shifted by one row, so only the Excel file is imported.
- **Names:** Dutch in Flanders, French in Brussels, French or German in Wallonia. "Saint-Nicolas" is the Walloon municipality; Sint-Niklaas is listed in Dutch.
- **Import:** `node tools/import_gemeentebelasting.mjs <file.xlsx> 2026 2026-12-01 <page>` → `params/2025/municipal.yaml`. Shown on the map with its year through `web/data/gemeentebelasting.json` (`npm run build:gemeentebelasting`); not used in any calculation.

## Assessment year 2027

Pending (`params/2026/municipal.yaml`). Art. 468 WIB 92: the regulation must be in force by 31 January of the year the assessment year is named after; otherwise the percentage of the previous assessment year applies. FOD Financiën had not published a 2027 list on 2026-12-01.

## Other official table

`Taux-IPP-Com.xlsx` (FOD Financiën, open data, CC0, https://finances.belgium.be/fr/statistiques_et_analyses/chiffres-statistiques/budget-recettes) covers assessment years 1990 to 2024. Read in the browser on 2026-12-01, not imported.
