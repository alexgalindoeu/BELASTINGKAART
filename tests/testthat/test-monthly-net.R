fx_mn <- jsonlite::fromJSON(file.path("..", "..", "test", "fixtures", "monthly_net_cases.json"), simplifyVector = FALSE)
mn_yaml <- function(f) yaml::read_yaml(file.path("..", "..", "params", "2026", f))
mn_params <- list(social_security = mn_yaml("social_security.yaml"), payroll = mn_yaml("payroll.yaml"))
mn_input <- function(c, ...) utils::modifyList(utils::modifyList(c(fx_mn$base, c[c("gross_monthly", "wage_month", "pay_date")]), c$family %||% list()), list(...))
mn_sample <- Filter(function(c) c$name == "2026-12 paid 2026-12-31 gross 3500.00", fx_mn$cases)[[1]]

testthat::test_that("R matches the independent fixture to the cent, step by step", {
  testthat::expect_gte(length(fx_mn$cases), 1000)
  for (c in fx_mn$cases) {
    r <- calculate_monthly_net(mn_input(c, allow_provisional = TRUE), mn_params)
    got <- stats::setNames(lapply(r$steps, `[[`, "value"), vapply(r$steps, `[[`, "", "id"))
    ok <- identical(r$status, "provisional") && all(vapply(names(c$expected), function(k) abs(got[[k]] - c$expected[[k]]) < 1e-9, TRUE))
    testthat::expect_true(ok, label = c$name)
  }
})

testthat::test_that("the public call is blocked without amounts; only the special-contribution method is missing", {
  r <- calculate_monthly_net(mn_input(mn_sample), mn_params)
  testthat::expect_identical(r$status, "blocked")
  testthat::expect_null(r$net); testthat::expect_length(r$steps, 0)
  testthat::expect_identical(r$missing, "special contribution method")
})

testthat::test_that("the ordinary contribution rounds half a cent upward (cases by Codex)", {
  cases <- c(`1187.04` = 155.15, `2015` = 263.36, `3049.99` = 398.63, `3050` = 398.64, `3050.01` = 398.64)
  for (gross in names(cases)) {
    input <- mn_input(mn_sample, gross_monthly = as.numeric(gross), allow_provisional = TRUE)
    result <- calculate_monthly_net(input, mn_params)
    step <- Filter(function(s) s$id == "contribution_before_bonus", result$steps)[[1L]]
    testthat::expect_equal(step$value, cases[[gross]], label = gross)
  }
})

testthat::test_that("a pending parameter blocks the internal call and full confirmation unblocks the public one", {
  paths <- list(c("social_security", "employee_contribution", "rate"), c("social_security", "employee_contribution", "amount_rounding"),
    c("social_security", "employee_contribution", "work_bonus", "method_full_month_bediende"),
    c("social_security", "employee_contribution", "work_bonus", "periods", "2026_10"),
    c("payroll", "professional_withholding", "method"), c("payroll", "professional_withholding", "periods", "2026_11"),
    c("payroll", "special_social_security_contribution", "method_individual_constant_quarter"),
    c("payroll", "special_social_security_contribution", "legal_monthly_schedule"),
    c("payroll", "special_social_security_contribution", "periods", "2026_q4"))
  for (p in paths) {
    x <- mn_params; x[[c(p, "status")]] <- "pending"
    r <- calculate_monthly_net(mn_input(mn_sample, allow_provisional = TRUE), x)
    testthat::expect_identical(r$status, "blocked", label = paste(p, collapse = "."))
    testthat::expect_length(r$missing, 1); testthat::expect_null(r$net)
  }
  all <- mn_params
  for (p in paths) all[[c(p, "status")]] <- "confirmed"
  r <- calculate_monthly_net(mn_input(mn_sample), all)
  testthat::expect_identical(r$status, "confirmed"); testthat::expect_equal(r$net, 2408.87)
})

testthat::test_that("other profiles are not modelled and absent fields are not assumed", {
  bad <- list(region = "brussels", category = "arbeiders", spouse_situation = "spouse_pension_le_579", joint_assessment = TRUE, spouse_income_kind = "pension",
    children = -1, children_disabled = 0.5, dependents_66_care = "1", other_dependents_disabled = NaN, single_parent = "no", self_disabled = 0,
    full_time = FALSE, full_month = FALSE, constant_quarter = FALSE, single_employer = FALSE, private_sector = FALSE, resident = FALSE,
    payment_type = "holiday_pay", wage_month = "2027-01", group_insurance_contributions = 10, overtime_hours = 1, other_deductions = 5,
    benefits_in_kind = 5)
  for (k in names(bad)) {
    i <- mn_input(mn_sample, allow_provisional = TRUE); i[[k]] <- bad[[k]]
    testthat::expect_identical(calculate_monthly_net(i, mn_params)$status, "not_modelled", label = k)
  }
  for (k in names(fx_mn$base)) {
    i <- mn_input(mn_sample, allow_provisional = TRUE); i[[k]] <- NULL
    testthat::expect_identical(calculate_monthly_net(i, mn_params)$status, "not_modelled", label = k)
  }
  testthat::expect_identical(calculate_monthly_net(mn_input(mn_sample, allow_provisional = TRUE, pay_date = "2027-01-04"), mn_params)$status, "blocked")
  for (g in list(0, -1, NaN, Inf, "3500", 3500.001))
    testthat::expect_error(calculate_monthly_net(mn_input(mn_sample, gross_monthly = g), mn_params), "gross_monthly")
})

testthat::test_that("couples: definition of the spouse, excluded wages and the joint method", {
  W <- list(spouse_situation = "spouse_with_income", joint_assessment = TRUE, spouse_income_kind = "work", allow_provisional = TRUE)
  run <- function(...) calculate_monthly_net(utils::modifyList(mn_input(mn_sample), utils::modifyList(W, list(...))), mn_params)
  testthat::expect_identical(run(joint_assessment = FALSE)$status, "not_modelled")
  testthat::expect_identical(run(spouse_income_kind = "pension")$status, "not_modelled")
  for (g in c(1945.38, 2000, 2045.37)) testthat::expect_identical(run(gross_monthly = g)$status, "not_modelled")
  for (g in c(1945.37, 2045.38)) testthat::expect_identical(run(gross_monthly = g)$status, "provisional")
  testthat::expect_identical(run(allow_provisional = FALSE)$missing, "special contribution method")
  validate_parameter_provenance(mn_params$payroll$special_social_security_contribution$method_joint_constant_quarter, "joint")
})

testthat::test_that("the scope-limited parameters carry official provenance and the annual cap cannot bind", {
  ec <- mn_params$social_security$employee_contribution; sp <- mn_params$payroll$special_social_security_contribution
  validate_parameter_provenance(ec$amount_rounding, "amount_rounding")
  validate_parameter_provenance(ec$work_bonus$method_full_month_bediende, "method_full_month_bediende")
  validate_parameter_provenance(sp$method_individual_constant_quarter, "method_individual_constant_quarter")
  prev <- 0
  for (p in ec$work_bonus$periods) {
    mx <- p$value$luik_a$bedienden$max + p$value$luik_b$bedienden$max
    testthat::expect_equal(p$value$annual_cap_per_calendar_year, 12 * mx)
    testthat::expect_gte(mx, prev); prev <- mx
  }
})
