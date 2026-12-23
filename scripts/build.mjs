// Statische build van de Williams-site (NL). Draai: node scripts/build.mjs
// Bron: data/works.json + de teksten hieronder. Output: dist/
import fs from 'node:fs';
import path from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const OUT = root + 'dist/';
// Basispad: '/' lokaal, '/williams-art/' op GitHub Pages (BASE=/williams-art/ node scripts/build.mjs)
const BASE = process.env.BASE || '/';
const works = JSON.parse(fs.readFileSync(root + 'data/works.json', 'utf8'));
// Volgorde: recent naar oud, werken zonder jaar achteraan. ("Nieuw" van de oude site gold voor 2025 en telt niet meer.)
works.sort((a, b) => (+b.year || 0) - (+a.year || 0));
const by = Object.fromEntries(works.map(w => [w.slug, w]));

/* ---------- Feiten per werk (enkel uit de oude site) ---------- */
const SPECS = {
  'mystique-sphere': { h: 250, rows: [['Diameter', '250 cm'], ['Materiaal', 'Cortenstaal'], ['Gewicht', '750 kg']] },
  'me-myself-and-i': { h: 230, rows: [['Afmetingen', '230 × 190 × 20 cm']] },
  'illusion-pente': { h: 120, rows: [['Diameter', '± 120 cm'], ['Gewicht', '± 40 kg'], ['Vorm', 'Dodecaëder']] },
  'boeddha': { h: 150, rows: [['Afmetingen', '150 × 230 × 40 cm'], ['Materiaal', 'Staal, met de hand uitgesneden'], ['Licht', 'Verwerkt achter het staal']] },
  'layered-sphere': { h: 160, rows: [['Materiaal', 'Massief cortenstaal'], ['Diameter', '70, 100 of 160 cm'], ['Oplage', '9 genummerde exemplaren per maat']] },
  'mystique-men': { h: 250, rows: [['Hoogte', '60 cm op sokkel, of 250 cm'], ['Brons', 'Kleine versie van 30 of 60 cm']] },
  'ring-of-hope': { h: 400, rows: [['Materiaal', 'Cortenstaal'], ['Diameter', '2, 3 of 4 m'], ['Oplage', '8 genummerde exemplaren per maat'], ['In voorbereiding', 'Een versie van 8 m']] },
  'welding-sphere': { h: 160, rows: [['Materiaal', 'Cortenstaal'], ['Diameter', '160 cm'], ['Oplage', '9 genummerde exemplaren'], ['Beschikbaar', 'Nr. 8/9 en 9/9']] },
  'showerlady': { h: 120, rows: [['Afmetingen', '120 × 80 × 10 cm'], ['Materiaal', 'Cortenstaal']] },
  'desire-perceptible': { h: 250, rows: [['Afmetingen', '250 × 150 × 60 cm'], ['Materiaal', 'Indaten-staal']] },
  'division': { h: 400, rows: [['Hoogte', '400 cm'], ['Diameter', '400 cm'], ['Materiaal', 'Staal van ArcelorMittal']] },
  'through-your-eyes': { h: 310, rows: [['Afmetingen', '310 × 210 × 260 cm'], ['Onderscheiding', 'Zilveren medaille, RHS Hampton Court Palace'], ['Te zien', 'RHS Garden Wisley, Londen']] },
  'fantasy-flame-pillars': { h: 400, rows: [['Opdrachtgever', 'Tomorrowland, Boom'], ['Aantal', '12 pilaren'], ['Afmetingen', '400 cm hoog, ± 80 cm breed'], ['Voet', '250 kg, opgegoten met beton'], ['Boog', '± 200 kg per stuk']] },
  'proud': { h: 900, rows: [['Hoogte', '9 m in Knokke-Heist, 3 m in Beervelde'], ['Gewicht', '3,5 ton en 160 kg'], ['Brons', 'Kleine versie, 60 × 36 × 10 cm']] },
};

const CATS = {
  'cortenstaal-tuinkunst': { t: 'Cortenstalen beelden', short: 'Cortenstaal' },
  'abstracte-beelden-tuin': { t: 'Abstracte tuinbeelden', short: 'Abstract' },
  'grote-tuinbeelden': { t: 'Grote tuinbeelden', short: 'Groot' },
};

/* ---------- Helpers ---------- */
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const IMG = '/assets/img/';
const srcset = i => `${IMG}${i.src}-900.webp 900w, ${IMG}${i.src}-1800.webp 1800w`;
const ar = i => i && i.w && i.h ? `${i.w}/${i.h}` : '4/5';
function pic(i, alt, sizes = '(max-width: 800px) 90vw, 40vw', cls = '', eager = false) {
  if (!i) return '';
  return `<img class="${cls}" src="${IMG}${i.src}-900.webp" srcset="${srcset(i)}" sizes="${sizes}" width="${i.w}" height="${i.h}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}
const page = i => `/assets/img/paginas/${i}`;
const workUrl = w => `/portfolio/${w.slug}/`;
const metaLine = w => [w.year, w.material && w.material.split(',')[0].replace(' (ArcelorMittal)', '')].filter(Boolean).join(', ');

const I = (name, extra = '') => `<i class="ph-light ph-${name} ${extra}" aria-hidden="true"></i>`;
const ICON = { arrow: I('arrow-right'), back: I('arrow-left'), close: I('x'), down: I('caret-down'), ig: I('instagram-logo') };
const CONTACT_LABEL = 'Neem contact op';

/* ---------- Layout: header zoals de schets, footer ---------- */
const NAV = [['/agenda/', 'Agenda', 'agenda'], ['/over-william/', 'Over William', 'over'], ['/opdrachten/', 'Opdrachten', 'opdrachten'], ['/contact/', 'Contact', 'contact']];

function shell({ title, desc, body, active = '', bodyClass = '' }) {
  const sub = [['/werk/', `Alle werken`, works.length, by['ring-of-hope'].cover], ...Object.entries(CATS).map(([k, c]) => [`/${k}/`, c.t, works.filter(w => w.categories.includes(k)).length, by[{ 'cortenstaal-tuinkunst': 'welding-sphere', 'abstracte-beelden-tuin': 'equilibre', 'grote-tuinbeelden': 'proud' }[k]].cover])];
  return `<!doctype html>
<html lang="nl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#fcfcfb">
<link rel="icon" href="/assets/brand/favicon.jpg">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Jost:wght@300;400;500&family=Tenor+Sans&display=swap" rel="stylesheet">
<link rel="stylesheet" href="https://unpkg.com/@phosphor-icons/web@2.1.1/src/light/style.css">
<link rel="stylesheet" href="/assets/css/site.css">
</head>
<body class="${bodyClass}">
<a class="skip" href="#main">Naar de inhoud</a>
<header class="hd">
  <div class="hd-l">
    <button class="burger" aria-expanded="false" aria-controls="nav" aria-label="Menu"><i></i><i></i><i></i></button>
    <nav class="nav" id="nav" aria-label="Hoofdmenu">
      <button class="nav-werk" aria-expanded="false" aria-controls="sub">Werk</button>
      ${NAV.map(([h, l]) => `<a href="${h}">${l}</a>`).join('')}
      <a href="https://www.instagram.com/williams.art.design/" target="_blank" rel="noopener">Instagram</a>
      <div class="lang"><button class="lang-b" aria-expanded="false" aria-label="Taal kiezen"><span class="lang-cur">NL</span> ${ICON.down}</button><ul><li><a aria-current="true" data-short="NL">Nederlands</a></li><li><a data-short="FR">Français</a></li><li><a data-short="EN">English</a></li><li><a data-short="DE">Deutsch</a></li></ul></div>
    </nav>
  </div>
  <div class="hd-r">
    <a href="/" class="mark-sm" aria-label="Williams, naar de startpagina"><img src="/assets/brand/Williams_Logo_new.svg" width="1325" height="210" alt="" aria-hidden="true"></a>
  </div>
</header>
<div class="sub" id="sub" hidden>
  ${sub.map(([h, t, n]) => `<a href="${h}">${t} <span>${n}</span></a>`).join('')}
</div>
<main id="main">
${body}
</main>
${footer()}
<div class="lb" hidden role="dialog" aria-modal="true" aria-label="Beeld"><button class="lb-x" aria-label="Sluiten">${ICON.close}</button><button class="lb-p" aria-label="Vorige">${ICON.back}</button><figure><img alt=""><figcaption></figcaption></figure><button class="lb-n" aria-label="Volgende">${ICON.arrow}</button></div>
<aside class="nl" hidden aria-labelledby="nl-t">
  <img src="${IMG}werken/sphere/making-of-01-900.webp" alt="" loading="lazy">
  <div class="nl-b">
    <button class="nl-x" aria-label="Sluiten">${ICON.close}</button>
    <h2 id="nl-t">Nieuw werk zie je hier eerst</h2>
    <p>Een paar keer per jaar: nieuwe beelden, exposities en een blik in het atelier.</p>
    <form class="nl-f"><label class="vh" for="nl-e">E-mailadres</label><input id="nl-e" type="email" required placeholder="naam@domein.be" autocomplete="email"><button>Inschrijven</button></form>
    <p class="nl-ok" hidden>Bedankt, je staat op de lijst.</p>
  </div>
</aside>
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/ScrollTrigger.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/lenis@1.1.13/dist/lenis.min.js"></script>
<script src="/assets/js/site.js"></script>
</body>
</html>`;
}

function footer() {
  const ig = ['ring-of-hope', 'mystique-men', 'endless-sphere', 'welding-sphere', 'omhelzing', 'koesteren'].map((s, i) => {
    const w = by[s]; const im = w.gallery[1] || w.cover;
    return `<a href="https://www.instagram.com/williams.art.design/" target="_blank" rel="noopener" class="ig-i">${pic(im, `${w.title} op Instagram`, '16vw')}</a>`;
  }).join('');
  return `<footer class="ft">
  <div class="ft-ig">
    <a class="ft-igh" href="https://www.instagram.com/williams.art.design/" target="_blank" rel="noopener">${ICON.ig} @williams.art.design</a>
    <div class="ig-row">${ig}</div>
  </div>
  <div class="ft-main">
    <div class="ft-c">
      <a class="ft-big" href="mailto:roobrouck.william@gmail.com">roobrouck.william@gmail.com</a>
      <a class="ft-big" href="tel:+32497535158">0497 53 51 58</a>
    </div>
    <div class="ft-a">
      <p>Atelier Williams<br>Veldstraat 9<br>9270 Laarne</p>
      <a class="link" href="https://maps.google.com/?q=Veldstraat+9+9270+Laarne" target="_blank" rel="noopener">Route ${ICON.arrow}</a>
    </div>
    <nav class="ft-n" aria-label="Footer">
      <a href="/werk/">Werk</a>${NAV.map(([h, l]) => `<a href="${h}">${l}</a>`).join('')}
      ${Object.entries(CATS).map(([k, c]) => `<a href="/${k}/" class="mute">${c.t}</a>`).join('')}
    </nav>
    <form class="ft-nl nl-f2" id="nieuwsbrief">
      <label for="ft-e">Nieuwsbrief: nieuw werk en exposities, een paar keer per jaar.</label>
      <div><input id="ft-e" type="email" required placeholder="naam@domein.be" autocomplete="email"><button>Inschrijven</button></div>
      <p class="nl-ok" hidden>Bedankt, je staat op de lijst.</p>
    </form>
  </div>
  <div class="ft-word" aria-hidden="true"><img src="/assets/brand/Williams_Logo_new.svg" width="1325" height="210" alt="" loading="lazy"></div>
  <div class="ft-base"><span>The Love story of art &amp; craft</span><span>BE 0771 792 178</span><span><a href="/privacy-policy/">Privacy</a>  <a href="/cookie-policy/">Cookies</a></span><span><a href="https://wizarts.be" target="_blank" rel="noopener">Website door Wizarts</a></span></div>
</footer>`;
}

/* ---------- Bouwstenen ---------- */
const dimOf = w => { const r = SPECS[w.slug] && SPECS[w.slug].rows.find(([k]) => /Afmeting|Hoogte|Diameter/.test(k)); return r ? r[1] : ''; };
function tile(w, opts = {}) {
  const i = opts.img || w.cover;
  return `<a class="tile" href="${workUrl(w)}" style="--ar:${ar(i)}">
    <span class="tile-img">${pic(i, w.title, opts.sizes || '(max-width: 800px) 70vw, 28vw')}</span>
    <span class="cap"><span class="cap-t">${esc(w.title)}</span><span class="cap-m">${esc(metaLine(w))}</span></span>
  </a>`;
}
function ruler(h, label) {
  const ticks = Array.from({ length: 11 }, (_, i) => `<i style="bottom:${i * 10}%"><b>${i ? i + ' m' : ''}</b></i>`).join('');
  return `<div class="ruler" style="--h:${h / 10}%" aria-label="${esc(label)}"><div class="ruler-scale">${ticks}</div><div class="ruler-fill"><span>${esc(label)}</span></div><div class="ruler-man" style="--m:18%"></div></div>`;
}

/* ---------- Home ---------- */
const STRIP = ['ring-of-hope', 'endless-sphere', 'omhelzing', 'through-your-eyes', 'the-sun', 'i-c', 'proud', 'coloured-marbles', 'welding-sphere', 'equilibre', 'over-the-edge', 'mystique-men'];
function strip(slugs) {
  const heights = [74, 56, 88, 62, 80, 50, 70, 92, 60];
  const aligns = ['start', 'end', 'center', 'start', 'end', 'center'];
  const tiles = slugs.map((s, k) => `<div class="st-cell" style="--sh:${heights[k % heights.length]}%;align-self:${aligns[k % aligns.length]}">${tile(by[s], { sizes: '(max-width: 800px) 60vw, 26vw' })}</div>`).join('');
  return `<section class="strip" aria-label="Werken in beweging"><div class="st-track">${tiles}${tiles.replace(/<a /g, '<a tabindex="-1" aria-hidden="true" ')}</div><div class="st-nav"><button type="button" class="st-b" data-dir="-1" aria-label="Terug in de strook">←</button><button type="button" class="st-b" data-dir="1" aria-label="Verder in de strook">→</button></div></section>`;
}
const SCALE = [
  ['proud', 900, '9 m', 'Proud', 'Gemaakt voor de triënnale van Knokke-Heist. De stad kocht het werk voor de rotonde aan de Heistlaan: negen meter hoog, drie en een halve ton cortenstaal.'],
  ['division', 400, '4 m', 'Division', 'Drie broers, drie profielen in staal van ArcelorMittal. Ze groeien uit elkaar en blijven verbonden in één punt: hun geboorte.'],
  ['fantasy-flame-pillars', 400, '4 m', 'Fantasy Flame Pillars', 'Tomorrowland vroeg in 2012 een decor dat met vuur kon samengaan. Het festival bestelde er twaalf en zet ze elk jaar opnieuw op.'],
  ['through-your-eyes', 310, '3,10 m', 'Through your eyes', 'Zilveren medaille op de RHS Hampton Court Palace Garden Festival in 2019. Vandaag staat het in RHS Garden Wisley bij Londen.'],
];

function home() {
  const scale = SCALE.map(([s, h, lab, t, txt]) => {
    const w = by[s]; const im = s === 'through-your-eyes' ? w.gallery[0] : (s === 'fantasy-flame-pillars' ? w.gallery[1] || w.cover : w.cover);
    return `<article class="sc-item" data-h="${h}" data-label="${lab}">
      <a class="sc-img" href="${workUrl(w)}">${pic(im, t, '(max-width: 800px) 90vw, 44vw')}</a>
      <div class="sc-txt"><h3><a href="${workUrl(w)}">${t}</a></h3><p>${txt}</p><p class="sc-dim">${esc(SPECS[s].rows[0][1])}</p></div>
    </article>`;
  }).join('');
  const scatter = [['mystique-sphere', 'c2 s4'], ['abscence', 'c7 s3 dn'], ['female-wave', 'c10 s3'], ['yoni', 'c1 s3 dn2'], ['subtige-men', 'c5 s4'], ['showerlady', 'c10 s2 dn']]
    .map(([s, cls], k) => `<div class="sct ${cls}" data-speed="${[0.15, 0.4, 0.25, 0.35, 0.1, 0.45][k]}">${tile(by[s], { sizes: '(max-width: 800px) 80vw, 30vw' })}</div>`).join('');
  const steps = [
    ['Uitsnijden', 'Zware stalen platen, op maat gesneden naar de schets.', 'making-of-01'],
    ['Walsen en plooien', 'Het staal krijgt zijn ronding en zijn hoeken.', 'making-of-02'],
    ['Lassen', 'Deel per deel, naadloos aan elkaar gelast.', 'making-of-03'],
    ['Roesten', 'Het beeld verlaat het atelier grijs. Buiten kleurt het roestbruin.', 'making-of-05'],
  ];
  const proc = steps.map(([t, txt, f]) => `<li class="pr-step"><figure>${pic({ src: `werken/proud/${f}`, w: 1200, h: 900 }, `Proud in het atelier: ${t.toLowerCase()}`, '(max-width: 800px) 90vw, 36vw')}</figure><div><h3>${t}</h3><p>${txt}</p></div></li>`).join('');
  const moments = [['2022', 'Venetië', 'Biënnale Artbox Expo'], ['2021', 'Zürich', 'Artbox Expo'], ['2019', 'Londen', 'Zilver op RHS Hampton Court'], ['2018', 'Knokke-Heist', 'Proud, triënnale']]
    .map(([y, p, t]) => `<li><span class="mo-y">${y}</span><span class="mo-p">${p}</span><span class="mo-t">${t}</span></li>`).join('');

  const body = `
<section class="hero">
  <h1 class="hero-mark"><span class="hm-word"><img src="/assets/brand/Williams_Logo_new.svg" width="1325" height="210" alt="Williams" fetchpriority="high"></span></h1>
</section>
${strip(STRIP)}
<section class="scale" aria-labelledby="sc-t">
  <div class="sc-head"><h2 id="sc-t">Op ware grootte</h2><p>Een beeld van negen meter zie je niet op een scherm. Vier werken, met hun echte maten.</p></div>
  <div class="sc-list">${scale}</div>
</section>
<section class="scatter" aria-label="Uit de collectie">${scatter}</section>
<section class="process" aria-labelledby="pr-t">
  <div class="pr-sticky">
    <h2 id="pr-t">Van schets tot laatste laspunt</h2>
    <p>William doet alles zelf, in zijn atelier in Laarne. Zo ontstond Proud.</p>
    <ol class="pr-nav" aria-hidden="true">${steps.map(([t]) => `<li>${t}</li>`).join('')}</ol>
  </div>
  <ol class="pr-steps">${proc}</ol>
</section>
<section class="where" aria-labelledby="wh-t">
  <h2 id="wh-t">Waar het werk stond</h2>
  <div class="wh-grid">
    <figure class="wh-vid"><video src="/assets/video/fujirebio.mp4" poster="/assets/video/fujirebio-poster.jpg" muted loop playsinline preload="none" data-autoplay></video><figcaption><b>Fujirebio, Zwijnaarde</b> Een monumentaal werk voor de bedrijfssite, 2024</figcaption></figure>
    <figure class="wh-a">${pic({ src: 'paginas/will4', w: 1200, h: 1600 }, 'Werk van William op de kunstenroute Kwa-art', '30vw')}<figcaption><b>Kwa-art, Kwaremont</b> Expositie en kunstenroute, 2024</figcaption></figure>
    <figure class="wh-b">${pic({ src: 'paginas/will1', w: 1200, h: 1600 }, 'Wintertentoonstelling in de Winterbar', '24vw')}<figcaption><b>Winterbar</b> Wintertentoonstelling, 2024</figcaption></figure>
  </div>
  <ol class="moments">${moments}</ol>
  <a class="link" href="/agenda/">Volledige agenda ${ICON.arrow}</a>
</section>`;
  return shell({ title: 'Homepage - Williams Design', desc: 'Beelden in cortenstaal, staal, brons, licht en vuur van William Roobrouck, gemaakt in zijn atelier in Laarne. Werk uit de collectie of op maat.', body, bodyClass: 'is-home' });
}

/* ---------- Pagina's na de homepage (opbouw goedgekeurd in PROJECT.md §17) ----------
   Elke pagina een eigen compositie. Geen lijsten met lijntjes, geen split-headers, enkel echte foto's. */
const IMGS = {};
works.forEach(w => [w.cover, ...w.gallery, ...w.makingOf].forEach(i => { if (i) IMGS[i.src] = i; }));
const im = src => IMGS[src] || { src, w: 1800, h: 1350 };
const PAG = { IMG_1043: [1800, 1350], equilibre_01: [1800, 1350], mystique_men_22: [1800, 1350], will1: [1800, 2213], will2: [1800, 1983], will4: [1800, 2319], will5: [1800, 2338] };
const pg = n => ({ src: `paginas/${n}`, w: PAG[n][0], h: PAG[n][1] });
const isWide = i => i.w / i.h > 1.05;
// Dubbele foto's per werk (gemaakt door scripts/dupes.py)
const DUPES = fs.existsSync(root + 'data/dupes.json') ? JSON.parse(fs.readFileSync(root + 'data/dupes.json', 'utf8')) : {};
const SITE = 'https://williams-art-design.com';
// Broodkruimels: zichtbaar pad plus BreadcrumbList voor zoekmachines. trail = [[titel, url], ...], laatste zonder url
function crumbs(trail) {
  trail = [['Home', '/'], ...trail];
  const ld = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: trail.map(([t, u], k) => ({ '@type': 'ListItem', position: k + 1, name: t, ...(u ? { item: SITE + u } : {}) })) };
  return `<nav class="crumbs" aria-label="Kruimelpad"><ol>${trail.map(([t, u]) => `<li>${u ? `<a href="${u}">${esc(t)}</a>` : `<span aria-current="page">${esc(t)}</span>`}</li>`).join('')}</ol></nav>
<script type="application/ld+json">${JSON.stringify(ld)}</script>`;
}
const contactUrl = (o, werk) => `/contact/?onderwerp=${o}${werk ? `&werk=${encodeURIComponent(werk)}` : ''}`;
const ctaBtn = (href = '/contact/') => `<a class="btn" href="${href}">${CONTACT_LABEL} ${ICON.arrow}</a>`;

/* Verspreide werken: liggende foto's krijgen 5 kolommen, staande 3 of 4.
   Links en rechts wisselen af, met een ander verloop per positie. Dezelfde regel staat in site.js (filter). */
const SPREAD = [[1, 0], [8, 1], [3, 2], [9, 0], [1, 3], [6, 1]];
function spreadStyle(i, k) {
  const [start, drop] = SPREAD[k % SPREAD.length];
  const span = isWide(i) ? 5 : (k % 2 ? 3 : 4);
  return `grid-column:${Math.min(start, 13 - span)}/span ${span};--drop:${drop}`;
}
function spread(list, cls = '') {
  return `<div class="pg-spread ${cls}">${list.map((w, k) => `<div class="pg-sw" data-cats="${w.categories.join(' ')}" data-wide="${isWide(w.cover) ? 1 : 0}" style="${spreadStyle(w.cover, k)}">${tile(w, { sizes: '(max-width: 900px) 90vw, 40vw' })}</div>`).join('')}</div>`;
}

/* ---------- Werk ---------- */
function werk() {
  const filters = [['alle', 'Alle', works.length], ...Object.entries(CATS).map(([k, c]) => [k, c.short, works.filter(w => w.categories.includes(k)).length])];
  return shell({
    title: 'Werk - Williams Design', active: 'werk',
    desc: 'Alle beelden van William Roobrouck: cortenstaal, staal, brons, licht en vuur. Uit de collectie of op maat gemaakt in zijn atelier in Laarne.',
    body: `<div class="pg pg-werk">
  ${crumbs([['Werk']])}
  <header class="pg-wh"><h1>Werk</h1>
    <div class="pg-filter" role="group" aria-label="Toon werken">${filters.map(([k, t, n], i) => `<button type="button" data-f="${k}" aria-pressed="${!i}">${t} <span>${n}</span></button>`).join('')}</div>
  </header>
  ${spread(works)}
</div>`,
  });
}

/* ---------- Werkpagina ---------- */
function werkpagina(w, i) {
  const next = works[(i + 1) % works.length];
  const spec = SPECS[w.slug];
  const rows = [...(spec ? spec.rows : w.specLines.map(l => { const [a, ...b] = String(l).split(':'); return b.length ? [a.trim(), b.join(':').trim()] : ['', a]; }))];
  if (w.year) rows.unshift(['Jaar', w.year]);
  if (w.material && !rows.some(([k]) => k === 'Materiaal')) rows.push(['Materiaal', w.material.replace(/\s*\(ArcelorMittal\)/, '')]);
  if (w.locations.length && !rows.some(([k]) => k === 'Te zien')) rows.push(['Te zien', w.locations.join(', ')]);
  // Galerij: geen dubbels, hoogstens 6 foto's in beeld en één over de volle breedte. De rest zit in de lightbox.
  const skip = new Set([w.cover.src, ...(DUPES[w.slug] || [])]);
  const gal = w.gallery.filter(g => !skip.has(g.src));
  const shown = gal.slice(0, 6), rest = gal.slice(6);
  const RHYTHM = ['g-l', 'g-r', 'g-c'];
  const galHtml = shown.map((g, k) => {
    const cls = k === 0 && isWide(g) ? 'g-full' : RHYTHM[(k - (isWide(shown[0]) ? 1 : 0) + 3) % 3];
    return `<figure class="pg-g ${cls}"><button class="zoom" style="--ar:${ar(g)}" data-full="${IMG}${g.src}-1800.webp" data-cap="${esc(w.title)}" aria-label="${esc(w.title)}, groter bekijken">${pic(g, w.title, cls === 'g-full' ? '(max-width: 900px) 100vw, 92vw' : '(max-width: 900px) 100vw, 46vw')}</button></figure>`;
  }).join('') + (rest.length ? `<div hidden>${rest.map(g => `<button class="zoom" data-full="${IMG}${g.src}-1800.webp" data-cap="${esc(w.title)}" tabindex="-1" aria-hidden="true"></button>`).join('')}</div>
    <p class="pg-all"><button type="button" class="link" data-open-gal>Alle ${gal.length} foto's bekijken ${ICON.arrow}</button></p>` : '');
  const cat = w.categories[0];
  const mk = w.makingOf.map(m => `<button class="zoom mk-i" style="--ar:${ar(m)}" data-full="${IMG}${m.src}-1800.webp" data-cap="${esc(w.title)} in het atelier" aria-label="${esc(w.title)} in het atelier, groter bekijken">${pic(m, `${w.title} in het atelier`, '(max-width: 900px) 70vw, 30vw')}</button>`).join('');
  return shell({
    title: `${w.title} - Williams Design`, active: 'werk',
    desc: `${w.title}${w.year ? ` (${w.year})` : ''}, een beeld van William Roobrouck. ${w.story[0] ? w.story[0].slice(0, 110) : 'Handgemaakt in zijn atelier in Laarne.'}`.slice(0, 158),
    body: `<article class="pg pg-wp">
  ${crumbs([['Werk', '/werk/'], ...(cat ? [[CATS[cat].t, `/${cat}/`]] : []), [w.title]])}
  <section class="pg-wp-top${isWide(w.cover) ? '' : ' is-tall'}">
    <button class="zoom pg-wp-img" style="--ar:${ar(w.cover)}" data-full="${IMG}${w.cover.src}-1800.webp" data-cap="${esc(w.title)}" aria-label="${esc(w.title)}, groter bekijken">${pic(w.cover, w.title, '(max-width: 900px) 100vw, 62vw', '', true)}</button>
    <div class="pg-wp-info">
      <h1>${esc(w.title)}</h1>
      ${rows.length ? `<dl class="pg-facts">${rows.map(([k, v]) => `<div>${k ? `<dt>${esc(k)}</dt>` : ''}<dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}
      <p class="pg-price">Prijs op aanvraag</p>
      ${ctaBtn(contactUrl('werk', w.title))}
    </div>
  </section>
  ${w.story.length ? `<div class="pg-story">${w.story.map(p => `<p>${esc(p)}</p>`).join('')}</div>` : ''}
  ${galHtml ? `<section class="pg-gal" aria-label="Beelden van ${esc(w.title)}">${galHtml}</section>` : ''}
  ${mk ? `<section class="pg-mk" aria-labelledby="mk-t"><h2 id="mk-t">In het atelier</h2><div class="mk-row">${mk}</div></section>` : ''}
  <p class="pg-backs"><a class="back" href="/werk/">${ICON.back} Alle werken</a>${cat ? `<a class="back" href="/${cat}/">${ICON.back} ${esc(CATS[cat].t)}</a>` : ''}</p>
  <a class="pg-next" href="${workUrl(next)}"><span>Volgend werk</span><b>${esc(next.title)}</b><span class="pg-next-i">${pic(next.cover, next.title, '(max-width: 900px) 40vw, 22vw')}</span></a>
</article>`,
  });
}

/* ---------- Categoriepagina's ----------
   Titel, beschrijving en tekst woordelijk van de oude site (SEO-pagina's, PROJECT.md: volledige tekst behouden).
   Blokken: ['h2'|'h3'|'p', tekst], ['ul', [items]], ['steps', [[titel, tekst]]], ['links', [[tekst, url]]] */
const CAT_PAGE = {
  'cortenstaal-tuinkunst': {
    title: 'Tuinkunst in cortenstaal | Williams Design', img: pg('IMG_1043'), alt: 'Twee bollen in cortenstaal op een terras',
    desc: 'Op zoek naar unieke tuinkunst in cortenstaal? Ontdek de handgemaakte, robuuste en volledig weerbestendige tuinbeelden van William Roobrouck.',
    intro: ['Cortenstaal tuinkunst: balans in robuustheid', 'Cortenstaal is een van de meest geliefde materialen voor buitenkunst, en dat is niet zonder reden. De warme, roestbruine kleur vormt een schitterend contrast met de natuurlijke elementen in je tuin.', 'William Roobrouck ontwerpt en creëert unieke tuinkunst van cortenstaal die naadloos opgaat in elke buitenruimte, van strakke moderne tuinen tot weelderige landschappen.'],
    text: [
      ['h2', 'Wat is cortenstaal?'],
      ['p', 'Cortenstaal, ook wel weervast staal genoemd, heeft een unieke eigenschap: het beschermt zichzelf. Door blootstelling aan de buitenlucht vormt zich een dichte roestlaag, de zogeheten patina. Deze oxidatielaag sluit het materiaal af en voorkomt dat het staal verder doorroest.'],
      ['p', 'Esthetisch gezien is het materiaal een echte kameleon. De aardse, oranjebruine tinten lichten prachtig op in de avondzon en blenden moeiteloos met herfstkleuren, hout en de frisgroene beplanting in de tuin.'],
      ['h2', 'Cortenstaal en de natuur gaan hand in hand'],
      ['p', 'Dankzij die natuurlijke oxidatielaag is het materiaal niet alleen extreem duurzaam en weerbestendig, maar ook volledig onderhoudsvrij. Ideaal voor een kunstwerk buiten. Je hoeft het beeld niet te lakken, niet schoon te schrobben en in de winter kan het gewoon buiten blijven staan. Het cortenstaal leeft met de seizoenen mee en wordt met de jaren eigenlijk alleen maar mooier.'],
      ['h2', 'Hoe wordt cortenstaal tuinkunst gemaakt?'],
      ['p', 'Elk kunstwerk van William Roobrouck begint met een visie en een ruw stuk staal. Van het snijden en walsen tot het vakkundig lassen: William doet alles zelf in zijn eigen atelier. De stugge, robuuste eigenschappen van cortenstaal vragen om technische vakkennis en precisie.'],
      ['steps', [
        ['Ontwerp &amp; uitsnede', 'Alles begint met een schets of concept. Vervolgens worden de zware stalen platen met uiterste precisie op maat uitgesneden.'],
        ['Walsen &amp; plooien', 'Om de dynamiek in het beeld te krijgen, wordt het staal gewalst of geplooid. Hier ontstaat de basis voor de ronde vormen of strakke geometrische hoeken.'],
        ['Lassen', 'Dit is het échte handwerk. De losse elementen worden naadloos en ijzersterk aan elkaar gelast.'],
        ['Het roestproces', 'Het kunstwerk verlaat het atelier vaak nog als donkergrijs, blank staal. Eenmaal buiten in de elementen doet de natuur de rest en ontwikkelt het beeld zijn warme, roestbruine kleur.'],
      ]],
      ['p', 'William is gespecialiseerd in grote werken. Hij laat zich niet afschrikken door de stugheid, het gewicht of de uitdagende bewerking van het materiaal. Integendeel: met zijn technische bagage zet hij deze zware platen moeiteloos om in verfijnd abstract werk of strakke geometrische objecten.'],
      ['links', [['Meer over grote werken', '/grote-tuinbeelden/'], ['Meer over abstracte werken', '/abstracte-beelden-tuin/']]],
      ['h2', 'Cortenstaal tuinkunst op maat'],
      ['p', 'Naast de bestaande collectie kun je er ook voor kiezen om een werk volledig op maat te laten maken. Heb je een specifieke, uitdagende plek in de tuin of zoek je een eyecatcher met specifieke afmetingen?'],
      ['p', 'William denkt met je mee over de juiste verhoudingen, de lichtinval en de beste plaatsing. Van het eerste idee tot de uiteindelijke installatie in je tuin: je krijgt een uniek, handgemaakt object dat perfect aansluit bij jouw omgeving.'],
    ],
  },
  'abstracte-beelden-tuin': {
    title: 'Abstracte beelden voor je tuin | Williams Design', img: pg('equilibre_01'), alt: 'Equilibre, een halve maan in cortenstaal in een tuin',
    desc: 'Op zoek naar abstracte beelden voor je tuin? Ontdek de unieke, handgemaakte sculpturen in staal en brons van kunstenaar William Roobrouck.',
    intro: ['Abstracte beelden voor de tuin: een spel van vorm &amp; verbeelding', 'Een tuin is meer dan alleen groen. Het is een verlengstuk van je leefomgeving, een plek voor rust, beleving en inspiratie. Met een abstract beeld in de tuin creëer je een uniek spanningsveld tussen de organische vormen van de natuur en de vloeiende lijnen van het kunstwerk. William Roobrouck ontwerpt en smeedt unieke abstracte objecten die jouw buitenruimte transformeren tot een persoonlijke galerij.'],
    text: [
      ['h2', 'Waarom kiezen voor een abstract tuinbeeld?'],
      ['p', 'Een kunstwerk krijgt de stempel ‘abstract’ wanneer het geen letterlijke weergave is van de werkelijkheid. In plaats van een herkenbaar figuur of dier, draait het om de pure compositie van vormen, lijnen en verhoudingen. In de werken van William zie je dit terug in het gebruik van geometrische elementen of zachte, vloeiende curven.'],
      ['p', 'Abstracte kunst komt uitzonderlijk goed tot zijn recht in een groot formaat in een buitenruimte. Een van de voornaamste redenen hiervoor is het contrast tussen de organische groei van planten en bomen en de strakke, vloeiende lijnen van het werk.'],
      ['h2', 'Handgemaakt uit unieke materialen'],
      ['p', 'De abstracte beelden voor tuinen van William worden telkens gemaakt uit materialen die de vormen ondersteunen én terwijl inspelen op de omgeving. Zowel cortenstaal als brons reageren op een natuurlijke manier op hun omgeving.'],
      ['h3', 'Cortenstaal'],
      ['p', 'Cortenstaal is een metaallegering die bekendstaat om zijn warme, roestbruine kleur. De typische roestlaag ontstaat na verloop van tijd en vormt een dichte beschermlaag. Hierdoor roest het materiaal niet door en wordt het beeld volledig weerbestendig en onderhoudsvrij. De aardse tinten blenden prachtig met natuurlijke groentinten, wat cortenstaal een ideaal materiaal maakt voor tuinbeelden.'],
      ['h3', 'Brons'],
      ['p', 'Brons is een klassiek en oersterk materiaal dat generaties lang meegaat. In de buitenlucht ontwikkelt brons na verloop van tijd een karakteristieke patina die het beeld nog meer karakter geeft. Het zorgt voor een tijdloze, luxueuze uitstraling die zowel in een moderne als klassieke tuin perfect tot zijn recht komt.'],
      ['h2', 'Een uniek abstract beeld voor jouw tuin'],
      ['p', 'Of je nu een compacte stadstuin hebt of een uitgestrekte landschapstuin, een abstract beeld moet perfect in de ruimte passen. Je kunt ervoor kiezen om een bestaand ontwerp van Williams te plaatsen, maar je kan ook een abstract beeld voor je tuin volledig op maat laten maken. William denkt met je mee over de juiste verhoudingen en de beste plaatsing zodat je kunstwerk naadloos aansluit bij zijn omgeving.'],
    ],
  },
  'grote-tuinbeelden': {
    title: 'Grote tuinbeelden| Williams Design', img: im(by['through-your-eyes'].cover.src), alt: 'Through your eyes, een groot hoofd in cortenstaal in een tuin',
    desc: 'Op zoek naar een monumentaal beeldhouwwerk voor je tuin? Ontdek de imposante grote tuinbeelden van kunstenaar William Roobrouck.',
    intro: ['Grote tuinbeelden: een indrukwekkend statement', 'Een uitgestrekte tuin, een strak landschap of een ruim bedrijfspand vragen om kunst met volume. Waar een klein kunstwerk al snel in het niets verdwijnt, trekt een groot tuinbeeld juist de aandacht. William Roobrouck is gespecialiseerd in het ontwerpen en creëren van grote tuinbeelden die niet alleen opvallen, maar ook perfect in harmonie zijn met hun omgeving.'],
    text: [
      ['h2', 'Vakmanschap op grote schaal'],
      ['p', 'Het creëren van grote tuinbeelden is een vak apart. Het is niet simpelweg het uitvergroten van een klein schaalmodel; het vereist diepgaande technische kennis. Hoe groter het werk, hoe belangrijker de constructie, het zwaartepunt en de windbelasting worden.'],
      ['p', 'William combineert zijn artistieke visie met puur technisch vakmanschap. Hij last, walst en plooit zware platen van cortenstaal en brons eigenhandig in zijn atelier. Elk object is oersterk, veilig geconstrueerd en gebouwd om generaties lang mee te gaan.'],
      ['h2', 'Van ontwerp tot plaatsing in de tuin'],
      ['ul', ['<b>Locatiebezoek:</b> Samen kijken we naar de beste plek, de ideale verhoudingen en de ondergrond', '<b>Fundering:</b> Indien nodig zorgt William voor advies of uitvoering van de juiste fundering (zoals een betonpoer), zodat het beeld altijd waterpas en stormvast staat.', '<b>Transport &amp; installatie:</b> Met de juiste machines en uiterste precisie wordt het kunstwerk veilig op zijn plek gehesen en verankerd.']],
      ['h2', 'De impact van grootte'],
      ['p', 'Een groot beeld fungeert als een visueel ankerpunt. Het trekt je blik direct diep de tuin in en geeft de buitenruimte een heldere, ruimtelijke indeling. Maar de ware magie ontstaat pas wanneer je dichterbij komt. De schaal van het werk verandert je perspectief; je wordt haast overrompeld door het volume en volledig opgezogen in het verhaal dat het beeld vertelt.'],
      ['h2', 'Een groot tuinbeeld op maat'],
      ['p', 'Heb je een specifieke plek in gedachten, maar vind je in de huidige collectie niet exact de juiste afmetingen? William maakt grote tuinbeelden volledig op maat. Samen bespreken we de gewenste hoogte, breedte, het materiaal en de vorm. Zo ontstaat er een krachtig, op maat gemaakt kunstwerk dat naadloos aansluit bij jouw specifieke omgeving.'],
    ],
  },
};
const block = ([t, v]) => t === 'ul' ? `<ul>${v.map(x => `<li>${x}</li>`).join('')}</ul>`
  : t === 'steps' ? `<ol class="pg-steps">${v.map(([h, x]) => `<li><h3>${h}</h3><p>${x}</p></li>`).join('')}</ol>`
  : t === 'links' ? `<p class="pg-links">${v.map(([x, u]) => `<a class="link" href="${u}">${x} ${ICON.arrow}</a>`).join('')}</p>`
  : `<${t}>${v}</${t}>`;
function categorie(key) {
  const c = CATS[key], p = CAT_PAGE[key], list = works.filter(w => w.categories.includes(key));
  const [ih, ...ips] = p.intro;
  return shell({
    title: p.title, desc: p.desc, active: 'werk',
    body: `<div class="pg pg-cat">
  <section class="pg-cat-top">
    <div class="pg-cat-t">${crumbs([['Werk', '/werk/'], [c.t]])}<h1>${esc(c.t)}</h1><h2 class="pg-cat-h">${ih}</h2>${ips.map((t, k) => `<p${k ? '' : ' class="lead"'}>${t}</p>`).join('')}</div>
    <figure class="pg-cat-img">${pic(p.img, p.alt, '(max-width: 900px) 90vw, 34vw', '', true)}</figure>
  </section>
  ${spread(list)}
  <section class="pg-seo">${p.text.map(block).join('')}</section>
  <div class="pg-end">${ctaBtn(contactUrl('maat'))}</div>
</div>`,
  });
}

/* ---------- Opdrachten ---------- */
function opdrachten() {
  const cases = [
    ['Een stad', 'Knokke-Heist kocht Proud voor de rotonde aan de Heistlaan: negen meter hoog en drie en een halve ton cortenstaal.', workUrl(by.proud), by.proud.cover, 'Proud in de mist', 'c-1'],
    ['Een festival', 'Tomorrowland bestelde in 2012 twaalf vuurpilaren voor het decor. Ze staan er elk jaar opnieuw.', workUrl(by['fantasy-flame-pillars']), by['fantasy-flame-pillars'].cover, 'Fantasy Flame Pillars op Tomorrowland', 'c-2'],
    ['Een bedrijf', 'Een monumentaal werk voor de site van Fujirebio in het Technologiepark in Zwijnaarde, 2024.', null, pg('will5'), 'Het monumentale werk aan het gebouw van Fujirebio', 'c-3'],
  ];
  const steps = [
    ['Kennismaking', 'William komt naar de plek en kijkt naar de ruimte, het licht en de ondergrond.'],
    ['Ontwerp', 'Je krijgt een schets en een voorstel: vorm, maat en materiaal.'],
    ['Plaatsing', 'Hij maakt het beeld in zijn atelier, zorgt voor de fundering en plaatst het waterpas en stormvast.'],
  ];
  const hero = by['ring-of-hope'].cover;
  return shell({
    title: 'Opdrachten - Williams Design', active: 'opdrachten',
    desc: 'Een beeld op maat voor een tuin, een stad, een bedrijf of een evenement. William Roobrouck ontwerpt, maakt en plaatst het zelf.',
    body: `<div class="pg pg-op">
  ${crumbs([['Opdrachten']])}
  <section class="pg-op-top">
    <figure class="pg-op-img">${pic(hero, 'Ring of Hope in een weide', '100vw', '', true)}</figure>
    <h1>Opdrachten</h1>
    <p class="lead">Een beeld dat precies past bij de plek.</p>
  </section>
  <section class="pg-cases" aria-label="Voorbeelden">${cases.map(([t, s, href, i, alt, cls]) => `<${href ? `a href="${href}"` : 'div'} class="pg-case ${cls}"><span class="pg-case-i">${pic(i, alt, '(max-width: 900px) 90vw, 50vw')}</span><h2>${t}</h2><p>${s}</p></${href ? 'a' : 'div'}>`).join('')}</section>
  <section class="pg-how" aria-labelledby="how-t">
    <h2 id="how-t">Zo werkt het</h2>
    <ol>${steps.map(([t, s]) => `<li><h3>${t}</h3><p>${s}</p></li>`).join('')}</ol>
  </section>
  <div class="pg-end"><p>Elk uniek werk is genummerd en komt met een echtheidscertificaat.</p>${ctaBtn(contactUrl('maat'))}</div>
</div>`,
  });
}

/* ---------- Over William ---------- */
function over() {
  const moments = [
    ['m-1', im('werken/sphere/making-of-03'), 'William slijpt een bol in staal, de vonken vliegen', 'De Panne', 'In het atelier van zijn grootvader leerde hij als kind boren, lassen en zagen.'],
    ['m-2', im('werken/layered-sphere/making-of-03'), 'Het atelier in Laarne met een bol in aanbouw', 'Laarne', 'Sinds 2008 woont en werkt hij hier, in zijn eigen atelier.'],
    ['m-3', im('werken/proud/making-of-04'), 'William voor Proud, negen meter hoog', 'Nu', 'Beelden tot negen meter hoog, zoals Proud in Knokke-Heist.'],
  ];
  return shell({
    title: 'Over William - Williams Design', active: 'over',
    desc: 'William Roobrouck (1977) maakt beelden in staal, cortenstaal en brons. Van de eerste schets tot het laatste laspunt doet hij alles zelf, in Laarne.',
    body: `<div class="pg pg-ov">
  ${crumbs([['Over William']])}
  <section class="pg-ov-top">
    <video class="pg-ov-vid" src="/assets/video/william.mp4" poster="/assets/video/william-poster.jpg" muted loop playsinline controls preload="none" data-autoplay aria-label="Portretvideo van William in zijn atelier"></video>
    <h1>William Roobrouck</h1>
  </section>
  <p class="pg-quote">Van de eerste schets tot het laatste laspunt doet hij alles zelf.</p>
  <section class="pg-moments" aria-label="Momenten">${moments.map(([cls, i, alt, t, s]) => `<figure class="${cls}">${pic(i, alt, '(max-width: 900px) 90vw, 40vw')}<figcaption><b>${t}</b>${s}</figcaption></figure>`).join('')}</section>
  <div class="pg-ov-txt">
    <h2>In het verleden</h2>
    <p>William Roobrouck is geboren in Tienen in 1977, en pendelde als kind vaak tussen Gent en De Panne. Hij vond zijn wederhelft voorbij de taalgrens en streek rond 2008 neer in Laarne.</p>
    <p>William is al van kleins af aan bezig met kunst en vormgeving. De moeder van William heeft kunstgeschiedenis gestudeerd en schilderde aquarellen. Zijn grootmoeder maakte olieverfschilderijen en zijn grootvader was artistiek met metaal bezig. In het atelier bij zijn grootvader aan zee leerde hij als kind al boren, lassen en zagen. ‘Knutselen met machines’, dat was nu eenmaal wat opa deed. Toeval of niet, maar opa’s atelier was in de Kunstenaarslaan 6 in De Panne.</p>
    <p>Ontelbare uren sleten ze samen in het atelier, maar William liep ook warm voor tekenen en keramiek en zeilen en motorace en metaalbewerking en techniek en, en, en,.. Het was een jongen met een tomeloze energie en een onblusbare nieuwsgierigheid. Twee eigenschappen die in de loop van de jaren niet verloren gingen, gelukkig maar!</p>
    <h2>In het heden</h2>
    <p>Onder de noemer ‘Williams’ maakt William Roobrouck objecten, sculpturen, kunstwerken en stukken design waaruit zijn liefde spreekt voor vormen, ruwe materialen en handwerk. Hij vindt zijn inspiratie in de mens en de natuur, en vertaalt dit vaak in gezichten. Van de allereerste schets tot het allerlaatste laspunt: hij doet alles zelf. En dat doet hij met kennis van zaken. De materialen worden zorgvuldig geselecteerd en bewerkt volgens de regels van de kunst. Combineer twee gouden handen en een levendige fantasie met tonnen technische bagage en de leerjaren bij pepe aan zee en je krijgt objecten met een ziel. Ze combineren staal en vuur of ze toveren met licht, maar telkens verbazen ze de mens weer opnieuw.</p>
    <a class="link" href="/werk/">Ontdek mijn portfolio ${ICON.arrow}</a>
  </div>
</div>`,
  });
}

/* ---------- Agenda ---------- */
// Komende evenementen: leeg tot William nieuwe data bezorgt. Vorm: [titel, datum, plaats, route-url, beeld]
const UPCOMING = [];
// Woordelijk van de oude site (agenda; 2024 komt van de oude homepage). Lijnen per jaar, oud: één regel per event.
const YEARS = [
  ['2024', ['Wintertentoonstelling Winterbar', 'Tentoonstelling in Laarne van 14/12 tem 22/12', 'Expositie / kunstenroute Kwa-art @ Kwaremont', 'New monumental Artwork @ Fujirebio - Belgium - Ghent / Zwijnaarde technologiepark'], pg('will4'), 'Werk van William op de kunstenroute Kwa-art'],
  ['2022', ['Biënnale Artbox Expo, Venetië, Italië, 2022 (08/03 - 30/07)', 'Tuindagen, Kasteel Beervelde, Park Van Beervelde, 2022 (6-8 mei)', 'Tentuinstelling, Cultuurcentrum Scharpoord, Knokke-Heist, 2022 (26-29 mei &amp; 4-6 juni)', 'Expo ‘De zomer van Wechel’, Kasteel Wechelderzande, Lille (Antwerpen), 2022 (weekends van 13/08 - 28/08, 13:00 - 18:00)', 'Tuindagen, Kasteel Beervelde, Park Van Beervelde, 2022 (7-9 oktober)']],
  ['2021', ['Artbox Expo, Zurich, Zwitserland, 2021', 'Kunst in het dorp, ontmoetingscentrum Ter Loo, Bellingen, 2021', 'Zomer Expositie, De Maalderij, Zaffelare, 2021', 'Lak@rt Kunstroute, Laarne, 2021']],
  ['2020', ['Zomer Expositie, De Maalderij, Zaffelare, 2020', 'Art Knokke Heist, Knokke, 2020']],
  ['2019', ['Through Your Eyes, RHS Hampton Court Palace, Londen, 2019', 'Art Center Horus, Latem, 2019', 'Buiten Beeld, cultuurcentrum Scharpoord, Knokke-Heist, 2019', 'Beeldentuin Ravesteyn, Heenvliet (Rotterdam), 2019', 'Beeldenroute Lo-Reninge, Lo-Reninge, 2019', 'Expo Janot, Beersel, 2019', 'Lak@rt, Garmijnzaal, Brugge, 2019', 'Kunstenroute Lak@rt, Laarne, 2019'], im(by['through-your-eyes'].gallery[0].src), 'Through your eyes op het festival in Hampton Court'],
  ['2018', ['Mystique Sphere, RHS Hampton Court Palace Londen, 2018'], by['mystique-sphere'].cover, 'Mystique Sphere in een weide'],
];
function agenda() {
  const up = UPCOMING.length
    ? UPCOMING.map(([t, d, p, route, i]) => `<section class="pg-up">${i ? `<figure>${pic(i, t, '(max-width: 900px) 90vw, 46vw')}</figure>` : ''}<div><p class="pg-up-l">Binnenkort</p><h2>${t}</h2><p>${d}<br>${p}</p>${route ? `<a class="link" href="${route}" target="_blank" rel="noopener">Route ${ICON.arrow}</a>` : ''}</div></section>`).join('')
    : `<section class="pg-up is-empty"><figure>${pic(pg('will2'), 'Een bol in cortenstaal voor een huis, bij de tentoonstelling in Laarne', '(max-width: 900px) 90vw, 40vw')}</figure><div><p class="pg-up-l">Binnenkort</p><h2>Nieuwe data volgen</h2><p>Wil je ze als eerste weten? Schrijf je onderaan in op de nieuwsbrief.</p><a class="link" href="#nieuwsbrief">Naar de nieuwsbrief ${ICON.arrow}</a></div></section>`;
  return shell({
    title: 'Evenementen - Williams Design', active: 'agenda',
    desc: 'Exposities en evenementen van William Roobrouck: van Venetië en Zürich tot Hampton Court in Londen en Knokke-Heist.',
    body: `<div class="pg pg-ag">
  ${crumbs([['Agenda']])}
  <h1>Agenda</h1>
  ${up}
  ${YEARS.map(([y, t, i, alt], k) => `<section class="pg-year${i ? '' : ' no-img'}" id="jaar-${y}" role="tabpanel" aria-labelledby="tab-${y}"${k ? ' hidden' : ''}><p class="pg-yn" aria-hidden="true">${y}</p><ul class="pg-ev">${t.map(x => `<li>${x}</li>`).join('')}</ul>${i ? `<figure>${pic(i, alt, '(max-width: 900px) 70vw, 26vw')}</figure>` : ''}</section>`).join('')}
  <div class="pg-years"><span>Jaar</span><div role="tablist" aria-label="Kies een jaar">${YEARS.map(([y], k) => `<button type="button" role="tab" id="tab-${y}" aria-controls="jaar-${y}" aria-selected="${!k}">${y}</button>`).join('')}</div></div>
</div>`,
  });
}

/* ---------- Privacy- en cookieverklaring: woordelijk van de oude site (scripts/legal.py) ---------- */
function legal(slug, t) {
  return shell({
    title: `${t} - Williams Design`, desc: `${t} van Williams Design, William Roobrouck, Veldstraat 9, 9270 Laarne.`,
    body: `<div class="pg pg-legal">
  ${crumbs([[t]])}
  <h1>${t}</h1>
  <div class="pg-legal-txt">${fs.readFileSync(root + `data/legal/${slug}.html`, 'utf8')}</div>
</div>`,
  });
}

/* ---------- Contact ---------- */
function contact() {
  const subj = [['werk', 'Een werk uit de collectie'], ['maat', 'Een beeld op maat'], ['event', 'Een evenement']];
  const fld = (id, label, type, extra = '', err = '') => `<label class="fld" for="${id}"><span>${label}</span><input id="${id}" name="${id}" type="${type}" ${extra}>${err ? `<em class="err" hidden>${err}</em>` : ''}</label>`;
  return shell({
    title: 'Contact - Williams Design', active: 'contact',
    desc: 'Neem contact op met William Roobrouck voor een werk uit de collectie, een beeld op maat of een evenement. Atelier in Laarne.',
    body: `<div class="pg pg-ct">
  <section class="pg-ct-grid">
    <div class="pg-ct-info">
      ${crumbs([['Contact']])}
      <h1>Contact</h1>
      <p class="lead">Vertel waar je naar op zoek bent. William antwoordt zelf.</p>
      <a class="ft-big" href="mailto:roobrouck.william@gmail.com">roobrouck.william@gmail.com</a>
      <a class="ft-big" href="tel:+32497535158">0497 53 51 58</a>
      <p class="pg-ct-adr">Atelier Williams<br>Veldstraat 9, 9270 Laarne<br><span class="mute">BE 0771 792 178</span></p>
      <a class="link" href="https://www.google.com/maps/search/?api=1&amp;query=Veldstraat+9+9270+Laarne" target="_blank" rel="noopener">Route ${ICON.arrow}</a>
    </div>
    <form class="cf" novalidate>
      <fieldset class="cf-subj"><legend>Waarover gaat het?</legend>${subj.map(([v, t], k) => `<label><input type="radio" name="o" value="${v}"${k ? '' : ' checked'}> ${t}</label>`).join('')}</fieldset>
      ${fld('naam', 'Naam', 'text', 'autocomplete="name"')}
      ${fld('email', 'E-mail *', 'email', 'required autocomplete="email"', 'Vul een geldig e-mailadres in.')}
      ${fld('tel', 'Telefoon *', 'tel', 'required autocomplete="tel"', 'Vul je telefoonnummer in.')}
      <label class="fld" for="bericht"><span>Bericht *</span><textarea id="bericht" name="bericht" required></textarea><em class="err" hidden>Schrijf een kort bericht.</em></label>
      <label class="chk"><input type="checkbox" required> <span>Ik ga akkoord met de <a href="/privacy-policy/">privacyverklaring</a> *</span></label>
      <button class="btn" type="submit">Verstuur ${ICON.arrow}</button>
      <p class="cf-ok" hidden>Bedankt. William neemt zo snel mogelijk contact met je op.</p>
    </form>
  </section>
  <figure class="pg-ct-img">${pic(im('werken/koesteren/making-of-03'), 'Het atelier in Laarne met een groot werk in aanbouw', '100vw')}</figure>
</div>`,
  });
}

/* ---------- Schrijven ---------- */
const KNOWN = /^\/(werk|portfolio\/[^/"]+|opdrachten|over-william|agenda|contact|privacy-policy|cookie-policy|cortenstaal-tuinkunst|abstracte-beelden-tuin|grote-tuinbeelden)\/$/;
function write(rel, html) {
  if (/[\u2014\u2013]/.test(html)) console.warn('Let op: em/en-dash in', rel || 'home');
  const f = path.join(OUT, rel, 'index.html');
  fs.mkdirSync(path.dirname(f), { recursive: true });
  // Links naar pagina's die (nog) niet bestaan gaan naar home
  html = html.replace(/href="(\/(?!assets\/)[^"#]*)"/g, (m, u) => (u === '/' || KNOWN.test(u)) ? m : 'href="/"');
  html = html.replace(/(href|src|srcset|poster|data-full|data-img)="\//g, `$1="${BASE}`).split(', /assets/').join(`, ${BASE}assets/`);
  fs.writeFileSync(f, html);
}
fs.rmSync(OUT, { recursive: true, force: true });
write('', home());
write('werk', werk());
works.forEach((w, i) => write(`portfolio/${w.slug}`, werkpagina(w, i)));
Object.keys(CATS).forEach(k => write(k, categorie(k)));
write('opdrachten', opdrachten());
write('over-william', over());
write('agenda', agenda());
write('contact', contact());
write('privacy-policy', legal('privacy-policy', 'Privacy Policy'));
write('cookie-policy', legal('cookie-policy', 'Cookie Policy'));
for (const d of ['assets/css', 'assets/js', 'assets/img', 'assets/video', 'assets/brand']) {
  fs.mkdirSync(path.dirname(OUT + d), { recursive: true });
  fs.symlinkSync(root + d, OUT + d);
}
console.log('Gebouwd:', fs.readdirSync(OUT).join(', '));
