# Withholding on exceptional pay (Bijlage III nrs. 53-57, 2026): mirror of test/exceptional-pay.test.mjs.
ex <- yaml::read_yaml(file.path("..", "..", "params", "2026", "payroll.yaml"))$exceptional_pay_withholding

testthat::test_that("every exceptional-pay parameter carries official provenance and the method is provisional", {
  validate_parameter_provenance(ex$method, "method")
  for (k in names(ex$periods)) validate_parameter_provenance(ex$periods[[k]], k)
  testthat::expect_identical(ex$method$status, "provisional")
})

testthat::test_that("nr. 53 rates and nr. 54-55 tables are transcribed as published", {
  for (k in c("2026_01", "2026_11")) {
    r <- ex$periods[[k]]$value$rates_by_normal_annual_gross
    testthat::expect_equal(vapply(r, function(x) x$holiday_pay, 0),
      c(0, .1917, .212, .2625, .313, .3433, .3634, .3937, .4239, .4744, .535))
    testthat::expect_equal(vapply(r, function(x) x$other, 0),
      c(0, .2322, .2523, .3028, .3533, .3836, .4038, .4341, .4644, .5148, .535))
    testthat::expect_null(r[[length(r)]]$upper)
  }
  testthat::expect_equal(unlist(ex$periods[["2026_01"]]$value$child_exemption_limit_by_count)[["12"]], 94120)
  testthat::expect_equal(unlist(ex$periods[["2026_11"]]$value$child_exemption_limit_by_count)[["1"]], 19543)
  testthat::expect_identical(ex$periods[["2026_01"]]$value$child_reduction, ex$periods[["2026_11"]]$value$child_reduction)
})
