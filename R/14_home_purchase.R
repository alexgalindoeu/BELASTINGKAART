# Registration duties on the purchase of an existing home, per region (2026). Mirror of
# web/js/woning-kopen.js; shared cases in test/fixtures/home_purchase_cases.json.
# params: list(wonen = , aankoop = ) as in params/<year>/*.yaml. Whole euros in, unrounded duty out.

home_purchase_rules <- function(params) list(
  flanders = list(reduced = params$wonen$reduced_rate_only_own_home, general = params$wonen$general_rate),
  brussels = list(abatement = params$aankoop$brussels_home_abatement, general = params$aankoop$brussels_general_rate),
  wallonia = list(reduced = params$aankoop$wallonia_reduced_rate, general = params$aankoop$wallonia_general_rate))

calculate_home_purchase_duty <- function(price, region, only_own_home, params) {
  if (!is.numeric(price) || length(price) != 1L || !is.finite(price) || price <= 0 || price != floor(price) || price > 1e8)
    stop("price must be a whole positive amount in euros", call. = FALSE)
  if (!is.logical(only_own_home) || length(only_own_home) != 1L || is.na(only_own_home))
    stop("only_own_home must be TRUE or FALSE", call. = FALSE)
  rules <- home_purchase_rules(params)[[region]]
  if (is.null(rules)) stop("unknown region", call. = FALSE)
  if (!all(vapply(rules, parameter_is_usable, TRUE)))
    return(list(status = "blocked", duty = NULL))
  general <- if (region == "flanders") rules$general$value$from_2022 else rules$general$value
  abatement <- 0; rate <- general
  if (only_own_home && region == "flanders") rate <- rules$reduced$value$from_2025
  if (only_own_home && region == "wallonia") rate <- rules$reduced$value
  if (only_own_home && region == "brussels" && price <= rules$abatement$value$max_price)
    abatement <- min(price, rules$abatement$value$amount)
  base <- price - abatement
  list(status = "confirmed", rate = rate, abatement = abatement, base = base, duty = round(base * rate * 1000) / 1000)
}
