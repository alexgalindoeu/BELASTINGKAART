# Official data loaded on 2026-12-01 (mirror of test/official-data-2026-12.test.mjs).
root <- file.path("..", "..", "params")
read_p <- function(year, f) yaml::read_yaml(file.path(root, year, f))

testthat::test_that("the employee rate is confirmed for 2026 and the net result stays blocked", {
  s <- read_p("2026", "social_security.yaml"); p <- read_p("2026", "payroll.yaml")
  r <- s$employee_contribution$rate
  validate_parameter_provenance(r, "rate")
  testthat::expect_equal(parameter_value(r), 0.1307)
  testthat::expect_equal(7.5 + 1.15 + 0.87 + 3.55, 13.07)
  testthat::expect_error(employee_social_security(3500, s), "work bonus is not confirmed")
  h <- new_household("flanders", "Leuven", 2026, 2027)
  res <- calculate_salary(h, 3500, list(income_year = 2026, assessment_year = 2027, social_security = s, payroll = p,
    regional = read_p("2026", "regional.yaml"), municipal = read_p("2026", "municipal.yaml")))
  testthat::expect_identical(res$status, "blocked")
  testthat::expect_false("confirmed employee social-security rate" %in% res$missing)
  testthat::expect_true(all(c("work bonus", "special social-security contribution", "regional rules",
                              "municipal surcharge") %in% res$missing))
})

testthat::test_that("legal monthly schedule is one third of the RSZ quarterly one and continuous", {
  b <- read_p("2026", "payroll.yaml")$special_social_security_contribution
  validate_parameter_provenance(b$legal_monthly_schedule, "legal_monthly_schedule")
  for (cat in names(b$legal_monthly_schedule$value)) {
    l <- b$legal_monthly_schedule$value[[cat]]; q <- b$periods[["2026_q4"]]$value$quarterly[[cat]]
    testthat::expect_length(l, length(q))
    for (i in seq_along(l)) {
      testthat::expect_equal(3 * l[[i]]$fixed, q[[i]]$fixed)
      testthat::expect_equal(l[[i]]$rate, q[[i]]$rate)
      if (!is.null(l[[i]]$rate_up_to_monthly) && i < length(l))
        testthat::expect_lt(abs(l[[i]]$fixed + l[[i]]$rate * (l[[i]]$rate_up_to_monthly - l[[i]]$rate_above_monthly) -
                                l[[i + 1]]$fixed), 0.01)
    }
  }
})

testthat::test_that("regional and municipal parameters: only the autonomy factor is confirmed", {
  r <- read_p("2026", "regional.yaml"); m <- read_p("2026", "municipal.yaml")
  for (n in c("autonomy_factor", "flemish_surcharge")) validate_parameter_provenance(r[[n]], n)
  validate_parameter_provenance(m$rates_list, "rates_list")
  testthat::expect_equal(r$autonomy_factor$value, 0.24957)
  testthat::expect_equal(r$flemish_surcharge$value, round(0.24957 / (1 - 0.24957), 5))
  testthat::expect_false(parameter_is_usable(r$flemish_surcharge))
  testthat::expect_false(parameter_is_usable(m$rates_list))
  testthat::expect_null(m$aanvullende_gemeentebelasting)
})

testthat::test_that("assessment-year 2026 municipal rates are complete and belong to income year 2025", {
  x <- read_p("2025", "municipal.yaml")$aanvullende_gemeentebelasting$rates
  validate_parameter_provenance(x, "rates")
  testthat::expect_length(x$value, 565)
  testthat::expect_identical(x$income_year, 2025L); testthat::expect_identical(x$assessment_year, 2026L)
  v <- unlist(x$value)
  testthat::expect_true(all(v >= 0 & abs(v * 10 - round(v * 10)) < 1e-9))
  testthat::expect_equal(unname(v[c("31043", "33016", "46021", "62093")]), c(0, 9, 7.5, 8.5))
})
