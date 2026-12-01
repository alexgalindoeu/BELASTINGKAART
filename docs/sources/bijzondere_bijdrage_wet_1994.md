# Bijzondere bijdrage voor de sociale zekerheid: law of 30 March 1994, art. 108-109

- **Source:** Justel (Belgisch Staatsblad), wet van 30 maart 1994 houdende sociale bepalingen, dossier 1994-03-30/31.
  - NL: https://www.ejustice.just.fgov.be/cgi_loi/change_lg.pl?language=nl&la=N&cn=1994033031&table_name=wet
  - FR: https://www.ejustice.just.fgov.be/cgi_loi/change_lg.pl?language=fr&la=F&cn=1994033031&table_name=loi
- **Retrieved:** 2026-12-01, plain request, HTTP 200, no CAPTCHA. Consolidated text "tekstbijwerking tot 30-12-2025".
- **Version in force:** art. 109 § 1 as replaced by W 28.03.2022, art. 4, in force 01.04.2022.

## Art. 109, § 1, second paragraph (individual assessment), verbatim

> Deze inhouding bedraagt:
> 1° indien het loon dat per werknemer driemaandelijks wordt aangegeven begrepen is in de schijf van 5 836,14 euro tot 6 570,54 euro: 4,22 pct. van het gedeelte van het maandloon dat meer bedraagt dan 1 945,38 euro, wanneer dit maandloon begrepen is in de schijf van 1 945,38 euro tot 2 190,18 euro;
> 2° […] 6 570,55 euro tot 11 211,00 euro: 10,33 euro, verhoogd met 1,1 pct. van het gedeelte van het maandloon dat meer bedraagt dan 2 190,18 euro, wanneer dit maandloon begrepen is in de schijf van 2 190,19 euro tot 3 737,00 euro;
> 3° […] 11 211,01 euro tot 12 300,00 euro: 27,35 euro, verhoogd met 3,38 pct. van het gedeelte van het maandloon dat meer bedraagt dan 3 737,00 euro […] 3 737,01 euro tot 4 100,00 euro;
> 4° […] 12 300,01 euro tot 18 116,46 euro: 39,61 euro, verhoogd met 1,1 pct. van het gedeelte van het maandloon dat meer bedraagt dan 4 100,00 euro […] 4 100,01 euro tot 6 038,82 euro;
> 5° indien het loon dat per werknemer driemaandelijks wordt aangegeven hoger is dan 18 116,46 euro: 60,94 euro.

The FR text ("Le montant de la retenue est de : …") carries the same amounts. The third paragraph (joint assessment) is in `params/2026/payroll.yaml` → `legal_monthly_schedule`.

## What it settles, and what it does not

- **Settled:** the withholding is a monthly amount and the rate applies to the monthly excess. The quarterly amounts of the RSZ instructions are three times the legal monthly ones.
- **Implementing decree:** KB of 31 March 1994, art. 1 (https://www.ejustice.just.fgov.be/cgi_loi/change_lg.pl?language=nl&la=N&cn=1994033132&table_name=wet): each month the monthly amount of the band; at the last pay of the quarter "het verschil tussen drie maal het maandbedrag […] verminderd met het bedrag van de inhoudingen die voor dat kwartaal reeds werden verricht". FR identical.
- **Open:** neither art. 109 nor the KB states a rounding. For a spouse with income, the RSZ monthly advance has a minimum of 5,90 EUR; the law says 5,15 EUR per month.
- **Separate:** art. 108 (annual contribution on household income, settled by the tax administration, art. 110) is not modelled.

## Reform of 2026

Justel lists "Wet van 15-07-2026 gepubliceerd op 29-07-2026" as amending art. 106-110 and 125; the consolidated text does not contain it yet. The text adopted by the Chamber (DOC 56 1243/009, plenary 1243/011: identical) replaces art. 109 § 1 in its art. 92 and says in art. 95: "Artikel 92 treedt in werking op 1 januari 2028." So 2026 and 2027 wages are not affected. Read in the Belgisch Staatsblad of 29.07.2026 (Numac 2026005724) on 2026-12-01: same sentence.
