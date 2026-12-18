// Registration duties on the purchase of an existing home in the three regions (2026).
// Pure calculation (tested in Node, mirror of R/14_home_purchase.R) and the calculator of
// nl/woning-kopen/ and fr/acheter-un-logement/. The rules come from the page's JSON block, which
// tools/build_woning_kopen.mjs copies from web/data/parameters.json.
(() => {
  const REGIONS = ["flanders", "brussels", "wallonia"];
  function duty(price, region, onlyOwnHome, params) {
    if (typeof price !== "number" || !Number.isInteger(price) || price <= 0 || price > 1e8) throw new Error("price must be a whole positive amount in euros");
    if (typeof onlyOwnHome !== "boolean") throw new Error("onlyOwnHome must be true or false");
    const w = params.wonen, a = params.aankoop;
    const rules = {
      flanders: { reduced: w.reduced_rate_only_own_home, general: w.general_rate },
      brussels: { abatement: a.brussels_home_abatement, general: a.brussels_general_rate },
      wallonia: { reduced: a.wallonia_reduced_rate, general: a.wallonia_general_rate }
    }[region];
    if (!rules) throw new Error("unknown region");
    if (!Object.values(rules).every(p => p && p.status === "confirmed")) return { status: "blocked", duty: null };
    let rate = region === "flanders" ? rules.general.value.from_2022 : rules.general.value;
    let abatement = 0;
    if (onlyOwnHome && region === "flanders") rate = rules.reduced.value.from_2025;
    if (onlyOwnHome && region === "wallonia") rate = rules.reduced.value;
    if (onlyOwnHome && region === "brussels" && price <= rules.abatement.value.max_price) abatement = Math.min(price, rules.abatement.value.amount);
    const base = price - abatement;
    return { status: "confirmed", rate, abatement, base, duty: Math.round(base * rate * 1000) / 1000 };
  }
  const compare = (price, onlyOwnHome, params) => REGIONS.map(region => ({ region, ...duty(price, region, onlyOwnHome, params) }));

  // "350000", "350.000", "350 000", "350.000,50 €" -> whole euros; null when it is not an amount.
  function readPrice(text) {
    const s = String(text ?? "").replace(/[\s\u00a0\u202f€]/g, "");
    if (!/^(\d+|\d{1,3}(\.\d{3})+)(,\d{1,2})?$/.test(s)) return null;
    const n = Math.round(Number(s.replace(/\./g, "").replace(",", ".")));
    return n > 0 && n <= 1e8 ? n : null;
  }
  const euro = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  window.BKWoningKopen = Object.freeze({ REGIONS, duty, compare, readPrice, euro });

  if (typeof document === "undefined") return;
  const form = document.getElementById("wk-form");
  if (!form) return;
  const { params, text } = JSON.parse(document.getElementById("wk-data").textContent);
  const out = document.getElementById("wk-result"), error = document.getElementById("wk-error"), price = form.elements.price;
  function update() {
    const p = readPrice(price.value);
    error.hidden = p !== null;
    price.setAttribute("aria-invalid", String(p === null));
    out.hidden = p === null;
    if (p === null) return;
    const own = form.elements.own.value === "yes";
    const rows = compare(p, own, params);
    if (rows.some(r => r.status !== "confirmed")) { out.hidden = true; return; }
    const max = Math.max(...rows.map(r => r.duty)) || 1, min = Math.min(...rows.map(r => r.duty));
    for (const r of rows) {
      const li = out.querySelector(`[data-region="${r.region}"]`);
      li.classList.toggle("is-lowest", r.duty === min);
      li.querySelector(".wk-amount").textContent = euro(r.duty) + " " + text.unit;
      li.querySelector(".wk-bar span").style.width = Math.max(1, 100 * r.duty / max) + "%";
      li.querySelector(".wk-how").textContent = text.how
        .replace("{rate}", String(Math.round(r.rate * 1000) / 10).replace(".", ","))
        .replace("{base}", euro(r.base)) + (r.abatement ? text.abatement.replace("{a}", euro(r.abatement)) : "");
    }
    const low = rows.filter(r => r.duty === min), high = Math.max(...rows.map(r => r.duty));
    out.querySelector(".wk-summary").textContent = text.summary
      .replace("{region}", low.map(r => text.regions[r.region]).join(text.and)).replace("{diff}", euro(high - min));
    out.querySelector(".wk-cliff").hidden = !(own && p > params.aankoop.brussels_home_abatement.value.max_price);
  }
  form.addEventListener("input", update);
  form.addEventListener("change", update);
  form.addEventListener("submit", e => { e.preventDefault(); update(); });
  update();
})();
