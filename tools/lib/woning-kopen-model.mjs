// Shared pieces of the home-purchase pages: figures, formatting, sources, tables, calculator.
// Every rate and amount comes from web/data/parameters.json, through the same function the
// browser uses (web/js/woning-kopen.js). Quotes: docs/sources/woning_kopen_2026-12-18.md.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { WEB } from './pages.mjs';
import { figure } from './figures.mjs';

export const DATA = JSON.parse(readFileSync(path.join(WEB, 'data/parameters.json'), 'utf8'));
const ctx = { window: {} };
vm.runInNewContext(readFileSync(path.join(WEB, 'js/woning-kopen.js'), 'utf8'), ctx);
export const K = ctx.window.BKWoningKopen;
export const PRICES = [150000, 200000, 250000, 275000, 300000, 350000, 400000, 450000, 500000, 600000, 750000];
export const BASE = { nl: 'nl/woning-kopen/', fr: 'fr/acheter-un-logement/' };
export const SLUG = {
  y2027: { nl: 'registratierechten-2027/', fr: 'droits-d-enregistrement-flandre-2027/' },
  second: { nl: 'tweede-woning/', fr: 'deuxieme-habitation/' },
  brussels: { nl: 'brussel/', fr: 'bruxelles/' },
  wallonia: { nl: 'wallonie/', fr: 'wallonie/' }
};
export const priceSlug = (p, lang) => `${p}-euro${lang === 'fr' ? 's' : ''}/`;

export const NB = '\u00a0';
export const e = K.euro;
export const money = (n, lang) => e(n) + NB + (lang === 'fr' ? 'euros' : 'euro');
const pct = p => figure(p, 'pct') + NB + '%';
export const R = {
  fl: pct('wonen.reduced_rate_only_own_home.from_2025'), flGen: pct('wonen.general_rate.from_2022'),
  fl27: figure('wonen.announced_reduced_rate_2027', 'pct', { announced: true }) + NB + '%',
  br: pct('aankoop.brussels_general_rate'), wa: pct('aankoop.wallonia_reduced_rate'), waGen: pct('aankoop.wallonia_general_rate')
};
export const A = DATA.aankoop.brussels_home_abatement.value;
export const duty = (p, region, own) => {
  const r = K.duty(p, region, own, DATA);
  if (r.status !== 'confirmed') throw new Error('not confirmed: ' + region);
  return r.duty;
};
export const NAME = {
  nl: { flanders: 'Vlaanderen', brussels: 'Brussel', wallonia: 'Wallonië' },
  fr: { flanders: 'Flandre', brussels: 'Bruxelles', wallonia: 'Wallonie' }
};
export const IN = {
  nl: { flanders: 'in Vlaanderen', brussels: 'in Brussel', wallonia: 'in Wallonië' },
  fr: { flanders: 'en Flandre', brussels: 'à Bruxelles', wallonia: 'en Wallonie' }
};
// Price up to which Brussels is the cheaper one for an only own home: general x (p - A) = r x p.
export const brRate = DATA.aankoop.brussels_general_rate.value;
const even = r => Math.floor(brRate * A.amount / (brRate - r));
export const EVEN = { flanders: even(DATA.wonen.reduced_rate_only_own_home.value.from_2025), wallonia: even(DATA.aankoop.wallonia_reduced_rate.value) };

const VL = 'https://www.vlaanderen.be/belastingen-en-begroting/vlaamse-belastingen/registratiebelasting/verkooprecht/tarieven-in-het-verkooprecht/';
const SRC = {
  vl: [VL + 'verlaagd-tarief-in-het-verkooprecht-voor-de-aankoop-van-de-enige-eigen-woning', 'Vlaamse Belastingdienst: verlaagd tarief enige eigen woning', 'Vlaamse Belastingdienst : taux réduit pour l’habitation propre et unique (en néerlandais)'],
  alg: [VL + 'algemeen-tarief-in-het-verkooprecht', 'Vlaamse Belastingdienst: algemeen tarief', 'Vlaamse Belastingdienst : taux général (en néerlandais)'],
  sp: ['https://www.vlaanderen.be/vlaamse-belastingdienst/sp26021', 'Vlaamse Belastingdienst: standpunt SP 26021', 'Vlaamse Belastingdienst : position SP 26021 (en néerlandais)'],
  br: ['https://be.brussels/en/taxes-finances/taxes/property-related-taxes/registration-duties/abatement', 'Brussels Hoofdstedelijk Gewest: abattement (pagina in het Engels)', 'Région de Bruxelles-Capitale : abattement (page en anglais)'],
  brf: ['https://admin.be.brussels/sites/default/files/2025-04/20170130_lhu_jae_verkooprechten_droits_de_vente_2026.pdf', 'Brussels Hoofdstedelijk Gewest: fiscale fiche verkooprechten 2026 (pdf)', 'Région de Bruxelles-Capitale : fiche fiscale droits de vente 2026 (pdf)'],
  wa: ['https://logement.wallonie.be/storage/logement/documents/content/news/fiscalite-wallonne/pdf-reforme-droits-enregistrement-faq.pdf', `SPW Logement: vragen en antwoorden over het tarief van ${R.wa} (pdf in het Frans)`, `SPW Logement : questions et réponses sur le taux de ${R.wa} (pdf)`]
};
export const sources = (keys, lang) => `<section>
  <h2>${lang === 'nl' ? 'Officiële bronnen' : 'Sources officielles'}</h2>
  <ul class="link-list">
${keys.map(k => `    <li><a href="${SRC[k][0]}" rel="noopener">${SRC[k][lang === 'nl' ? 1 : 2]}</a></li>`).join('\n')}
  </ul>
  <p class="help">${lang === 'nl' ? 'Geraadpleegd op 18 december 2026. Belastingkaart is geen notaris en geen fiscaal adviseur: laat uw situatie nakijken voor u tekent.' : 'Consultées le 18 décembre 2026. Belastingkaart n’est ni notaire ni conseiller fiscal : faites vérifier votre situation avant de signer.'}</p>
</section>`;

export const table = (caption, head, rows) => `<div class="table-scroll"><table class="data-table">
<caption>${caption}</caption>
<thead><tr>${head.map((h, i) => `<th scope="col"${i ? ' class="num"' : ''}>${h}</th>`).join('')}</tr></thead>
<tbody>
${rows.map(r => `<tr>${r.map((c, i) => i ? `<td class="num">${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('\n')}
</tbody>
</table></div>`;
export const regionHead = lang => K.REGIONS.map(r => NAME[lang][r]);
const CAPTION = {
  nl: ['Andere woning, bijvoorbeeld een tweede verblijf: registratiebelasting in euro', 'Enige eigen woning: registratiebelasting in euro'],
  fr: ['Autre logement, par exemple une résidence secondaire : droits d’enregistrement en euros', 'Habitation propre et unique : droits d’enregistrement en euros']
};
export const priceTable = (lang, own, up) => table(CAPTION[lang][Number(own)], [lang === 'nl' ? 'Aankoopprijs' : 'Prix d’achat', ...regionHead(lang)],
  PRICES.map(p => [`<a href="${up}${priceSlug(p, lang)}">${e(p)}</a>`, ...K.REGIONS.map(r => e(duty(p, r, own)))]));
export const regionTable = (region, lang) => table(`${lang === 'nl' ? 'Registratiebelasting' : 'Droits d’enregistrement'} ${IN[lang][region]}, ${lang === 'nl' ? 'in euro' : 'en euros'}`,
  lang === 'nl' ? ['Aankoopprijs', 'Enige eigen woning', 'Andere woning', 'Voordeel'] : ['Prix d’achat', 'Habitation propre et unique', 'Autre logement', 'Avantage'],
  PRICES.map(p => { const a = duty(p, region, true), b = duty(p, region, false); return [`<a href="../${priceSlug(p, lang)}">${e(p)}</a>`, e(a), e(b), e(b - a)]; }));
export const faq = (items, lang) => `<section>
  <h2>${lang === 'nl' ? 'Veelgestelde vragen' : 'Questions fréquentes'}</h2>
${items.map(([q, a]) => `  <details><summary>${q}</summary><p>${a}</p></details>`).join('\n')}
</section>`;

const CALC = {
  nl: {
    price: 'Aankoopprijs (euro)', help: 'Voor een bestaande woning, zonder btw en zonder notariskosten.', q: 'Wordt dit uw enige eigen woning?', yes: 'Ja', no: 'Nee',
    err: 'Vul een bedrag in, bijvoorbeeld 300.000.', title: 'Registratiebelasting per gewest',
    cliff: `Boven ${money(A.max_price, 'nl')} vervalt het Brusselse abattement volledig.`, note: 'Afgerond op de euro, met de tarieven die vandaag gelden. Het resultaat klopt alleen als u aan alle voorwaarden voldoet.',
    text: { how: '{rate}' + NB + '% op {base} euro', abatement: ', na een abattement van {a} euro', summary: 'Het laagst: {region}. Verschil met het duurste gewest: {diff} euro.', and: ' en ', unit: 'euro', regions: NAME.nl }
  },
  fr: {
    price: 'Prix d’achat (euros)', help: 'Pour un logement existant, hors TVA et hors frais de notaire.', q: 'Sera-t-il votre habitation propre et unique ?', yes: 'Oui', no: 'Non',
    err: 'Indiquez un montant, par exemple 300.000.', title: 'Droits d’enregistrement par région',
    cliff: `Au-delà de ${money(A.max_price, 'fr')}, l’abattement bruxellois disparaît entièrement.`, note: 'Arrondi à l’euro, aux taux en vigueur aujourd’hui. Le résultat n’est exact que si vous remplissez toutes les conditions.',
    text: { how: '{rate}' + NB + '% sur {base} euros', abatement: ', après un abattement de {a} euros', summary: 'Le moins élevé : {region}. Écart avec la région la plus chère : {diff} euros.', and: ' et ', unit: 'euros', regions: NAME.fr }
  }
};
export function calculator(lang, price, own = true) {
  const t = CALC[lang];
  const pick = (o, keys) => Object.fromEntries(keys.map(k => [k, { status: o[k].status, value: o[k].value }]));
  const params = { wonen: pick(DATA.wonen, ['reduced_rate_only_own_home', 'general_rate']), aankoop: pick(DATA.aankoop, Object.keys(DATA.aankoop)) };
  return `<section class="wk" aria-label="${t.title}">
<form id="wk-form" class="block" novalidate>
<label class="field"><span>${t.price}</span><input name="price" type="text" inputmode="numeric" autocomplete="off" value="${e(price)}" aria-describedby="wk-help wk-error"></label>
<p class="help" id="wk-help">${t.help}</p>
<p class="form-error" id="wk-error" role="alert" hidden>${t.err}</p>
<fieldset class="wk-own"><legend>${t.q}</legend>
<label><input type="radio" name="own" value="yes"${own ? ' checked' : ''}> ${t.yes}</label>
<label><input type="radio" name="own" value="no"${own ? '' : ' checked'}> ${t.no}</label>
</fieldset>
</form>
<div class="result" id="wk-result" aria-live="polite" hidden>
<p class="result-label">${t.title}</p>
<ul class="wk-regions">
${K.REGIONS.map(r => `<li data-region="${r}"><span class="wk-name">${NAME[lang][r]}</span><b class="wk-amount"></b><span class="wk-bar" aria-hidden="true"><span></span></span><span class="wk-how"></span></li>`).join('\n')}
</ul>
<p class="wk-summary"></p>
<p class="result-hint wk-cliff" hidden>${t.cliff}</p>
<p class="help">${t.note}</p>
</div>
<script type="application/json" id="wk-data">${JSON.stringify({ params, text: t.text }).replace(/</g, '\\u003c')}</script>
</section>`;
}
