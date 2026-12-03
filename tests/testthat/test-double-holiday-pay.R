# Double holiday pay (R/13_exceptional_pay.R): mirror of the engine tests in test/exceptional-pay.test.mjs.
fx_d <- jsonlite::fromJSON(file.path("..", "..", "test", "fixtures", "double_holiday_pay_cases.json"), simplifyVector = FALSE)
d_yaml <- function(f) yaml::read_yaml(file.path("..", "..", "params", "2026", f))
d_params <- list(social_security = d_yaml("social_security.yaml"), payroll = d_yaml("payroll.yaml"))
d_input <- function(c, ...) utils::modifyList(utils::modifyList(fx_d$base, c$input), list(...))
d_sample <- Filter(function(c) startsWith(c$name, "2026-11-30 monthly 3500.00 {}"), fx_d$cases)[[1]]

testthat::test_that("R matches the independent fixture to the cent, step by step", {
  testthat::expect_gte(length(fx_d$cases), 600)
  for (c in fx_d$cases) {
    r <- calculate_double_holiday_pay(d_input(c, allow_provisional = TRUE), d_params)
    got <- stats::setNames(lapply(r$steps, `[[`, "value"), vapply(r$steps, `[[`, "", "id"))
    ok <- identical(r$status, "provisional") && setequal(names(got), names(c$expected)) &&
      all(vapply(names(c$expected), function(k) abs(got[[k]] - c$expected[[k]]) < 1e-9, TRUE))
    testthat::expect_true(ok, label = c$name)
  }
})

testthat::test_that("the public call is blocked only by the provisional method", {
  r <- calculate_double_holiday_pay(d_input(d_sample), d_params)
  testthat::expect_identical(r$status, "blocked"); testthat::expect_null(r$net)
  testthat::expect_identical(r$missing, "exceptional pay method")
  ok <- d_params; ok$payroll$exceptional_pay_withholding$method$status <- "confirmed"
  r <- calculate_double_holiday_pay(d_input(d_sample), ok)
  testthat::expect_identical(r$status, "confirmed"); testthat::expect_equal(r$net, 1612.59)
  testthat::expect_identical(calculate_double_holiday_pay(d_input(d_sample, allow_provisional = TRUE, pay_date = "2027-01-04"), d_params)$status, "blocked")
  validate_parameter_provenance(d_params$social_security$employee_contribution$double_holiday_pay_deduction, "double_holiday_pay_deduction")
})

testthat::test_that("other profiles are not modelled and bad amounts fail", {
  bad <- list(category = "arbeiders", private_sector = FALSE, resident = FALSE, spouse_situation = "x", children = -1, single_parent = "no")
  for (k in names(bad)) {
    i <- d_input(d_sample, allow_provisional = TRUE); i[[k]] <- bad[[k]]
    testthat::expect_identical(calculate_double_holiday_pay(i, d_params)$status, "not_modelled", label = k)
  }
  testthat::expect_identical(calculate_double_holiday_pay(d_input(d_sample, allow_provisional = TRUE, children = 13), d_params)$status, "not_modelled")
  testthat::expect_identical(calculate_double_holiday_pay(d_input(d_sample, allow_provisional = TRUE, children_disabled = 2), d_params)$status, "not_modelled")
  for (k in c("amount", "normal_monthly_gross")) for (v in list(0, -1, NaN, Inf, "3220", 3220.001)) {
    i <- d_input(d_sample); i[[k]] <- v
    testthat::expect_error(calculate_double_holiday_pay(i, d_params), k)
  }
})
