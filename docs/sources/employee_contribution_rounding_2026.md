# Ordinary employee contribution rounding

Checked on 2026-12-03 for a full-month employee (`bediende`) on regular wages in 2026.

- The [RSZ/ONSS work-bonus macro](https://www.socialsecurity.be/site_fr/employer/applics/dmfa/documents/doc/cotpersbij.docm?v=6), linked from [TechLib](https://www.socialsecurity.be/site_fr/employer/general/techlib.htm?scroll=macros), declares revision `2026.05.a`. Its `CEILING` property multiplies the rounded wage base by the 13.07% ordinary rate and calls its private `Round` helper. The helper uses VBA `Format` with a two-decimal numeric mask and converts the formatted value back to a number. The macro was inspected statically.
- The [BOSA payroll manual](https://bosa.belgium.be/sites/default/files/content/documents/WEB_SYL_CalculTraitementsMensuelNetAgentContractuel%20%281%29.pdf#page=17), pp. 17–18, explicitly rounds the same 13.07% ordinary contribution to cents with half-cent ties upward for contractual public-sector staff. Its ordinary contribution example maps 1,187.04 EUR of chargeable wages to 155.15 EUR.
- The [RSZ/ONSS instructions](https://www.socialsecurity.be/employer/instructions/dmfa/nl/latest/instructions/deductions/workers_reductions/workbonus.html) give 263.36 EUR for 13.07% of 2,015.00 EUR in the monthly employee example. The example uses historic work-bonus amounts, which are outside the evidence for ordinary contribution rounding.

Treat the combined evidence as support for the rounding of the 13.07% ordinary contribution in the regular monthly profile. The special contribution has a separate method and remains provisional.
