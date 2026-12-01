# Monthly net wage, income year 2026. Worker: private-sector bediende, Flanders, full-time, full
# months, regular monthly wage, the same gross in the three months of the quarter, one employer.
# Family: MN_FAMILY. Net = gross - employee contribution (13,07 % after the work bonus)
# - bedrijfsvoorheffing - bijzondere bijdrage. JS port: BKTaxEngine.monthlyNet.
# The municipality does not matter here: the withholding has a flat 7 % built in (sleutelformule nr. 5).
# Children and other dependants are those granted to THIS worker (Bijlage III nr. 6: two earners choose).
# No page shows this result: the roundings are provisional, so the public status is "blocked".

MN_PROFILE <- list(region = "flanders", category = "bedienden", full_time = TRUE, full_month = TRUE, constant_quarter = TRUE,
  single_employer = TRUE, private_sector = TRUE, resident = TRUE, payment_type = "regular_monthly")
# spouse_situation -> joint assessment, kind of spouse income, category of the special contribution
MN_FAMILY <- list(
  single = list(FALSE, "none", "individual"),
  spouse_with_income = list(TRUE, "work", "joint_spouse_with_income"),             # own work income above 290 EUR net a month
  spouse_other_income_le_290 = list(TRUE, "work", "joint_spouse_without_income"),  # at most 290 EUR net a month
  spouse_no_income = list(TRUE, "none", "joint_spouse_without_income"))
MN_COUNTS <- c("children", "children_disabled", "dependents_66_care", "other_dependents", "other_dependents_disabled")
MN_FLAGS <- c("single_parent", "self_disabled", "spouse_disabled", "both_spouses_66")

mn_not_modelled <- function(input) {
  out <- character()
  # Every field must be stated: an absent field is not assumed.
  for (k in names(MN_PROFILE)) if (!identical(input[[k]], MN_PROFILE[[k]]))
    out <- c(out, paste0(k, " must be '", MN_PROFILE[[k]], "' (only profile modelled)"))
  sit <- input[["spouse_situation"]] %||% ""
  fam <- if (length(sit) == 1L && sit %in% names(MN_FAMILY)) MN_FAMILY[[sit]] else NULL
  if (is.null(fam)) out <- c(out, "spouse_situation is not modelled")
  else {
    if (!identical(input[["joint_assessment"]], fam[[1]]))
      out <- c(out, "joint_assessment does not match spouse_situation (year of marriage or separation is not modelled)")
    if (!identical(input[["spouse_income_kind"]], fam[[2]])) out <- c(out, "spouse_income_kind is not modelled for this spouse_situation")
  }
  for (k in MN_COUNTS) {
    v <- input[[k]]
    if (is.null(v) || length(v) != 1L || !is.numeric(v) || !is.finite(v) || v < 0 || v != round(v))
      out <- c(out, paste(k, "must be stated as a non-negative integer"))
  }
  for (k in MN_FLAGS) if (!isTRUE(input[[k]]) && !isFALSE(input[[k]])) out <- c(out, paste(k, "must be stated as true or false"))
  for (k in c("group_insurance_contributions", "overtime_hours", "other_deductions", "benefits_in_kind"))
    if (!isTRUE((input[[k]] %||% 0) == 0)) out <- c(out, paste(k, "is not modelled"))
  if (!grepl("^2026-(0[1-9]|1[0-2])$", input$wage_month %||% "")) out <- c(out, "wage_month must be a month of 2026")
  out
}

# Law of 30.03.1994 art. 109 § 1, with the same wage in the three months: the quarterly wage is three
# times the monthly wage and the third month equals the other two (KB 31.03.1994 art. 1 § 2: three
# times the monthly amount minus what was withheld). NULL: law and RSZ disagree on the minimum.
mn_special <- function(gross, bands) {
  q <- 3 * gross
  if (q < bands[[1]]$q_from - 1e-9) return(0)
  i <- 1L
  while (!is.null(bands[[i]]$q_to) && q > bands[[i]]$q_to + 1e-9) i <- i + 1L
  # The bands of 5.836,14 meet: from that quarterly wage on, the second one applies (RSZ: '>= 5.836,14').
  if (i < length(bands) && !is.null(bands[[i + 1L]]$q_from) && q >= bands[[i + 1L]]$q_from - 1e-9) i <- i + 1L
  b <- bands[[i]]
  x <- b$fixed + (if (is.null(b$rate)) 0 else b$rate * (gross - b$rate_above_monthly))
  if (!is.null(b$minimum) && x < 5.90 - 1e-9) return(NULL) # law 5,15 EUR, RSZ 5,90 EUR
  if (!is.null(b$maximum)) x <- min(x, b$maximum)
  round_half_up(x)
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
    "special contribution method" = sp[[if (identical(input$spouse_situation, "single")) "method_individual_constant_quarter" else "method_joint_constant_quarter"]],
    "special contribution legal schedule" = sp[["legal_monthly_schedule"]])
  chain[[paste("special contribution", quarter)]] <- sp$periods[[quarter]] %||% list()
  ok <- c("confirmed", if (isTRUE(input$allow_provisional)) "provisional")
  usable <- vapply(chain, function(p) !is.null(p) && !is.null(p[["value"]]) && isTRUE(p[["status"]] %in% ok), TRUE)
  if (!all(usable)) return(list(status = "blocked", net = NULL, steps = list(), missing = names(chain)[!usable], not_modelled = character()))

  s <- mn_special(gross, sp$legal_monthly_schedule$value[[MN_FAMILY[[input$spouse_situation]][[3]]]])
  if (is.null(s)) return(list(status = "not_modelled", net = NULL, steps = list(), missing = character(),
    not_modelled = "minimum of the special contribution: law (5,15 EUR) and RSZ (5,90 EUR) disagree for this wage"))
  steps <- list()
  add <- function(id, value, rule) { steps[[length(steps) + 1L]] <<- list(id = id, value = value, rule = rule); value }
  add("gross", gross, "input")
  full <- add("contribution_before_bonus", round_half_up(ec$rate$value * gross), "law 29.06.1981 art. 38 § 2 (13,07 %)")
  m <- work_bonus_month(wbp, gross, 1, "bedienden", full)
  add("work_bonus_luik_a", m$PA, paste("KB 17.01.2000; RSZ table", wbp$key))
  add("work_bonus_luik_b", m$PB, paste("KB 17.01.2000; RSZ table", wbp$key))
  due <- add("employee_contribution", round_half_up(full - m$P), "contribution minus work bonus")
  taxable <- add("taxable_gross", round_half_up(gross - due), "Bijlage III nr. 25.1")
  family <- input[c("spouse_situation", MN_COUNTS, MN_FLAGS)]
  b <- bv_compute(c(family, list(gross_monthly = gross, social_contributions = due,
    work_bonus_luik_a = m$PA, work_bonus_luik_b = m$PB)), bvp$value)
  add("withholding", b$withholding, paste("Bijlage III KB/WIB 92, period", bvp$key))
  add("special_contribution", s, "law 30.03.1994 art. 109 § 1; KB 31.03.1994 art. 1")
  net <- add("net", round_half_up(taxable - b$withholding - s), "taxable gross - withholding - special contribution")
  provisional <- any(vapply(chain, function(p) !identical(p[["status"]], "confirmed"), TRUE))
  list(status = if (provisional) "provisional" else "confirmed", net = net, steps = steps, missing = character(), not_modelled = character())
}
