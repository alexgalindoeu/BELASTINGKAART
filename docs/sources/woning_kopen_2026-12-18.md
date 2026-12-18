# Buying a home in the three regions (nl/woning-kopen/, fr/acheter-un-logement/): claim → quote → source

- **Consulted:** 18-12-2026, plain HTTPS GET. Generator `tools/build_woning_kopen.mjs`, parameters `params/2026/wonen.yaml` (Flanders) and `params/2026/aankoop.yaml` (Brussels, Wallonia).
- **Scope:** existing home, full ownership, natural persons, registration duties only. Not covered: VAT on new homes, notary fees, building land, additional Brussels abatement for energy works.
- **Not verified:** the result of the plenary vote of the Flemish Parliament on the 2027 programme decree (its site answered with a bot check, not bypassed). The 3 % stays `provisional` with `announced: true`.

| Claim | Quote | Source |
|---|---|---|
| Flanders 2 % / 12 % | see `wonen_2026-11-25.md` and `params/2026/wonen.yaml` | vlaanderen.be |
| Flanders: the date of the sales agreement decides between 2 % and 3 % | "Voor de bepaling van het toepasselijke tarief, is de datum van de verkoopovereenkomst doorslaggevend." — "Onderhandse verkoopovereenkomsten die gesloten werden vóór 1/1/2027 kunnen nog in aanmerking komen voor het tarief van 2%." — "onder voorbehoud dat door de decreetgever geen afwijkende regeling wordt uitgewerkt" | https://www.vlaanderen.be/vlaamse-belastingdienst/sp26021 |
| Evidence | "Er wordt gevraagd dat notarissen in deze gevallen een fiscale verklaring in de notariële verkoopakte zouden opnemen" — "het bewijs dat er een voorschot werd betaald vóór 1/1/2027" — "Het opvragen van bewijsstukken zal sowieso gebeuren bij authentieke akten die na 30 april 2027 worden verleden." | same |
| Mutual promise | "een wederzijdse aankoop/verkoopbelofte (ook gekend als gekruiste optie) is geen verkoopovereenkomst. […] In deze gevallen zal de datum van de authentieke akte dus bepalend zijn" | same |
| Draft decree | "wordt het percentage “2%” vervangen door het percentage “3%”" (art. 2) — "Dit decreet treedt in werking op 1 januari 2027, met uitzondering van" (art. 136; art. 2 is not among the exceptions read) | themis.vlaanderen.be, VR 2026 0910 DOC.1079/2 |
| Flanders conditions | "U mag geen volledige en volle eigenaar zijn van een andere woning of bouwgrond" — registration "binnen de drie jaar", "gedurende een ononderbroken periode van minstens één jaar" (agreements from 1-1-2026) | vlaanderen.be, verlaagd tarief enige eigen woning |
| Brussels 12.5 %, 200,000 and 600,000 EUR | in `params/2026/aankoop.yaml` | https://be.brussels/en/taxes-finances/taxes/property-related-taxes/registration-duties/abatement |
| Brussels conditions | "De koper moet er zijn hoofdverblijfplaats vestigen binnen de […] 3 jaar vanaf 1 april 2023 na registratie […] voor een ononderbroken periode van 5 jaar"; "De koper mag niet voor de geheelheid volle eigenaar zijn van een andere woning" | https://admin.be.brussels/sites/default/files/2025-04/20170130_lhu_jae_verkooprechten_droits_de_vente_2026.pdf |
| Wallonia 3 % / 12.5 % | in `params/2026/aankoop.yaml` | https://logement.wallonie.be/storage/logement/documents/content/news/fiscalite-wallonne/pdf-reforme-droits-enregistrement-faq.pdf |
| Wallonia conditions | "3 ans s'il s'agit d'une habitation déjà construite" — "rester dans la nouvelle habitation 3 années entières" — "le taux de 3 % est octroyé si cette habitation déjà possédée est revendue dans les 3 ans" | same |
