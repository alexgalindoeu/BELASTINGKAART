# Registration duties on a home purchase (R/14_home_purchase.R): mirror of test/woning-kopen.test.mjs.
hp_yaml <- function(f) yaml::read_yaml(file.path("..", "..", "params", "2026", f))
hp_params <- list(wonen = hp_yaml("wonen.yaml"), aankoop = hp_yaml("aankoop.yaml"))
hp_fx <- jsonlite::fromJSON(file.path("..", "..", "test", "fixtures", "home_purchase_cases.json"), simplifyVector = FALSE)

testthat::test_that("R matches the independent fixture in the three regions", {
  testthat::expect_gte(length(hp_fx$cases), 140)
  for (c in hp_fx$cases) {
    r <- calculate_home_purchase_duty(c$price, c$region, c$only_own_home, hp_params)
    testthat::expect_identical(r$status, "confirmed")
    testthat::expect_equal(r$duty, c$duty, tolerance = 1e-12, label = paste(c$price, c$region, c$only_own_home))
  }
})

testthat::test_that("an unconfirmed rule blocks its region and bad input fails", {
  p <- hp_params; p$aankoop$wallonia_reduced_rate$status <- "provisional"
  testthat::expect_identical(calculate_home_purchase_duty(300000, "wallonia", TRUE, p)$status, "blocked")
  testthat::expect_identical(calculate_home_purchase_duty(300000, "flanders", TRUE, p)$status, "confirmed")
  for (v in list(0, -1, 1.5, NaN, "300000")) testthat::expect_error(calculate_home_purchase_duty(v, "flanders", TRUE, hp_params), "price")
  testthat::expect_error(calculate_home_purchase_duty(1000, "luxembourg", TRUE, hp_params), "region")
  testthat::expect_error(calculate_home_purchase_duty(1000, "flanders", NA, hp_params), "only_own_home")
  for (n in setdiff(names(hp_params$aankoop), "meta")) validate_parameter_provenance(hp_params$aankoop[[n]], n)
})
