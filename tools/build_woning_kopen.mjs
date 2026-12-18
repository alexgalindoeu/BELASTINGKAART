#!/usr/bin/env node
// "Buying a home in Belgium": one calculator for the three regions and the pages around it,
// NL (nl/woning-kopen/) and FR (fr/acheter-un-logement/). Figures, tables and the calculator
// markup: tools/lib/woning-kopen-model.mjs.
//   node tools/build_woning_kopen.mjs [--check]
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderPage } from './lib/shell.mjs';
import { WEB } from './lib/pages.mjs';
import { DATA, K, PRICES, BASE, SLUG, priceSlug, NB, e, money, R, A, duty, NAME, IN, brRate, EVEN, sources, table, regionHead, priceTable, regionTable, faq, calculator } from './lib/woning-kopen-model.mjs';

const UPDATED = '2026-12-18';
const nl = n => money(n, 'nl'), fr = n => money(n, 'fr');
const P = [];
const add = (slug, make) => {
  for (const lang of ['nl', 'fr']) {
    const other = lang === 'nl' ? 'fr' : 'nl';
    P.push({ lang, route: BASE[lang] + slug[lang], pair: BASE[other] + slug[other], ...make[lang] });
  }
};
const home = { nl: '<a href="../">Woning kopen</a> › ', fr: '<a href="../">Acheter un logement</a> › ' };

add({ nl: '', fr: '' }, {
  nl: {
    title: 'Registratierechten berekenen 2026 | Belastingkaart', crumb: 'Woning kopen',
    description: 'Bereken de registratierechten op uw woning in Vlaanderen, Brussel en Wallonië naast elkaar: enige eigen woning of tweede verblijf, met officiële tarieven.',
    h1: 'Registratierechten berekenen in de drie gewesten',
    lead: `Dezelfde prijs, drie rekeningen. Voor uw enige eigen woning betaalt u ${R.fl} in Vlaanderen, ${R.wa} in Wallonië en in Brussel ${R.br} op het deel boven ${nl(A.amount)}.`,
    body: `${calculator('nl', 300000)}
<section>
  <h2>Welk gewest is het goedkoopst?</h2>
  <p>Dat hangt af van de prijs. Voor een enige eigen woning tot ${nl(EVEN.flanders)} betaalt u het minst in Brussel, omdat de eerste ${nl(A.amount)} er vrijgesteld is. Daarboven is Vlaanderen het goedkoopst. Boven ${nl(EVEN.wallonia)} betaalt u ook in Wallonië minder dan in Brussel.</p>
  <p>Het gewest waar de woning ligt, telt. Waar u vandaag woont, speelt geen rol.</p>
  ${priceTable('nl', true, '')}
</section>
<section>
  <h2>Geen enige eigen woning?</h2>
  <p>Dan vervalt het voordeel en liggen de gewesten dicht bij elkaar: ${R.flGen} in Vlaanderen en ${R.br} in Brussel en Wallonië. Zie <a href="${SLUG.second.nl}">registratierechten op een tweede woning</a>.</p>
</section>
<section>
  <h2>De voorwaarden naast elkaar</h2>
  ${table('Enige eigen woning, bestaande woning', ['Voorwaarde', ...regionHead('nl')], [
    ['Inschrijven binnen', '3 jaar', '3 jaar', '3 jaar'], ['Blijven wonen', 'minstens 1 jaar', '5 jaar', '3 jaar'], ['Maximumprijs', 'geen', nl(A.max_price), 'geen']])}
  <p class="help">Vlaanderen: voor koopovereenkomsten vanaf 1 januari 2026. In de drie gewesten mag u niet al volledig eigenaar zijn van een andere woning; de precieze regels en uitzonderingen verschillen.</p>
</section>
<section>
  <h2>Verder lezen</h2>
  <ul class="link-list">
    <li><a href="${SLUG.y2027.nl}">Vlaanderen: van ${R.fl} naar ${R.fl27} in 2027?</a></li>
    <li><a href="${SLUG.brussels.nl}">Brussel: het abattement</a></li>
    <li><a href="${SLUG.wallonia.nl}">Wallonië: het tarief van ${R.wa}</a></li>
    <li><a href="../wonen/registratiebelasting/">Vlaanderen: de regels in detail</a></li>
  </ul>
</section>
${faq([['Zijn de notariskosten inbegrepen?', 'Nee. U ziet alleen de registratiebelasting. Het ereloon van de notaris, de aktekosten en de kosten van de lening komen daarbovenop.'],
    ['Geldt dit ook voor nieuwbouw?', 'Niet als de aankoop onder de btw valt. Deze pagina gaat over woningen waarop u registratiebelasting betaalt.'],
    ['Zijn registratierechten en verkooprecht hetzelfde?', 'Bij de aankoop van een woning in de praktijk wel. In Vlaanderen heet de belasting officieel verkooprecht, een vorm van registratiebelasting.']], 'nl')}
${sources(['vl', 'alg', 'br', 'brf', 'wa'], 'nl')}`
  },
  fr: {
    title: 'Calcul des droits d’enregistrement 2026 | Belastingkaart', crumb: 'Acheter un logement',
    description: 'Calculez les droits d’enregistrement en Flandre, à Bruxelles et en Wallonie côte à côte : habitation propre et unique ou seconde résidence.',
    h1: 'Calculer les droits d’enregistrement dans les trois régions',
    lead: `Un même prix, trois factures. Pour votre habitation propre et unique, vous payez ${R.fl} en Flandre, ${R.wa} en Wallonie et, à Bruxelles, ${R.br} sur la partie au-delà de ${fr(A.amount)}.`,
    body: `${calculator('fr', 300000)}
<section>
  <h2>Quelle région est la moins chère ?</h2>
  <p>Cela dépend du prix. Pour une habitation propre et unique jusqu’à ${fr(EVEN.flanders)}, vous payez le moins à Bruxelles, où les premiers ${fr(A.amount)} sont exonérés. Au-delà, la Flandre est la moins chère. Au-dessus de ${fr(EVEN.wallonia)}, la Wallonie est elle aussi moins chère que Bruxelles.</p>
  <p>C’est la région où se trouve le logement qui compte. Votre domicile actuel ne joue aucun rôle.</p>
  ${priceTable('fr', true, '')}
</section>
<section>
  <h2>Ce n’est pas votre habitation unique ?</h2>
  <p>L’avantage disparaît et les régions se rapprochent : ${R.flGen} en Flandre et ${R.br} à Bruxelles et en Wallonie. Voir <a href="${SLUG.second.fr}">les droits d’enregistrement sur une deuxième habitation</a>.</p>
</section>
<section>
  <h2>Les conditions côte à côte</h2>
  ${table('Habitation propre et unique, logement existant', ['Condition', ...regionHead('fr')], [
    ['S’y domicilier dans les', '3 ans', '3 ans', '3 ans'], ['Y rester', 'au moins 1 an', '5 ans', '3 ans'], ['Prix maximum', 'aucun', fr(A.max_price), 'aucun']])}
  <p class="help">Flandre : pour les compromis signés à partir du 1er janvier 2026. Dans les trois régions, vous ne pouvez pas déjà être plein propriétaire d’une autre habitation ; les règles précises et les exceptions diffèrent.</p>
</section>
<section>
  <h2>Pour aller plus loin</h2>
  <ul class="link-list">
    <li><a href="${SLUG.y2027.fr}">Flandre : de ${R.fl} à ${R.fl27} en 2027 ?</a></li>
    <li><a href="${SLUG.brussels.fr}">Bruxelles : l’abattement</a></li>
    <li><a href="${SLUG.wallonia.fr}">Wallonie : le taux de ${R.wa}</a></li>
    <li><a href="../logement/droits-d-enregistrement/">Flandre : les règles en détail</a></li>
  </ul>
</section>
${faq([['Les frais de notaire sont-ils compris ?', 'Non. Vous voyez uniquement les droits d’enregistrement. Les honoraires du notaire, les frais d’acte et les frais de crédit s’y ajoutent.'],
    ['Est-ce valable pour un logement neuf ?', 'Pas si l’achat est soumis à la TVA. Cette page concerne les logements pour lesquels vous payez des droits d’enregistrement.'],
    ['Droits d’enregistrement et droit de vente, est-ce la même chose ?', 'Pour l’achat d’un logement, oui en pratique. En Flandre, l’impôt s’appelle officiellement « verkooprecht », une forme de droits d’enregistrement.']], 'fr')}
${sources(['vl', 'alg', 'br', 'brf', 'wa'], 'fr')}`
  }
});

add(SLUG.y2027, {
  nl: {
    title: 'Registratierechten 2027: 2 of 3 procent? | Belastingkaart', crumb: home.nl + 'Registratierechten 2027',
    description: 'Vlaanderen wil het tarief voor de enige eigen woning vanaf 1 januari 2027 verhogen. De datum van uw compromis beslist. Wat telt, en welk bewijs bewaart u?',
    h1: `Registratierechten in 2027: van ${R.fl} naar ${R.fl27} in Vlaanderen?`,
    lead: `De Vlaamse Regering wil het tarief voor de enige eigen woning op 1 januari 2027 optrekken van ${R.fl} naar ${R.fl27}. Volgens de Vlaamse Belastingdienst beslist de datum van de verkoopovereenkomst (het compromis), niet die van de akte.`,
    body: `<section>
  <h2>Waar staat het nu?</h2>
  <p>Stand op 18 december 2026: het tarief van ${R.fl} geldt. De verhoging staat in het voorontwerp van programmadecreet bij de begroting 2027. Wij konden de eindstemming in het Vlaams Parlement nog niet in een officiële bron nakijken. Daarom tonen we ${R.fl27} als aankondiging en rekent onze <a href="../">calculator</a> er niet mee.</p>
</section>
<section>
  <h2>Welke datum telt?</h2>
  ${table('Volgens standpunt SP 26021 van de Vlaamse Belastingdienst', ['Uw situatie', 'Tarief'], [
    ['Compromis vóór 1 januari 2027, akte in 2026', R.fl], ['Compromis vóór 1 januari 2027, akte in 2027', R.fl + ' mogelijk, met bewijs'],
    ['Compromis vanaf 1 januari 2027', R.fl27 + ' (aangekondigd)'], ['Gekruiste opties, akte vanaf 1 januari 2027', R.fl27 + ' (aangekondigd)']])}
  <p class="help">Het standpunt geldt onder voorbehoud: de decreetgever kan een andere regeling uitwerken. U moet ook aan alle andere voorwaarden voor de enige eigen woning voldoen.</p>
</section>
<section>
  <h2>Let op met een gekruiste optie</h2>
  <p>Een wederzijdse aankoop- en verkoopbelofte is volgens de Vlaamse Belastingdienst geen verkoopovereenkomst. De koop komt dan pas tot stand bij de akte, en die datum bepaalt het tarief.</p>
</section>
<section>
  <h2>Welk bewijs bewaart u?</h2>
  <ul>
    <li>het bewijs dat het voorschot vóór 1 januari 2027 is betaald;</li>
    <li>de kredietaanvraag, ondertekend door u en de bank;</li>
    <li>de datum waarop de notaris met de opzoekingen begon.</li>
  </ul>
  <p>De Vlaamse Belastingdienst vraagt notarissen om in de akte een verklaring over de datum van het compromis op te nemen. Voor akten na 30 april 2027 vraagt hij altijd bewijsstukken op.</p>
</section>
<section>
  <h2>Hoeveel scheelt het?</h2>
  <p>Eén procentpunt is 1.000${NB}euro per 100.000${NB}euro aankoopprijs. Wordt de verhoging ingevoerd, dan betaalt u op een woning van 300.000${NB}euro dus 3.000${NB}euro meer.</p>
  <p>Laat u daardoor niet opjagen: een compromis bindt u. Teken pas als de financiering en de staat van de woning duidelijk zijn.</p>
</section>
${sources(['sp', 'vl'], 'nl')}`
  },
  fr: {
    title: 'Droits d’enregistrement Flandre 2027 | Belastingkaart', crumb: home.fr + 'Flandre 2027',
    description: 'La Flandre veut relever le taux pour l’habitation propre et unique au 1er janvier 2027. La date de votre compromis est décisive. Quelles preuves garder ?',
    h1: `Droits d’enregistrement en 2027 : de ${R.fl} à ${R.fl27} en Flandre ?`,
    lead: `Le gouvernement flamand veut porter le taux pour l’habitation propre et unique de ${R.fl} à ${R.fl27} le 1er janvier 2027. Selon l’administration fiscale flamande, c’est la date du compromis qui compte, pas celle de l’acte.`,
    body: `<section>
  <h2>Où en est-on ?</h2>
  <p>Situation au 18 décembre 2026 : le taux de ${R.fl} s’applique. La hausse figure dans l’avant-projet de décret-programme accompagnant le budget 2027. Nous n’avons pas encore pu vérifier le vote final du Parlement flamand dans une source officielle. Nous présentons donc ${R.fl27} comme une annonce, et notre <a href="../">calculateur</a> ne l’utilise pas.</p>
</section>
<section>
  <h2>Quelle date compte ?</h2>
  ${table('Selon la position SP 26021 de l’administration fiscale flamande', ['Votre situation', 'Taux'], [
    ['Compromis avant le 1er janvier 2027, acte en 2026', R.fl], ['Compromis avant le 1er janvier 2027, acte en 2027', R.fl + ' possible, avec preuves'],
    ['Compromis à partir du 1er janvier 2027', R.fl27 + ' (annoncé)'], ['Options croisées, acte à partir du 1er janvier 2027', R.fl27 + ' (annoncé)']])}
  <p class="help">Cette position est donnée sous réserve : le législateur flamand peut prévoir d’autres règles. Vous devez aussi remplir toutes les autres conditions de l’habitation propre et unique.</p>
</section>
<section>
  <h2>Attention aux options croisées</h2>
  <p>Selon l’administration flamande, une promesse réciproque d’achat et de vente n’est pas un contrat de vente. La vente n’est alors conclue qu’à l’acte, et c’est cette date qui détermine le taux.</p>
</section>
<section>
  <h2>Quelles preuves garder ?</h2>
  <ul>
    <li>la preuve que l’acompte a été payé avant le 1er janvier 2027 ;</li>
    <li>la demande de crédit, signée par vous et par la banque ;</li>
    <li>la date à laquelle le notaire a commencé ses recherches.</li>
  </ul>
  <p>L’administration flamande demande aux notaires d’inscrire dans l’acte une déclaration sur la date du compromis. Pour les actes passés après le 30 avril 2027, elle demandera toujours des preuves.</p>
</section>
<section>
  <h2>Quelle différence en euros ?</h2>
  <p>Un point de pourcentage représente 1.000${NB}euros par tranche de 100.000${NB}euros. Si la hausse est adoptée, vous paierez donc 3.000${NB}euros de plus pour un logement de 300.000${NB}euros.</p>
  <p>Ne vous précipitez pas pour autant : un compromis vous engage. Ne signez que lorsque le financement et l’état du logement sont clairs.</p>
</section>
${sources(['sp', 'vl'], 'fr')}`
  }
});

add(SLUG.second, {
  nl: {
    title: 'Registratierechten tweede woning 2026 | Belastingkaart', crumb: home.nl + 'Tweede woning',
    description: 'Registratierechten op een tweede woning in Vlaanderen, Brussel en Wallonië: de gewone tarieven, een calculator en wat het kost per aankoopprijs.',
    h1: 'Registratierechten op een tweede woning',
    lead: `Koopt u een tweede verblijf of een woning om te verhuren, dan betaalt u het gewone tarief: ${R.flGen} in Vlaanderen en ${R.br} in Brussel en Wallonië.`,
    body: `${calculator('nl', 250000, false)}
<section>
  <h2>Het verschil met een enige eigen woning</h2>
  <p>Voor een woning van 250.000${NB}euro in Vlaanderen betaalt u ${nl(duty(250000, 'flanders', false))} in plaats van ${nl(duty(250000, 'flanders', true))}. In Wallonië is dat ${nl(duty(250000, 'wallonia', false))} in plaats van ${nl(duty(250000, 'wallonia', true))}.</p>
  ${priceTable('nl', false, '../')}
</section>
<section>
  <h2>Verkoopt u uw vorige woning nog?</h2>
  <p>Dan is uw nieuwe woning niet altijd een tweede woning voor de belasting. In Wallonië kunt u het verlaagde tarief krijgen als u zich in de akte verbindt om de vorige woning binnen 3 jaar te verkopen. In Brussel kunt u het abattement binnen 2 jaar na de aankoop alsnog vragen. Vraag de notaris naar de regel in uw gewest vóór u tekent.</p>
</section>
${sources(['alg', 'br', 'brf', 'wa'], 'nl')}`
  },
  fr: {
    title: 'Droits d’enregistrement : 2e habitation | Belastingkaart', crumb: home.fr + 'Deuxième habitation',
    description: 'Droits d’enregistrement sur une deuxième habitation en Flandre, à Bruxelles et en Wallonie : taux ordinaires, calculateur et montants par prix d’achat.',
    h1: 'Droits d’enregistrement sur une deuxième habitation',
    lead: `Pour une résidence secondaire ou un logement à louer, vous payez le taux ordinaire : ${R.flGen} en Flandre et ${R.br} à Bruxelles et en Wallonie.`,
    body: `${calculator('fr', 250000, false)}
<section>
  <h2>La différence avec une habitation propre et unique</h2>
  <p>Pour un logement de 250.000${NB}euros en Flandre, vous payez ${fr(duty(250000, 'flanders', false))} au lieu de ${fr(duty(250000, 'flanders', true))}. En Wallonie, c’est ${fr(duty(250000, 'wallonia', false))} au lieu de ${fr(duty(250000, 'wallonia', true))}.</p>
  ${priceTable('fr', false, '../')}
</section>
<section>
  <h2>Vous vendez encore votre ancien logement ?</h2>
  <p>Votre nouveau logement n’est alors pas toujours une deuxième habitation pour l’impôt. En Wallonie, vous pouvez obtenir le taux réduit si vous vous engagez dans l’acte à revendre l’ancien logement dans les 3 ans. À Bruxelles, vous pouvez encore demander l’abattement dans les 2 ans qui suivent l’achat. Demandez au notaire la règle de votre région avant de signer.</p>
</section>
${sources(['alg', 'br', 'brf', 'wa'], 'fr')}`
  }
});

const benefit = A.amount * brRate, at = duty(A.max_price, 'brussels', true), above = duty(A.max_price + 1, 'brussels', true);
add(SLUG.brussels, {
  nl: {
    title: 'Registratierechten Brussel: abattement | Belastingkaart', crumb: home.nl + 'Brussel',
    description: 'Hoe werkt het Brusselse abattement op registratierechten? Het vrijgestelde deel, de maximumprijs, de woonplicht en wat u betaalt per aankoopprijs.',
    h1: 'Registratierechten in Brussel: zo werkt het abattement',
    lead: `In Brussel is het tarief ${R.br}. Voor uw enige eigen woning betaalt u niets op de eerste ${nl(A.amount)}: een voordeel tot ${nl(benefit)}.`,
    body: `<section>
  <h2>Wat betaalt u?</h2>
  ${regionTable('brussels', 'nl')}
</section>
<section>
  <h2>De grens van ${nl(A.max_price)}</h2>
  <p>Het abattement vervalt volledig zodra prijs en lasten samen boven ${nl(A.max_price)} uitkomen. Op precies ${nl(A.max_price)} betaalt u ${nl(at)}. Is de prijs één euro hoger, dan betaalt u ongeveer ${nl(above)}. Reken dus ook de lasten mee die u van de verkoper overneemt.</p>
</section>
<section>
  <h2>De voorwaarden</h2>
  <ul>
    <li>De woning ligt in een van de 19 Brusselse gemeenten en u koopt ze als natuurlijke persoon, volledig en in volle eigendom.</li>
    <li>U bent niet al volledig eigenaar van een andere woning.</li>
    <li>U vestigt er uw hoofdverblijfplaats binnen 3 jaar en blijft er 5 jaar zonder onderbreking.</li>
  </ul>
  <p>Voor energiewerken en voor bouwgrond bestaan aparte abattementen. Die berekenen wij niet.</p>
</section>
<section>
  <h2>Vergelijk met de andere gewesten</h2>
  <p>Tot ${nl(EVEN.flanders)} is Brussel voor een enige eigen woning goedkoper dan Vlaanderen, tot ${nl(EVEN.wallonia)} ook goedkoper dan Wallonië. <a href="../">Bereken het voor uw prijs</a>.</p>
</section>
${sources(['br', 'brf'], 'nl')}`
  },
  fr: {
    title: 'Abattement à Bruxelles en 2026 | Belastingkaart', crumb: home.fr + 'Bruxelles',
    description: 'Comment fonctionne l’abattement bruxellois sur les droits d’enregistrement ? Partie exonérée, prix maximum, résidence et montants par prix d’achat.',
    h1: 'Droits d’enregistrement à Bruxelles : comment marche l’abattement',
    lead: `À Bruxelles, le taux est de ${R.br}. Pour votre habitation propre et unique, vous ne payez rien sur les premiers ${fr(A.amount)} : un avantage allant jusqu’à ${fr(benefit)}.`,
    body: `<section>
  <h2>Combien payez-vous ?</h2>
  ${regionTable('brussels', 'fr')}
</section>
<section>
  <h2>Le seuil de ${fr(A.max_price)}</h2>
  <p>L’abattement disparaît entièrement dès que le prix et les charges dépassent ensemble ${fr(A.max_price)}. À exactement ${fr(A.max_price)}, vous payez ${fr(at)}. Si le prix est plus élevé d’un seul euro, vous payez environ ${fr(above)}. Comptez donc aussi les charges que vous reprenez du vendeur.</p>
</section>
<section>
  <h2>Les conditions</h2>
  <ul>
    <li>Le logement se trouve dans l’une des 19 communes bruxelloises et vous l’achetez comme personne physique, en totalité et en pleine propriété.</li>
    <li>Vous n’êtes pas déjà plein propriétaire d’une autre habitation.</li>
    <li>Vous y établissez votre résidence principale dans les 3 ans et y restez 5 ans sans interruption.</li>
  </ul>
  <p>Des abattements distincts existent pour les travaux énergétiques et les terrains à bâtir. Nous ne les calculons pas.</p>
</section>
<section>
  <h2>Comparer avec les autres régions</h2>
  <p>Pour une habitation propre et unique, Bruxelles est moins chère que la Flandre jusqu’à ${fr(EVEN.flanders)} et moins chère que la Wallonie jusqu’à ${fr(EVEN.wallonia)}. <a href="../">Calculez pour votre prix</a>.</p>
</section>
${sources(['br', 'brf'], 'fr')}`
  }
});

add(SLUG.wallonia, {
  nl: {
    title: 'Registratierechten Wallonië 2026 | Belastingkaart', crumb: home.nl + 'Wallonië',
    description: 'Registratierechten in Wallonië: het verlaagde tarief voor de enige eigen woning, de voorwaarden, de verkoop van uw vorige woning en bedragen per prijs.',
    h1: `Registratierechten in Wallonië: ${R.wa} voor de enige eigen woning`,
    lead: `In Wallonië betaalt u ${R.wa} op uw enige eigen woning en ${R.waGen} als u niet aan de voorwaarden voldoet.`,
    body: `<section>
  <h2>Wat betaalt u?</h2>
  ${regionTable('wallonia', 'nl')}
</section>
<section>
  <h2>De voorwaarden</h2>
  <ul>
    <li>U gaat binnen 3 jaar in de woning wonen en blijft er 3 volle jaren.</li>
    <li>U koopt, samen met eventuele medekopers, de volledige woning in volle eigendom.</li>
    <li>U bezit niet al een andere woning volledig in volle eigendom, in België of in het buitenland.</li>
  </ul>
  <p>Vertrekt u te vroeg, dan betaalt u het verschil met het gewone tarief bij.</p>
</section>
<section>
  <h2>Hebt u nog een andere woning?</h2>
  <p>U krijgt het verlaagde tarief toch als u zich in de akte verbindt om die woning binnen 3 jaar te verkopen. Een garage, een handelspand of een terrein is geen hinderpaal. Een woning die u samen met iemand anders dan uw medekoper bezit, ook niet. Kopen twee mensen samen en bezit één van hen al een woning, dan geldt het verlaagde tarief voor het deel van de andere.</p>
</section>
<section>
  <h2>En de oude voordelen?</h2>
  <p>De chèque-habitat bestaat niet meer voor woningen die vanaf 2025 zijn gekocht. Wie hem al had, behoudt hem voor de resterende jaren van de lening.</p>
</section>
${sources(['wa'], 'nl')}`
  },
  fr: {
    title: 'Droits d’enregistrement Wallonie 2026 | Belastingkaart', crumb: home.fr + 'Wallonie',
    description: 'Droits d’enregistrement en Wallonie : le taux réduit pour l’habitation propre et unique, les conditions, la revente de l’ancien logement et les montants.',
    h1: `Droits d’enregistrement en Wallonie : ${R.wa} pour l’habitation propre et unique`,
    lead: `En Wallonie, vous payez ${R.wa} sur votre habitation propre et unique et ${R.waGen} si vous ne remplissez pas les conditions.`,
    body: `<section>
  <h2>Combien payez-vous ?</h2>
  ${regionTable('wallonia', 'fr')}
</section>
<section>
  <h2>Les conditions</h2>
  <ul>
    <li>Vous vous installez dans le logement dans les 3 ans et y restez 3 années entières.</li>
    <li>Vous achetez, avec vos éventuels coacquéreurs, la totalité du logement en pleine propriété.</li>
    <li>Vous ne possédez pas déjà la totalité d’une autre habitation en pleine propriété, en Belgique ou à l’étranger.</li>
  </ul>
  <p>Si vous partez trop tôt, vous payez la différence avec le taux ordinaire.</p>
</section>
<section>
  <h2>Vous avez encore un autre logement ?</h2>
  <p>Vous obtenez quand même le taux réduit si vous vous engagez dans l’acte à revendre ce logement dans les 3 ans. Un garage, un commerce ou un terrain n’est pas un obstacle. Un logement détenu avec une autre personne que votre coacquéreur non plus. Si vous achetez à deux et que l’un de vous possède déjà une habitation, le taux réduit s’applique à la part de l’autre.</p>
</section>
<section>
  <h2>Et les anciens avantages ?</h2>
  <p>Le chèque-habitat n’existe plus pour les logements achetés depuis 2025. Ceux qui en bénéficiaient déjà le conservent pour les années d’emprunt restantes.</p>
</section>
${sources(['wa'], 'fr')}`
  }
});

// One page per price: the six amounts, the cheapest region and the gap, all computed.
PRICES.forEach((p, i) => {
  const own = K.compare(p, true, DATA), min = Math.min(...own.map(r => r.duty)), max = Math.max(...own.map(r => r.duty));
  const low = own.find(r => r.duty === min).region, high = own.find(r => r.duty === max).region;
  const row = lang => table(lang === 'nl' ? `Registratiebelasting op ${nl(p)}, in euro` : `Droits d’enregistrement sur ${fr(p)}, en euros`,
    lang === 'nl' ? ['Gewest', 'Enige eigen woning', 'Andere woning'] : ['Région', 'Habitation propre et unique', 'Autre logement'],
    K.REGIONS.map(r => [NAME[lang][r], e(duty(p, r, true)), e(duty(p, r, false))]));
  const over = p > A.max_price, taxed = Math.max(0, p - A.amount);
  const near = lang => [PRICES[i - 1], PRICES[i + 1]].filter(Boolean).map(q =>
    `    <li><a href="../${priceSlug(q, lang)}">${lang === 'nl' ? `Registratierechten op ${nl(q)}` : `Droits d’enregistrement sur ${fr(q)}`}</a></li>`).join('\n');
  const [f, b, w] = own.map(r => r.duty);
  add({ nl: priceSlug(p, 'nl'), fr: priceSlug(p, 'fr') }, {
    nl: {
      title: `Registratierechten op ${e(p)} euro | Belastingkaart`, crumb: home.nl + nl(p),
      description: `Registratierechten op een woning van ${e(p)} euro: ${e(f)} euro in Vlaanderen, ${e(b)} in Brussel en ${e(w)} in Wallonië voor een enige eigen woning.`,
      h1: `Registratierechten op een woning van ${nl(p)}`,
      lead: `Is dit uw enige eigen woning, dan betaalt u het minst ${IN.nl[low]}: ${nl(min)}. Het meest betaalt u ${IN.nl[high]}: ${nl(max)}, een verschil van ${nl(max - min)}.`,
      body: `<section>
  <h2>De drie gewesten naast elkaar</h2>
  ${row('nl')}
</section>
<section>
  <h2>Zo komen we aan die bedragen</h2>
  <ul>
    <li><b>Vlaanderen:</b> ${R.fl} op ${nl(p)} is ${nl(f)}.</li>
    <li><b>Brussel:</b> ${over ? `de prijs ligt boven ${nl(A.max_price)}, dus er is geen abattement. ${R.br} op ${nl(p)} is ${nl(b)}.` : taxed ? `de eerste ${nl(A.amount)} is vrijgesteld. U betaalt ${R.br} op de resterende ${nl(taxed)}: ${nl(b)}.` : `de hele prijs valt binnen het vrijgestelde deel van ${nl(A.amount)}, dus u betaalt niets.`}</li>
    <li><b>Wallonië:</b> ${R.wa} op ${nl(p)} is ${nl(w)}.</li>
  </ul>
  <p class="help">Zonder notariskosten en zonder btw, en alleen als u aan alle <a href="../">voorwaarden</a> voldoet.</p>
</section>
${calculator('nl', p)}
<section>
  <h2>Andere prijzen</h2>
  <ul class="link-list">
${near('nl')}
  </ul>
</section>
${sources(['vl', 'alg', 'br', 'wa'], 'nl')}`
    },
    fr: {
      title: `Droits d’enregistrement ${e(p)} euros | Belastingkaart`, crumb: home.fr + fr(p),
      description: `Droits d’enregistrement sur ${e(p)} euros : ${e(f)} euros en Flandre, ${e(b)} à Bruxelles et ${e(w)} en Wallonie pour une habitation propre et unique.`,
      h1: `Droits d’enregistrement sur un logement de ${fr(p)}`,
      lead: `Si c’est votre habitation propre et unique, vous payez le moins ${IN.fr[low]} : ${fr(min)}. C’est ${IN.fr[high]} que vous payez le plus : ${fr(max)}, soit un écart de ${fr(max - min)}.`,
      body: `<section>
  <h2>Les trois régions côte à côte</h2>
  ${row('fr')}
</section>
<section>
  <h2>D’où viennent ces montants ?</h2>
  <ul>
    <li><b>Flandre :</b> ${R.fl} sur ${fr(p)}, soit ${fr(f)}.</li>
    <li><b>Bruxelles :</b> ${over ? `le prix dépasse ${fr(A.max_price)}, il n’y a donc pas d’abattement. ${R.br} sur ${fr(p)}, soit ${fr(b)}.` : taxed ? `les premiers ${fr(A.amount)} sont exonérés. Vous payez ${R.br} sur les ${fr(taxed)} restants : ${fr(b)}.` : `tout le prix entre dans la partie exonérée de ${fr(A.amount)} : vous ne payez rien.`}</li>
    <li><b>Wallonie :</b> ${R.wa} sur ${fr(p)}, soit ${fr(w)}.</li>
  </ul>
  <p class="help">Hors frais de notaire et hors TVA, et seulement si vous remplissez toutes les <a href="../">conditions</a>.</p>
</section>
${calculator('fr', p)}
<section>
  <h2>Autres prix</h2>
  <ul class="link-list">
${near('fr')}
  </ul>
</section>
${sources(['vl', 'alg', 'br', 'wa'], 'fr')}`
    }
  });
});

export function buildAll() {
  const files = new Map();
  for (const p of P) {
    const up = '../'.repeat(p.route.split('/').length - 1);
    let html = renderPage({ ...p, updated: UPDATED });
    if (p.body.includes('id="wk-form"')) html = html
      .replace(`<link rel="stylesheet" href="${up}css/legal.css">`, m => `${m}\n<link rel="stylesheet" href="${up}css/woning-kopen.css">`)
      .replace(`<script defer src="${up}js/ui.js"></script>`, m => `${m}\n<script defer src="${up}js/woning-kopen.js"></script>`);
    files.set(p.route + 'index.html', html);
  }
  return files;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check'), stale = [];
  for (const [rel, html] of buildAll()) {
    const file = path.join(WEB, rel);
    if (await readFile(file, 'utf8').catch(() => null) === html) continue;
    stale.push(rel);
    if (check) continue;
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, html);
  }
  if (check && stale.length) { console.error('Stale pages (npm run build:woning-kopen): ' + stale.join(', ')); process.exit(1); }
  console.log(check ? 'Home-purchase pages are up to date.' : `Wrote ${stale.length} of ${P.length} home-purchase pages.`);
}
