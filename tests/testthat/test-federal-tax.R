testthat::test_that("Belgian federal progressive scale is applied marginally", {
  brackets <- list(
    list(upper = 16720, rate = 0.25),
    list(upper = 29510, rate = 0.40),
    list(upper = 51070, rate = 0.45),
    list(upper = Inf, rate = 0.50)
  )
  expected <- 16720 * 0.25 + (29510 - 16720) * 0.40 + (40000 - 29510) * 0.45
  testthat::expect_equal(calculate_tax_on_taxable_income(40000, brackets), expected)
})

testthat::test_that("negative taxable income is rejected", {
  testthat::expect_error(calculate_tax_on_taxable_income(-1, list()), "non-negative")
})

testthat::test_that("the complete progressive scale is validated even at low incomes", {
  first <- list(upper = 1000, rate = 0.25)
  open <- list(rate = 0.50)

  testthat::expect_equal(calculate_tax_on_taxable_income(0, list(first, open)), 0)
  testthat::expect_error(calculate_tax_on_taxable_income(100, list(first)), "final open-ended")
  testthat::expect_error(calculate_tax_on_taxable_income(0, list(first)), "final open-ended")
  testthat::expect_error(calculate_tax_on_taxable_income(100, list(open, first)), "Only the final")
  testthat::expect_error(
    calculate_tax_on_taxable_income(100, list(first, list(upper = 900, rate = 0.30), open)),
    "strictly increasing"
  )
  testthat::expect_error(
    calculate_tax_on_taxable_income(100, list(first, list(rate = -0.10))),
    "Invalid marginal tax rate"
  )
})

testthat::test_that("R engine matches the shared R/JS parity fixture", {
  fx <- jsonlite::fromJSON(file.path("..", "..", "test", "fixtures", "progressive_scale_cases.json"),
                           simplifyVector = FALSE)
  for (c in fx$cases) {
    testthat::expect_equal(calculate_tax_on_taxable_income(c$base, fx$brackets), c$expected,
                           tolerance = 1e-9, label = paste("base", c$base))
  }
})
