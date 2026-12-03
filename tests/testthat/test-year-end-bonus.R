# Year-end bonus (R/13_exceptional_pay.R): mirror of the year-end tests in test/exceptional-pay.test.mjs.
fx_y <- jsonlite::fromJSON(file.path("..", "..", "test", "fixtures", "year_end_bonus_cases.json"), simplifyVector = FALSE)
y_yaml <- function(f) yaml::read_yaml(file.path("..", "..", "params", "2026", f))
y_params <- list(social_security = y_yaml("social_security.yaml"), payroll = y_yaml("payroll.yaml"))
y_input <- function(c, ...) utils::modifyList(utils::modifyList(fx_y$base, c$input), list(...))
y_sample <- Filter(function(c) c$name == "2026-12-18 monthly 3500.00 x1 {}", fx_y$cases)[[1]]

testthat::test_that("R matches the independent fixture to the cent, step by step", {
  testthat::expect_gte(length(fx_y$cases), 400)
  for (c in fx_y$cases) {
    r <- calculate_year_end_bonus_withholding(y_input(c, allow_provisional = TRUE), y_params)
    got <- stats::setNames(lapply(r$steps, `[[`, "value"), vapply(r$steps, `[[`, "", "id"))
    ok <- identical(r$status, "provisional") && setequal(names(got), names(c$expected)) && is.null(r$net) &&
      all(vapply(names(c$expected), function(k) abs(got[[k]] - c$expected[[k]]) < 1e-9, TRUE))
    testthat::expect_true(ok, label = c$name)
  }
})

testthat::test_that("blocked to the public; the special contribution with a bonus is pending", {
  r <- calculate_year_end_bonus_withholding(y_input(y_sample), y_params)
  testthat::expect_identical(r$status, "blocked"); testthat::expect_null(r$withholding)
  testthat::expect_identical(r$missing, c("year-end bonus contribution", "exceptional pay method"))
  sp <- y_params$payroll$special_social_security_contribution$method_non_constant_quarter
  testthat::expect_identical(sp$status, "pending"); testthat::expect_null(sp$value)
  validate_parameter_provenance(sp, "method_non_constant_quarter")
  validate_parameter_provenance(y_params$social_security$employee_contribution$year_end_bonus, "year_end_bonus")
})

testthat::test_that("other cases are not modelled and bad amounts fail", {
  for (x in list(list(piece_rate = TRUE), list(category = "arbeiders"), list(children_disabled = 1), list(amount = 3500.01))) {
    i <- utils::modifyList(y_input(y_sample, allow_provisional = TRUE), x)
    testthat::expect_identical(calculate_year_end_bonus_withholding(i, y_params)$status, "not_modelled", label = names(x))
  }
  i <- y_input(y_sample, allow_provisional = TRUE); i$piece_rate <- NULL
  testthat::expect_identical(calculate_year_end_bonus_withholding(i, y_params)$status, "not_modelled")
  for (k in c("amount", "normal_monthly_gross")) for (v in list(0, -1, NaN, "3500", 3500.001)) {
    i <- y_input(y_sample); i[[k]] <- v
    testthat::expect_error(calculate_year_end_bonus_withholding(i, y_params), k)
  }
})
