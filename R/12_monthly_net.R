# Monthly net wage of ONE profile, income year 2026: private-sector bediende, Flanders, single,
# no dependants, full-time, full months, regular monthly wage, the same gross in the three months
# of the quarter, one employer. Net = gross - employee contribution (13,07 % after the work bonus)
# - bedrijfsvoorheffing - bijzondere bijdrage. JS port: BKTaxEngine.monthlyNet.
# The municipality does not matter here: the withholding has a flat 7 % built in (sleutelformule nr. 5).
# No page shows this result: two roundings are provisional, so the public status is "blocked".

MN_PROFILE <- list(region = "flanders", category = "bedienden", spouse_situation = "single", children = 0,
  other_dependents = 0, full_time = TRUE, full_month = TRUE, constant_quarter = TRUE, single_employer = TRUE,
  private_sector = TRUE, resident = TRUE, payment_type = "regular_monthly")

mn_not_modelled <- function(input) {
  out <- character()
  # Every field must be stated: an absent field is not assumed.
  for (k in names(MN_PROFILE)) {
    v <- input[[k]]
    if (is.numeric(v)) v <- as.numeric(v)
    if (!identical(v, MN_PROFILE[[k]])) out <- c(out, paste0(k, " must be '", MN_PROFILE[[k]], "' (only profile modelled)"))
  }
  for (k in c("group_insurance_contributions", "overtime_hours", "other_deductions", "benefits_in_kind"))
    if (!isTRUE((input[[k]] %||% 0) == 0)) out <- c(out, paste(k, "is not modelled"))
  if (isTRUE(input$disabled)) out <- c(out, "disability reductions are not modelled")
  if (!grepl("^2026-(0[1-9]|1[0-2])$", input$wage_month %||% "")) out <- c(out, "wage_month must be a month of 2026")
  out
}

# Law of 30.03.1994 art. 109 § 1, second paragraph, with the same wage in the three months: the
# quarterly wage is three times the monthly wage and the third month equals the other two
# (KB 31.03.1994 art. 1 § 2: three times the monthly amount minus what was withheld).
mn_special <- function(gross, bands) {
  q <- 3 * gross
  if (q < bands[[1]]$q_from - 1e-9) return(0)
  for (b in bands) if (is.null(b$q_to) || q <= b$q_to + 1e-9) break
  x <- if (is.null(b$rate)) 0 else b$rate * (gross - b$rate_above_monthly)
  round_half_up(b$fixed + x)
}

# status: "not_modelled", "blocked" (a parameter of the chain is not confirmed: no amounts),
# "provisional" (only with allow_provisional = TRUE: internal research and tests) or "confirmed".
calculate_monthly_net <- function(input, parameters) {
  nm <- mn_not_modelled(input)
  if (length(nm)) return(list(status = "not_modelled", net = NULL, steps = list(), missing = character(), not_modelled = nm))
  gross <- input$gross_monthly
  if (length(gross) != 1L || !is.numeric(gross) || !is.finite(gross) || gross <= 0)
    stop("gross_monthly must be positive and finite", call. = FALSE)
  if (abs(gross * 100 - round(gross * 100)) > 1e-6) stop("gross_monthly must be in whole cents", call. = FALSE)
  if (is.null(input$pay_date)) stop("pay_date is required to select the withholding period", call. = FALSE)
  ec <- parameters$social_security$employee_contribution
  wb <- ec$work_bonus
  sp <- parameters$payroll$special_social_security_contribution
  w <- parameters$payroll$professional_withholding
  wbp <- tryCatch(work_bonus_period(wb, paste0(input$wage_month, "-01")), error = function(e) NULL)
  bvp <- tryCatch(bv_period(w, input$pay_date), error = function(e) NULL)
  quarter <- paste0("2026_q", ceiling(as.integer(substr(input$wage_month, 6, 7)) / 3))
  chain <- list("employee rate" = ec[["rate"]], "rounding of the employee contribution" = ec[["amount_rounding"]],
    "work bonus method" = wb[["method_full_month_bediende"]], "work bonus period" = wbp,
    "withholding method" = w[["method"]], "withholding period" = bvp,
    "special contribution method" = sp[["method_individual_constant_quarter"]],
    "special contribution legal schedule" = sp[["legal_monthly_schedule"]])
  chain[[paste("special contribution", quarter)]] <- sp$periods[[quarter]] %||% list()
  ok <- c("confirmed", if (isTRUE(input$allow_provisional)) "provisional")
  usable <- vapply(chain, function(p) !is.null(p) && !is.null(p[["value"]]) && isTRUE(p[["status"]] %in% ok), TRUE)
  if (!all(usable)) return(list(status = "blocked", net = NULL, steps = list(), missing = names(chain)[!usable], not_modelled = character()))

  steps <- list()
  add <- function(id, value, rule) { steps[[length(steps) + 1L]] <<- list(id = id, value = value, rule = rule); value }
  add("gross", gross, "input")
  full <- add("contribution_before_bonus", round_half_up(ec$rate$value * gross), "law 29.06.1981 art. 38 § 2 (13,07 %)")
  m <- work_bonus_month(wbp, gross, 1, "bedienden", full)
  add("work_bonus_luik_a", m$PA, paste("KB 17.01.2000; RSZ table", wbp$key))
  add("work_bonus_luik_b", m$PB, paste("KB 17.01.2000; RSZ table", wbp$key))
  due <- add("employee_contribution", round_half_up(full - m$P), "contribution minus work bonus")
  taxable <- add("taxable_gross", round_half_up(gross - due), "Bijlage III nr. 25.1")
  b <- bv_compute(list(gross_monthly = gross, social_contributions = due, spouse_situation = "single",
    work_bonus_luik_a = m$PA, work_bonus_luik_b = m$PB), bvp$value)
  add("withholding", b$withholding, paste("Bijlage III KB/WIB 92, period", bvp$key))
  s <- add("special_contribution", mn_special(gross, sp$legal_monthly_schedule$value$individual),
           "law 30.03.1994 art. 109 § 1; KB 31.03.1994 art. 1")
  net <- add("net", round_half_up(taxable - b$withholding - s), "taxable gross - withholding - special contribution")
  provisional <- any(vapply(chain, function(p) !identical(p[["status"]], "confirmed"), TRUE))
  list(status = if (provisional) "provisional" else "confirmed", net = net, steps = steps, missing = character(), not_modelled = character())
}
