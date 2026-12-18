# Employee gross-to-net: calculation scope

## Output distinction
Belastingkaart must distinguish:
1. **Monthly payroll net**: gross remuneration less employee social contributions and payroll withholding / other applicable payroll deductions.
2. **Annual disposable income after final tax**: annual taxable income and final assessment, including any reconciliation between withholding and final tax.

They are not interchangeable. The UI must state which result it displays.

## Required components before a public net result
- Gross remuneration basis and remuneration frequency.
- Employee social-security contributions and the applicable work bonus.
- Special social-security contribution where applicable.
- Taxable professional income and official professional-expense rules.
- Federal progressive tax and basic tax-free allowance.
- Personal and family-related increases / reductions.
- Applicable municipal surcharge and any relevant regional provisions.
- Payroll withholding rules for the selected period and household profile.
- Holiday pay, year-end bonus and worker/employee category treatment where relevant.

## Current coverage (income year 2026)
| Component | Status |
|---|---|
| Federal progressive income-tax brackets | Confirmed from Fisconet (art. 130 WIB 92, inkomsten 2026 / AJ 2027); see [sources/personenbelasting_2026_fisconet.md](sources/personenbelasting_2026_fisconet.md) |
| Basic personal tax allowance | 11,550 EUR confirmed from Fisconet (art. 131); dependant increases (art. 132) and tax-on-tax-free-sum scale (art. 134 §2) confirmed; art. 133, art. 134 §3–4 and huwelijksquotiënt pending |
| Employee contribution headline rate | Confirmed: 13.07% (law of 29 June 1981, art. 38 § 2; stated by RSZ 2026/1 to 2026/4). Monthly amount rounded half-up to the cent: confirmed from the official RSZ work-bonus macro (cotpersbij.docm 2026.05.a) |
| Work bonus (social) | All 2026 periods confirmed (RSZ 2026/1 to 2026/4), engine in R and JS with shared fixture. Method provisional: annual-cap application, prestatiecode 38, W/J rounding of incomplete months. Rounding of P settled by the KB of 17 January 2000; annual cap not applied; fiscal work bonus not covered |
| Professional withholding 2026 | Monthly wages of resident employees: rules transcribed and confirmed from Bijlage III KB/WIB 92 and the sleutelformule (Fisconet) in three periods by payment date (Jan–Jul, Aug–Oct: luik B 63%, Nov–Dec: reform values); see [sources/bedrijfsvoorheffing_2026_fisconet.md](sources/bedrijfsvoorheffing_2026_fisconet.md). Engine in R and JS; exceptional pay out of scope; matches the official FOD simulators (January and November) cent for cent in 15.000+ cases |
| Withholding on exceptional pay (holiday pay, year-end bonus) | Bijlage III nrs. 53-57 tables confirmed (January and November); method provisional: the base of the rate (annual normal gross pay, before or after social withholdings) is not defined. Internal engine for the **double holiday pay** of a private-sector bediende (R `calculate_double_holiday_pay`, JS `BKTaxEngine.exceptionalPay.doubleHolidayPay`): 13,07 % RSZ deduction (confirmed), nrs. 53-57 with the provisional assumptions (annual normal gross = 12 x monthly before social withholdings; rate on the holiday pay after the 13,07 %; nr. 57 on the twelfth after the ordinary 13,07 %, without work bonus; a disabled child counts for two, nr. 8). R and JS match an independent integer-cent fixture of 677 cases. Blocked to the public by the method. Internal engine for the **year-end bonus** (R `calculate_year_end_bonus_withholding`, JS `BKTaxEngine.exceptionalPay.yearEndBonusWithholding`): ordinary 13,07 % with the work bonus on S = normal wage (RSZ: the bonus is excluded from S up to S; the 13,07 % and the work-bonus cap assumed on the total of the month, provisional), nr. 53 "other" column, nrs. 54-57. Gives the employee contribution and the withholding only: **no net**, because the special contribution of a quarter with unequal monthly wages is `pending` (RSZ and art. 109 do not say which monthly wage the percentage applies to). R and JS match an independent fixture of 416 cases. Not modelled: bonus above the monthly wage, piece-rate bonus (nr. 56) |
| Flat-rate professional expenses | Confirmed: 30%, max 6,070 EUR (art. 51 WIB 92; withholding: 30% up to 20,233.33, max 6,070) |
| Special social-security contribution | Q1–Q4 2026 schedules confirmed (RSZ 2026/1 to 2026/4) and legal monthly schedule confirmed (law of 30 March 1994, art. 109; see [sources/bijzondere_bijdrage_wet_1994.md](sources/bijzondere_bijdrage_wet_1994.md)). Method provisional: no rounding rule, minimum for a spouse with income. No engine yet |
| Municipal surcharge | Assessment year 2027 pending (list not published). Assessment year 2026 imported in `params/2025/municipal.yaml`, not used; see [sources/gemeentebelasting_fod_2026.md](sources/gemeentebelasting_fod_2026.md). Monthly withholding already includes a flat 7% |
| Regional step | Autonomy factor 24.957% confirmed (KB of 19 December 2017). Flemish surcharge 33.257% provisional (default rule of art. 81quater BFW; no Flemish decree found, absence for AJ 2027 not proven); no engine |
| Family-specific tax allowance | Withholding: confirmed tables (children, other family burdens). Annual tax: art. 132 confirmed, art. 133 pending |
| Registration duties on a home purchase (Flanders, Brussels, Wallonia) | **Public.** Rates and the Brussels abatement confirmed; engine in R (`R/14_home_purchase.R`) and JS (`web/js/woning-kopen.js`), 144 shared cases computed separately. Existing home, full ownership, natural persons; amounts shown to the euro. Not modelled: VAT, notary fees, building land, energy abatement, different situations between co-buyers. The announced 3 % for Flanders from 2027 is `provisional` and never used; see [sources/woning_kopen_2026-12-18.md](sources/woning_kopen_2026-12-18.md) |
| Monthly net | Engine in R (`R/12_monthly_net.R`) and JS (`BKTaxEngine.monthlyNet`), 1,029 shared cases computed separately with exact integers. Worker: private-sector bediende, Flanders, full-time and full months, regular wage constant within the quarter, one employer. Family: single, or joint assessment with a spouse without income, with at most 290 EUR net or with own work income; children, other dependants, single parent, disability. Not modelled: spouse with a pension, year of marriage, 1,945.38-2,045.37 EUR with a spouse with income. Internal only: blocked by the roundings. No page uses it |
| Full monthly net salary (public) | Blocked |

A result is enabled only when every dependency for the selected profile is confirmed.
