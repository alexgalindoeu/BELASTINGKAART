# Double holiday pay (dubbel vakantiegeld) of a private-sector bediende, income year 2026: the special
# employee deduction of 13,07 % (RSZ) and the bedrijfsvoorheffing on exceptional pay (Bijlage III
# nrs. 53-57). Internal only: the method of nrs. 53-57 is provisional. JS port:
# BKTaxEngine.exceptionalPay. Assumptions (see params payroll.exceptional_pay_withholding.method):
#   - annual normal gross pay = 12 x the normal monthly gross pay, before social withholdings;
#   - the percentage applies to the double holiday pay after its 13,07 % deduction;
#   - nr. 57 tests one twelfth of (annual normal gross + holiday pay) with the monthly rules, after the
#     ordinary 13,07 % contribution and without work bonus.

DHP_SPOUSE <- c("single", "spouse_with_income", "spouse_other_income_le_290", "spouse_no_income")
DHP_COUNTS <- c("children", "children_disabled", "dependents_66_care", "other_dependents", "other_dependents_disabled")
DHP_FLAGS <- c("single_parent", "self_disabled", "spouse_disabled", "both_spouses_66")

dhp_not_modelled <- function(input) {
  out <- character()
  for (k in c("category", "private_sector", "resident")) {
    want <- list(category = "bedienden", private_sector = TRUE, resident = TRUE)[[k]]
    if (!identical(input[[k]], want)) out <- c(out, paste0(k, " must be '", want, "' (only profile modelled)"))
  }
  if (!(length(input$spouse_situation) == 1L && input$spouse_situation %in% DHP_SPOUSE)) out <- c(out, "spouse_situation is not modelled")
  for (k in DHP_COUNTS) {
    v <- input[[k]]
    if (is.null(v) || length(v) != 1L || !is.numeric(v) || !is.finite(v) || v < 0 || v != round(v))
      out <- c(out, paste(k, "must be stated as a non-negative integer"))
  }
  for (k in DHP_FLAGS) if (!isTRUE(input[[k]]) && !isFALSE(input[[k]])) out <- c(out, paste(k, "must be stated as true or false"))
  if (!length(out) && input$children_disabled > input$children) out <- c(out, "children_disabled cannot exceed children (a disabled child is one of the children)")
  if (!length(out) && input$children + input$children_disabled > 12) out <- c(out, "more than 12 children (nr. 54 table ends at 12)")
  out
}

calculate_double_holiday_pay <- function(input, parameters) {
  none <- list(net = NULL, steps = list())
  nm <- dhp_not_modelled(input)
  if (length(nm)) return(c(list(status = "not_modelled"), none, list(missing = character(), not_modelled = nm)))
  for (k in c("amount", "normal_monthly_gross")) {
    x <- input[[k]]
    if (length(x) != 1L || !is.numeric(x) || !is.finite(x) || x <= 0) stop(k, " must be positive and finite", call. = FALSE)
    if (abs(x * 100 - round(x * 100)) > 1e-6) stop(k, " must be in whole cents", call. = FALSE)
  }
  if (is.null(input$pay_date)) stop("pay_date is required to select the period", call. = FALSE)
  ec <- parameters$social_security$employee_contribution
  ex <- parameters$payroll$exceptional_pay_withholding
  w <- parameters$payroll$professional_withholding
  pick <- function(periods, date) tryCatch({
    d <- require_calendar_date(date, "pay_date")
    hit <- NULL
    for (k in names(periods)) { p <- periods[[k]]
      if (d >= as.Date(as.character(p$effective_from)) && d <= as.Date(as.character(p$effective_to))) { p$key <- k; hit <- p } }
    hit }, error = function(e) NULL)
  exp <- pick(ex$periods, input$pay_date)
  bvp <- tryCatch(bv_period(w, input$pay_date), error = function(e) NULL)
  chain <- list("double holiday pay deduction" = ec[["double_holiday_pay_deduction"]],
    "rounding of the employee contribution" = ec[["amount_rounding"]], "employee rate" = ec[["rate"]],
    "exceptional pay method" = ex[["method"]], "exceptional pay period" = exp,
    "withholding method" = w[["method"]], "withholding period" = bvp)
  ok <- c("confirmed", if (isTRUE(input$allow_provisional)) "provisional")
  usable <- vapply(chain, function(p) !is.null(p) && !is.null(p[["value"]]) && isTRUE(p[["status"]] %in% ok), TRUE)
  if (!all(usable)) return(c(list(status = "blocked"), none, list(missing = names(chain)[!usable], not_modelled = character())))

  steps <- list()
  add <- function(id, value, rule) { steps[[length(steps) + 1L]] <<- list(id = id, value = value, rule = rule); value }
  v <- exp$value
  amount <- add("double_holiday_pay", input$amount, "input")
  social <- add("special_employee_deduction", round_half_up(ec$double_holiday_pay_deduction$value * amount), "RSZ: 13,07 % on the double holiday pay")
  annual <- add("annual_normal_gross", round_half_up(12 * input$normal_monthly_gross), "assumption: 12 x normal monthly gross (nr. 53)")
  # nr. 57: no withholding when the twelfth of (annual normal gross + holiday pay) gives none monthly.
  twelfth <- round_half_up((annual + amount) / 12)
  fam <- input[c("spouse_situation", DHP_COUNTS, DHP_FLAGS)]
  m <- bv_compute(c(fam, list(gross_monthly = twelfth, social_contributions = round_half_up(ec$rate$value * twelfth))), bvp$value)
  if (m$withholding == 0) {
    add("nr57_no_withholding", twelfth, "nr. 57")
    wh <- add("withholding", 0, "nr. 57")
  } else {
    band <- NULL
    for (b in v$rates_by_normal_annual_gross) if (is.null(b$upper) || annual <= b$upper + 1e-9) { band <- b; break }
    rate <- add("rate", band$holiday_pay, "nr. 53, holiday-pay column")
    n <- input$children + input$children_disabled
    limits <- unlist(v$child_exemption_limit_by_count)
    exempt <- if (n >= 1 && annual <= limits[[as.character(n)]]) limits[[as.character(n)]] - annual else 0
    add("child_exemption", exempt, "nr. 54")
    base <- add("taxable_base", max(0, round_half_up(amount - social - exempt)), "assumption: after the 13,07 % deduction")
    wh <- round_half_up(rate * base)
    red <- 0
    if (n >= 1 && n <= 5) {
      cr <- v$child_reduction[[n]]
      if (annual <= cr$max_normal_annual_gross) red <- round_half_up(wh * cr$pct)
    }
    add("child_reduction", red, "nr. 55")
    wh <- add("withholding", round_half_up(wh - red), "nrs. 53-55")
  }
  net <- add("net", round_half_up(amount - social - wh), "double holiday pay - deduction - withholding")
  provisional <- any(vapply(chain, function(p) !identical(p[["status"]], "confirmed"), TRUE))
  list(status = if (provisional) "provisional" else "confirmed", net = net, steps = steps, missing = character(), not_modelled = character())
}
