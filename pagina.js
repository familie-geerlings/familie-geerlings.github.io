// Openbare pagina in de vorm van de familie-app.
// De functies op de regels "@app" haalt bouw.py letterlijk uit de app (src/app/app.js.txt), zodat vorm en gedrag gelijk blijven.
// Al het andere staat hier: gegevens uit data.js, geen inlog, geen invoer, en van levenden alleen de naam.

// Eindigt op .txt, zodat Wrangler dit als tekst meestuurt en niet als code van de server.
const zoek = (kiezer) => document.querySelector(kiezer);
const MERK = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (tekst) => String(tekst ?? "").replace(/[&<>"']/g, (teken) => MERK[teken]);
const plat = (tekst) => String(tekst ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const hoofd = (tekst) => tekst.charAt(0).toUpperCase() + tekst.slice(1);
const LAND = [
  [1756, "De Zevenjarige Oorlog begint."],
  [1795, "De Franse tijd begint in Nederland."],
  [1811, "In Nederland wordt de burgerlijke stand ingevoerd."],
  [1813, "De Franse tijd in Nederland is voorbij."],
  [1817, "De Militiewet: jongens loten voor de dienstplicht."],
  [1845, "De aardappelziekte breekt uit. Er volgen hongerjaren."],
  [1852, "De Haarlemmermeer is drooggemalen."],
  [1866, "Cholera-epidemie in Nederland."],
  [1898, "De persoonlijke dienstplicht komt. Een vervanger inhuren kan niet meer."],
  [1914, "De Eerste Wereldoorlog begint. Nederland blijft neutraal, het leger wordt opgeroepen."],
  [1916, "Watersnood rond de Zuiderzee."],
  [1932, "De Afsluitdijk sluit de Zuiderzee af."],
  [1940, "De Tweede Wereldoorlog komt naar Nederland."],
  [1942, "De Noordoostpolder valt droog."],
  [1944, "De Hongerwinter begint in het westen."],
  [1945, "Nederland is bevrijd."],
  [1953, "Watersnoodramp in Zeeland, Zuid-Holland en Noord-Brabant."],
];
const KLEUREN = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `var(--k${n})`); // licht en donker staan in stijl.css
const GRIJS = "var(--k0)";
const VERWANT = ["", "", "groot", "overgroot", "betovergroot", "oud", "oudgroot", "oudovergroot", "oudbetovergroot", "stam", "stamgroot", "stamovergroot", "stambetovergroot"];
const ONBEKEND = 40; // zo ver loopt een balk door als het andere jaartal onbekend is
const stand = { laatst: {}, jaar: {}, zoom: 1, plaats: null, zoek: "", heel: {}, uitgeklapt: {} };
const link = (kant, pad, tekst, klas = "lnk") => `<a class="${klas}" href="#/${kant.id}/${pad}">${tekst}</a>`;
const voornaam = (p) => esc(p.naam.split(" ")[0]);
const naam1 = (p) => (p.roepnaam ? esc(p.roepnaam) : voornaam(p)); // zo noemen we iemand in een zin
const jaren = (p) => {
  if (p.levend) return "";
  if (!p.geboortejaar && !p.sterfjaar) return "jaren onbekend";
  return `${p.geboortejaar ?? "?"}–${p.sterfjaar ?? "?"}`;
};
const metRoepnaam = (p) => [p.roepnaam, jaren(p)].filter(Boolean).join(", ");
const opJaar = (a, b) => (a.geboortejaar ?? a.sterfjaar ?? 9999) - (b.geboortejaar ?? b.sterfjaar ?? 9999);
const regel = (kant, p, extra = metRoepnaam(p)) => `<a class="li" href="#/${kant.id}/kaart/${esc(p.id)}"><span><b>${esc(p.naam)}</b>${extra ? `<small>${esc(extra)}</small>` : ""}</span></a>`;
const partners = (p) => [...new Set(p.kinderen.map((k) => (k.va === p ? k.mo : k.va)).filter(Boolean))];
function verwant(kant, p) {
  if (p.stap === null) return "";
  const kindVan = (q) => {
    const ouders = [q.va, q.mo].filter(Boolean).map((o) => o.naam);
    return ouders.length ? `${{ m: "Zoon", v: "Dochter" }[q.geslacht] ?? "Kind"} van ${opsomming(ouders)}` : "";
  };
  const stap = p.stap - kant.spil.stap;
  if (stap <= 0) return kindVan(p);
  const soort = { m: "vader", v: "moeder" }[p.geslacht];
  const woord = soort && VERWANT[stap] !== undefined ? VERWANT[stap] + soort : "voorouder";
  return `${hoofd(woord)} van ${kant.spil.naam}`;
}
/** Haalt "waarschijnlijk gedoopt 3 mei 1791 (volgens een index)" uit elkaar. */
function datum(tekst) {
  if (!tekst) return null;
  const index = tekst.endsWith(" (volgens een index)");
  const [, twijfel = "", wat = "", rest, erbij, op] = tekst.replace(" (volgens een index)", "")
    .match(/^(mogelijk |waarschijnlijk )?(gedoopt |begraven )?(.+?)(?:, (gedoopt|begraven|aangifte) (.+))?$/);
  const jaren = rest.match(/^rond (\d{4})–(\d{4})$/);
  const wanneer = jaren ? `tussen ${jaren[1]} en ${jaren[2]}` : /^\d{1,2} /.test(rest) ? `op ${rest}` : /^(rond|vóór|na) /.test(rest) ? rest : `in ${rest}`;
  return { index, twijfel, wat: wat.trim(), wanneer, erbij: erbij && { wat: erbij, op }, dag: /^\d{1,2} \S+ \d{4}$/.test(rest) ? rest : null };
}
const MAANDEN = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
const getal = (dag) => { const [d, m, j] = dag.split(" "); return Number(j) * 10000 + MAANDEN.indexOf(m) * 100 + Number(d); };
const opsomming = (delen) => (delen.length > 1 ? `${delen.slice(0, -1).join(", ")} en ${delen.at(-1)}` : delen.join(""));
const waar = (plaats) => {
  if (!plaats) return "";
  const naam = plaats.replace(/ \((aanname|lezing waarschijnlijk)\)$/, "");
  return `${naam === plaats ? "" : " waarschijnlijk"} in ${esc(naam)}`;
};
/** Vertelt iemands leven in een paar zinnen, met alleen wat er in de gegevens staat. */
function levensverhaal(kant, p) {
  const man = p.geslacht !== "v";
  const [hij, zijn, ouder] = man ? ["hij", "zijn", "vader"] : ["zij", "haar", "moeder"];
  const Hij = hoofd(hij);
  const wie = (q) => link(kant, `kaart/${esc(q.id)}`, naam1(q));
  const geb = datum(p.geboren);
  const ovl = datum(p.overleden);
  const zinnen = [];
  const voluit = voornaam(p) + (p.roepnaam ? ` (${esc(p.roepnaam)})` : "");
  const ouders = [p.va, p.mo].filter(Boolean);
  if (geb || p.geboorteplaats) {
    const doop = geb?.erbij ? ` en op ${esc(geb.erbij.op)} gedoopt` : "";
    zinnen.push(`${voluit} werd ${geb ? geb.twijfel + esc(geb.wanneer) : ""}${waar(p.geboorteplaats)} ${geb?.wat || "geboren"}${doop}.`);
  } else if (ovl || p.overlijdensplaats) zinnen.push(`Wanneer ${voluit} werd geboren, weten we niet.`);
  else zinnen.push(`Van ${voluit} weten we niet wanneer ${hij} leefde.`);
  // eerst alles over deze persoon zelf, dan pas anderen: zo is altijd duidelijk wie "hij" of "zij" is
  if (p.beroep) {
    const gewoon = /^[a-zë ]+(, [a-zë ]+)*$/.test(p.beroep) && !/later|mogelijk/.test(p.beroep);
    zinnen.push(gewoon ? `${Hij} was ${esc(opsomming(p.beroep.split(", ")))}.` : `Als beroep staat genoteerd: ${esc(p.beroep)}.`);
  }
  if (ovl || p.overlijdensplaats) {
    const begraven = ovl?.wat === "begraven";
    let leeftijd = "";
    // Is niet zeker wanneer iemand werd geboren of overleed, dan noemen we geen leeftijd.
    const vaag = geb?.twijfel || /–/.test(p.geboren) || /^(vóór|na) /.test(p.overleden);
    if (geb?.dag && ovl?.dag && !vaag) leeftijd = (geb.wat || begraven ? "ongeveer " : "") + Math.floor((getal(ovl.dag) - getal(geb.dag)) / 10000);
    else if (p.geboortejaar && p.sterfjaar && !vaag) leeftijd = `ongeveer ${p.sterfjaar - p.geboortejaar}`;
    zinnen.push(`${Hij} ${begraven ? "werd" : "overleed"} ${ovl ? ovl.twijfel + esc(ovl.wanneer) : ""}${waar(p.overlijdensplaats)}${begraven ? " begraven" : ""}${leeftijd ? `, ${leeftijd} jaar oud` : ""}.`);
    if (ovl?.erbij) zinnen.push(ovl.erbij.wat === "begraven" ? `De begrafenis was op ${esc(ovl.erbij.op)}.` : `De aangifte was op ${esc(ovl.erbij.op)}.`);
  } else if (geb || p.geboorteplaats) zinnen.push(`Wanneer ${hij} overleed, weten we niet.`);
  if (ouders.length === 2 && p.zk.f === p.zk.m) zinnen.push(`${hoofd(zijn)} ouders waren ${MISSCHIEN[p.zk.f] ?? ""}${opsomming(ouders.map(wie))}.`);
  else if (ouders.length) zinnen.push(`${hoofd(ouders.map((o, i) => `${zijn} ${o === p.va ? "vader" : "moeder"} ${i ? "" : "was "}${MISSCHIEN[o === p.va ? p.zk.f : p.zk.m] ?? ""}${wie(o)}`).join(" en "))}.`);
  const perPartner = new Map();
  for (const k of [...p.kinderen].sort(opJaar)) { const q = k.va === p ? k.mo : k.va; perPartner.set(q, [...(perPartner.get(q) ?? []), k]); }
  for (const [q, kinderen] of perPartner) zinnen.push(`${q ? `${naam1(p)} en ${wie(q)} waren` : `${naam1(p)} was`} ${MISSCHIEN[zekerVan(p, kinderen)] ?? ""}de ${q ? "ouders" : ouder} van ${opsomming(kinderen.map(wie))}.`);
  const uitIndex = [geb?.index && (geb.wat === "gedoopt" ? "de doop" : "de geboorte"), ovl?.index && (ovl.wat === "begraven" ? "de begrafenis" : "het overlijden")].filter(Boolean);
  return `<p class="zin">${zinnen.join(" ").replace(/ {2,}/g, " ")}</p>${uitIndex.length ? `<p class="klein">De datum van ${opsomming(uitIndex)} komt uit een index. De akte zelf is niet gelezen.</p>` : ""}`;
}
const alinea = (tekst) => tekst.split(/\n+/).map((t) => `<p>${esc(t)}</p>`).join("");
/** Een lang verhaal: "## " is een kopje, "- " een punt in een lijst, al het andere een alinea. */
const lang = (tekst) => tekst.split(/\n+/).map((t) => (t.startsWith("## ") ? `<h2>${esc(t.slice(3))}</h2>` : t.startsWith("- ") ? `<li>${esc(t.slice(2))}</li>` : `<p>${esc(t)}</p>`))
  .join("").replace(/(?:<li>.*?<\/li>)+/g, "<ul>$&</ul>");
const kortom = (tekst, n) => (tekst.length > n ? `${tekst.slice(0, n).replace(/\s\S*$/, "")}…` : tekst);
const verhaalkaart = (kant, v, h = "h3") => `<a class="stuk" href="#/${kant.id}/verhaal/${esc(v.id)}"><div><${h}>${esc(v.titel)}</${h}><p>${esc(kortom(v.tekst.split("\n")[0], 190))}</p>${v.tijd ? `<small>${esc(hoofd(v.tijd))}</small>` : ""}</div></a>`;
const bronregel = (kant, b) => (b.scan ? `<a class="li metscan" href="#/${kant.id}/akte/${esc(b.scan)}"><img src="${beeld(kant, b.scan, "klein")}" alt="" loading="lazy"><span><b>${esc(b.tekst)}</b>${b.archief ? `<small>${esc(b.archief)}</small>` : ""}</span></a>` : `<div class="li"><span>${esc(b.tekst)}${b.archief ? `<small>${esc(b.archief)}</small>` : ""}</span>${b.link ? `<a class="lnk" href="${esc(b.link)}" target="_blank" rel="noopener noreferrer">Bekijk bij het archief</a>` : ""}</div>`);
const tabs = (kant, p, open) => `<nav class="tabs" aria-label="Weergave">${[["kaart", "Kaart"], ["lijnen", "Levenslijnen"], ["overzicht", "Overzicht"]]
  .map(([k, t]) => `<a href="#/${kant.id}/${k}/${esc(p.id)}"${k === open ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>`;
const gewoon = (inhoud, klas = "") => ({ html: `<div class="vel"><article class="open gewoon${klas && ` ${klas}`}">${inhoud}</article></div>` });
const smal = (inhoud) => gewoon(inhoud, "smal"); // voor tekst en formulieren
const vanaf = (p) => p.geboortejaar ?? p.sterfjaar - ONBEKEND;
const totEnMet = (p) => p.sterfjaar ?? p.geboortejaar + ONBEKEND;
const gedateerd = (p) => !p.levend && Boolean(p.geboortejaar ?? p.sterfjaar);
/** De naaste familie van p: ouders, grootouders, partner en twee generaties verder. */
function naasten(p) {
  const wie = new Set([p]);
  const omhoog = (q, n) => { for (const o of [q.va, q.mo]) if (o) { wie.add(o); if (n > 1) omhoog(o, n - 1); } };
  const omlaag = (q, n) => {
    for (const ander of partners(q)) wie.add(ander);
    if (n) for (const k of q.kinderen) { wie.add(k); omlaag(k, n - 1); }
  };
  omhoog(p, 2);
  omlaag(p, 2);
  return wie;
}
/** Elk leven bestaat uit de kleuren van de voorouders die in beeld zijn. */
function kleuren(p, wie) {
  const eigen = new Map();
  const stof = (q) => {
    const ouders = [q.va, q.mo];
    if (!ouders.some((o) => wie.has(o))) return [[q, 1]];
    return ouders.flatMap((o) => (wie.has(o) ? stof(o).map(([w, d]) => [w, d / 2]) : [[null, 0.5]]));
  };
  const eerst = stof(p).map(([q]) => q).filter(Boolean); // de voorouders van p krijgen de duidelijkste kleuren
  for (const q of new Set([...eerst, ...[...wie].sort(opJaar)])) {
    if (!wie.has(q.va) && !wie.has(q.mo)) eigen.set(q, KLEUREN[eigen.size % KLEUREN.length]);
  }
  const kleur = (q) => eigen.get(q) ?? GRIJS;
  const doek = (q) => {
    let a = 0;
    const banen = stof(q).map(([w, d]) => { const baan = `${kleur(w)} ${a * 100}% ${(a + d) * 100}%`; a += d; return baan; });
    return `linear-gradient(${banen.length > 1 ? banen.join(",") : `${banen[0]},${banen[0]}`})`;
  };
  return { stof, kleur, doek };
}
/** Een onbekend begin of einde vervaagt. */
function vaag(p) {
  if (p.geboortejaar && p.sterfjaar) return "";
  const m = `linear-gradient(${p.sterfjaar ? 270 : 90}deg,#000 15%,transparent)`;
  return `;-webkit-mask-image:${m};mask-image:${m}`;
}
function as(rijen) {
  const van = Math.floor((Math.min(...rijen.map(vanaf)) - 4) / 20) * 20;
  const tot = Math.ceil((Math.max(...rijen.map(totEnMet)) + 4) / 20) * 20;
  return { van, tot, x: (jaar) => ((jaar - van) / (tot - van)) * 100 };
}
function gebeurd(kant, mensen, van, tot) {
  const uit = LAND.filter(([j]) => j >= van && j <= tot).map(([jaar, tekst]) => ({ jaar, tekst }));
  for (const p of mensen) {
    if (p.levend) continue;
    const zin = (datum, woord, plaats) => {
      const doop = datum?.match(/^(?:mogelijk |waarschijnlijk )?(gedoopt|begraven) /)?.[1];
      const hoe = /^rond|–/.test(datum ?? "") ? "rond dit jaar " : /^(mogelijk|waarschijnlijk)/.test(datum ?? "") ? "waarschijnlijk " : "";
      return `${p.naam} is ${hoe}${doop ?? woord}${plaats ? ` in ${plaats}` : ""}.`;
    };
    if (p.geboortejaar) uit.push({ jaar: p.geboortejaar, p, tekst: zin(p.geboren, "geboren", p.geboorteplaats) });
    if (p.sterfjaar) uit.push({ jaar: p.sterfjaar, p, tekst: zin(p.overleden, "overleden", p.overlijdensplaats) });
  }
  return uit.sort((a, b) => a.jaar - b.jaar);
}
function meelezen(delen) {
  const schouw = zoek("#schouw");
  const scan = schouw.querySelector(".scan");
  const hier = schouw.querySelector(".hier");
  let zoom = 1;
  let deel = null;
  /** Zet het gekozen deel in het midden, of houdt anders het midden vast. */
  const zet = (nieuw, vloeiend) => {
    const midden = deel ? [(deel.vak[0] + deel.vak[2]) / 2, (deel.vak[1] + deel.vak[3]) / 2]
      : [(schouw.scrollLeft + schouw.clientWidth / 2) / scan.offsetWidth, (schouw.scrollTop + schouw.clientHeight / 2) / scan.offsetHeight];
    zoom = nieuw;
    scan.style.width = `${zoom * 100}%`;
    schouw.scrollTo({ left: midden[0] * scan.offsetWidth - schouw.clientWidth / 2, top: midden[1] * scan.offsetHeight - schouw.clientHeight / 2, behavior: vloeiend ? "smooth" : "instant" });
    zoek("#kleiner").disabled = zoom <= 1;
    zoek("#groter").disabled = zoom >= 5;
  };
  zoek("#groter").addEventListener("click", () => zet(zoom * 1.5));
  zoek("#kleiner").addEventListener("click", () => zet(Math.max(1, zoom / 1.5)));
  zoek(".delen").addEventListener("click", (e) => {
    const knop = e.target.closest("[data-deel]");
    if (!knop) return;
    for (const k of document.querySelectorAll("[data-deel]")) k.setAttribute("aria-pressed", String(k === knop));
    deel = delen[knop.dataset.deel];
    const [links, boven, rechts, onder] = deel.vak.map((v) => v * 100);
    hier.hidden = false;
    hier.style.cssText = `left:${links}%;top:${boven}%;width:${rechts - links}%;height:${onder - boven}%`;
    // Zo ver inzoomen dat het deel de breedte vult en leesbaar is.
    const passend = Math.min(3, Math.max(1, 0.94 / (deel.vak[2] - deel.vak[0])));
    zet(Math.max(zoom, passend), true);
  });
  zet(1);
}
/** Alle voorouders van q, elk één keer. */
function voorouders(q) {
  const wie = new Set();
  const omhoog = (o) => { if (o && !wie.has(o)) { wie.add(o); omhoog(o.va); omhoog(o.mo); } };
  omhoog(q.va);
  omhoog(q.mo);
  return wie;
}
const OPEN = 3; // zo veel generaties boven de eerste staan meteen open
/** Het overzicht met drie generaties: de ouders als paar boven hun kind. */
function tekenPaar(kant, p) {
  const vak = zoek("#boom");
  const doos = (q, rol, kind, klas = "") => {
    if (!q) return `<div class="doos leeg"><small>${rol} van ${naam1(kind)}</small><span>niet bekend</span></div>`;
    const terug = klas === "oud" ? voorouders(q).size : 0;
    return `<div class="doos ${klas}${twijfel(q)}">${rol ? `<small>${rol} van ${naam1(kind)}</small>` : ""}<a class="n" href="#/${kant.id}/kaart/${esc(q.id)}">${esc(q.naam)}</a><span class="j">${jaren(q)}</span>${terug ? link(kant, `overzicht/${esc(q.id)}`, `+ ${terug} verder terug`, "lnk verder") : ""}</div>`;
  };
  const paar = (kind, klas) => (kind.va || kind.mo ? `<div class="paar ${klas}">${doos(kind.va, "Vader", kind, klas)}${doos(kind.mo, "Moeder", kind, klas)}</div>` : "");
  const boven = [p.va, p.mo].map((q, i) => (q && paar(q, "oud")
    ? `<div class="kant" data-stijl="--tak:${KLEUREN[i]}">${paar(q, "oud")}</div>`
    : `<div class="kant geen">${q ? `De ouders van ${naam1(q)} zijn niet gevonden.` : ""}</div>`)).join("");
  const wie = [p, p.va, p.mo, p.va?.va, p.va?.mo, p.mo?.va, p.mo?.mo].filter(Boolean);
  const kinderen = [...p.kinderen].sort(opJaar);
  vak.innerHTML = `<div class="row"><button type="button" class="btn o" id="vorm">Toon de hele lijn terug</button></div>
<div class="drie">${p.va?.va || p.va?.mo || p.mo?.va || p.mo?.mo ? `<h2>Grootouders</h2><div class="rij">${boven}</div>` : ""}
${p.va || p.mo ? `<h2>Ouders</h2><div class="rij ouders">${paar(p, "")}</div>` : `<p class="geen">De ouders van ${naam1(p)} zijn niet gevonden.</p>`}
<h2>Deze persoon</h2><div class="rij zelf">${doos(p, "", null, "ik")}</div></div>
${kinderen.length ? `<p class="onder">${kinderen.length > 1 ? "Kinderen" : "Kind"}: ${kinderen.map((k) => link(kant, `overzicht/${esc(k.id)}`, esc(k.naam))).join(", ")}</p>` : ""}
${wie.some(twijfel) ? '<p class="klein">Een stippellijn betekent: waarschijnlijk of niet zeker.</p>' : ""}`;
  stijlen(vak);
}
/** Het overzicht in de vorm die is gekozen, met de knop naar de andere vorm. */
function tekenOverzicht(kant, p) {
  (stand.lijn ? tekenBoom : tekenPaar)(kant, p);
  zoek("#vorm").addEventListener("click", () => {
    stand.lijn = !stand.lijn;
    tekenOverzicht(kant, p);
    zoek("#vorm").focus({ preventScroll: true });
  });
}
/** De hele lijn terug: boven elke naam de tak van de vader, eronder die van de moeder. */
function tekenBoom(kant, p) {
  const vak = zoek("#boom");
  const { begin, wortel, spil } = kant;
  const past = begin === p || voorouders(begin).has(p);
  const top = past && !stand.heel[kant.id] ? begin : p === wortel ? wortel : spil;
  const open = (stand.uitgeklapt[kant.id] ??= new Map()); // alleen wat iemand zelf open of dicht deed
  const wieLoopt = new Set([p]); // de weg van de eerste naar deze persoon staat altijd open
  for (const q of [top, ...voorouders(top)]) if (voorouders(q).has(p)) wieLoopt.add(q);
  const kleur = new Map([top.va?.va, top.va?.mo, top.mo?.va, top.mo?.mo].map((q, i) => [q, KLEUREN[i]]));
  const tak = (q, diep, welke, kind) => {
    const ouders = [q.va, q.mo].filter(Boolean);
    const isOpen = open.get(q.id) ?? (diep < OPEN || (wieLoopt.has(q) && q !== p));
    const meer = ouders.length ? voorouders(q).size : 0;
    const tekst = isOpen ? "inklappen" : `+ ${meer} verder terug`;
    const knop = ouders.length && diep ? `<button type="button" class="lnk" data-tak="${esc(q.id)}" aria-expanded="${isOpen}" aria-label="${tekst}: ${esc(q.naam)}">${tekst}</button>` : "";
    const stijl = kleur.get(q) ? ` data-stijl="--tak:${kleur.get(q)}"` : "";
    return `<div class="tak ${welke}${twijfel(q)}${stijl && " eigen"}"${stijl}>${isOpen && q.va ? tak(q.va, diep + 1, "va", q) : ""}<div class="mens${isOpen && q.va ? " op" : ""}${isOpen && q.mo ? " neer" : ""}"><a href="#/${kant.id}/kaart/${esc(q.id)}"${q === p ? ' class="ik"' : ""}><span class="n">${esc(q.naam)}</span> <span class="j">${kind ? `${welke === "va" ? "vader" : "moeder"} van ${naam1(kind)}, ` : ""}${jaren(q)}</span></a>${knop}</div>${isOpen && q.mo ? tak(q.mo, diep + 1, "mo", q) : ""}</div>`;
  };
  const keuze = past && begin !== spil ? `<button type="button" id="heel">${top === begin ? `Begin bij ${esc(spil.naam)}` : `Begin bij ${esc(begin.naam)}`}</button>` : "";
  vak.innerHTML = `<p class="wie">Boven elke naam staat de vader, eronder de moeder.</p>
<div class="stap knoppen"><button type="button" id="vorm">Toon drie generaties</button>${keuze}<button type="button" id="alles">Alles uitklappen</button><button type="button" id="dicht">Alles inklappen</button></div>
<div class="boom">${tak(top, 0, "eerste")}</div><p class="klein">Een stippellijn betekent: waarschijnlijk of niet zeker.</p>`;
  stijlen(vak);
  const opnieuw = (kiezer) => { tekenOverzicht(kant, p); zoek(kiezer)?.focus({ preventScroll: true }); };
  zoek("#heel")?.addEventListener("click", () => { stand.heel[kant.id] = top === begin; opnieuw("#heel"); });
  zoek("#alles").addEventListener("click", () => { for (const q of kant.mensen) open.set(q.id, true); opnieuw("#alles"); });
  zoek("#dicht").addEventListener("click", () => { open.clear(); opnieuw("#dicht"); });
  vak.querySelector(".boom").addEventListener("click", (e) => {
    const knop = e.target.closest("[data-tak]");
    if (!knop) return;
    const hoogte = knop.getBoundingClientRect().top;
    const { tak: id } = knop.dataset;
    open.set(id, knop.getAttribute("aria-expanded") !== "true");
    opnieuw(`[data-tak="${CSS.escape(id)}"]`);
    // Houd de naam waarop je tikte op dezelfde plek, ook als er erboven iets bij komt.
    scrollBy({ top: zoek(`[data-tak="${CSS.escape(id)}"]`).getBoundingClientRect().top - hoogte, behavior: "instant" });
  });
}
/** De schuif onder Levenslijnen: hoe oud was iedereen in dit jaar? */
function schuif(kant, p, rijen, t) {
  const alles = gebeurd(kant, rijen, t.van, t.tot);
  const stappen = [...new Set(alles.map((g) => g.jaar))];
  const sleutel = `${kant.id}/${p.id}`;
  const begin = () => {
    if (!gedateerd(p)) return rijen.at(-1).geboortejaar ?? rijen.at(-1).sterfjaar;
    const kind = p.kinderen.map((k) => k.geboortejaar).filter((j) => j && j <= totEnMet(p))[0];
    return kind ?? p.geboortejaar ?? p.sterfjaar;
  };
  const zet = (jaar) => {
    stand.jaar = { [sleutel]: jaar };
    zoek("#jaar").textContent = jaar;
    zoek("#jr").value = jaar;
    zoek(".nu").style.left = `${t.x(jaar)}%`;
    const ster = zoek(".st");
    if (ster) { ster.style.left = `${t.x(jaar)}%`; ster.hidden = jaar < vanaf(p) || jaar > totEnMet(p); }
    const nu = alles.filter((g) => g.jaar === jaar);
    const levend = rijen.filter((q) => jaar >= vanaf(q) && jaar <= totEnMet(q) && q.geboortejaar && q.sterfjaar).length;
    zoek("#toen").textContent = nu.map((g) => g.tekst).join(" ") || (levend ? `In dit jaar ${levend === 1 ? "leeft er 1" : `leven er ${levend}`} van deze familieleden.` : "");
    for (const q of rijen) {
      const rij = zoek(`.r[data-wie="${CSS.escape(q.id)}"]`);
      rij.classList.toggle("weg", jaar < vanaf(q) || jaar > totEnMet(q));
      const rond = /^rond|–/.test(q.geboren ?? "") ? "ongeveer " : "";
      rij.querySelector(".lt").textContent = jaar === q.geboortejaar ? ", geboren" : jaar === q.sterfjaar ? ", overleden" : q.geboortejaar ? `, wordt ${rond}${jaar - q.geboortejaar}` : "";
    }
    zoek("#eerder").disabled = jaar <= stappen[0];
    zoek("#later").disabled = jaar >= stappen.at(-1);
  };
  const nu = () => Number(zoek("#jr").value);
  zoek("#jr").addEventListener("input", () => zet(nu()));
  zoek("#eerder").addEventListener("click", () => zet(stappen.findLast((j) => j < nu())));
  zoek("#later").addEventListener("click", () => zet(stappen.find((j) => j > nu())));
  zet(stand.jaar[sleutel] ?? begin());
}
/** Zet de keuzes van Instellingen op de pagina. */
function letters() {
  const { classList } = document.documentElement;
  classList.toggle("groot", localStorage.getItem("groot") === "ja");
  for (const kleur of ["licht", "donker"]) classList.toggle(kleur, localStorage.getItem("kleur") === kleur);
}
const HOOFD = { start: "start", kaart: "kaart", lijnen: "kaart", overzicht: "kaart", akte: "kaart", zoeken: "zoeken", verhalen: "verhalen", verhaal: "verhalen" };
/** De weg door de app: waar was je, hoe heette het en hoe ver had je gescrold? */
const spoor = [];
function terugknop(kant, scherm) {
  const vorige = spoor.at(-2);
  if (["start", "verhalen", "zoeken", "meer"].includes(scherm)) return; // die staan al in het menu
  if (!vorige && HOOFD[scherm]) return;
  const knop = document.createElement("a");
  knop.className = "terug lnk";
  knop.href = vorige?.adres ?? `#/${kant.id}/meer`;
  knop.textContent = `Terug naar ${kortom(vorige?.titel ?? "Meer", 34)}`;
  if (vorige) knop.addEventListener("click", (e) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); history.back(); } });
  const tabs = zoek("#blad .tabs");
  if (tabs) tabs.append(knop);
  else zoek("#blad .open").prepend(knop);
}
/** De beveiliging staat geen stijl in html toe, dus zetten we die hier. */
function stijlen(vak) { for (const el of vak.querySelectorAll("[data-stijl]")) el.style.cssText = el.dataset.stijl; }

const MAIL = "foto@onzestambomen.nl"; // zelfde adres als in de app, die de mail zelf uitleest
const MISSCHIEN = { w: "waarschijnlijk ", o: "mogelijk " };
const ZEKERHEID = { z: "zeker", w: "waarschijnlijk", o: "onzeker" };
const UITLEG = {
  z: "Gelezen in de akte of het kerkboek zelf.",
  w: "Uit een index, of goed onderbouwd maar niet zelf in een akte gelezen.",
  o: "Alleen uit een online stamboom of een onzekere lezing. Nog controleren.",
};
const ARCHIEF = {
  HIS: "HisGIS (kadaster 1832)", HKV: "Historische Kring Voorhout", SRT: "Stadsarchief Rotterdam",
  SOZ: "Stichting Oud Zoeterwoude", RHL: "RHC Rijnstreek en Lopikerwaard", MAT: "Matricula, Bistum Münster (licentie CC BY-NC-ND 2.0)", PAD: "Matricula, Erzbistum Paderborn",
  ELO: "Erfgoed Leiden en Omstreken", NHA: "Noord-Hollands Archief",
  NA: "Nationaal Archief", FS: "FamilySearch", NOV: "NoVaTo", LIT: "Uitgave", ULB: "zeitpunkt.nrw, ULB Münster (krant)", "": "Krant",
};

// ---- gegevens: van data.js naar de vorm die de app gebruikt

const MND = { jan: "januari", feb: "februari", mrt: "maart", apr: "april", mei: "mei", jun: "juni", jul: "juli", aug: "augustus", sep: "september", okt: "oktober", nov: "november", dec: "december" };
/** "ca. 1750, plaats (index)" wordt datum, plaats en jaar. Zelfde regels als maak.js van de app. */
function moment(t) {
  if (!t) return [null, null, null];
  const index = /index\)/.test(t);
  t = t.replace(/\s*\(index\)|; index(?=\))/, "");
  let extra = "";
  t = t.replace(/(?:;\s*|\s*\()((?:gedoopt|begraven|aangifte) [^();]+)\)?$/, (_, x) => { extra = `, ${x}`; return ""; });
  t = t.replace(/\s*\((gedoopt [^)]+)\)/, (_, x) => { extra = `, ${x}`; return ""; });
  let datum = "";
  let plaats = "";
  if (!/\d/.test(t)) plaats = t;
  else {
    const m = t.match(/^(.*?\d{4}(?:–\d{4})?)(?:,\s*|\s+)?(.*)$/);
    datum = m[1];
    plaats = m[2].replace(/^\((.*)\)$/, "$1");
  }
  datum = (datum + extra).replace(/\bca\. /, "rond ").replace(/\b(jan|feb|mrt|apr|mei|jun|jul|aug|sep|okt|nov|dec)\b/g, (x) => MND[x]);
  if (index && datum) datum += " (volgens een index)";
  return [datum || null, plaats || null, datum ? Number(datum.match(/\d{4}/)[0]) : null];
}

const scanNaam = (pad) => pad.split("/").pop();
const kant = (() => {
  const zij = SIDES[SITE];
  const mensen = PERSONS.map((r) => {
    if (r.living) return { id: r.id, naam: r.ln || "Levend", levend: 1, zk: r.zk ?? {}, vader: r.f, moeder: r.m, kinderen: [], bronnen: [], verhalen: [], stap: null };
    const [geboren, geboorteplaats, geboortejaar] = moment(r.b);
    const [overleden, overlijdensplaats, sterfjaar] = moment(r.d);
    return {
      id: r.id, naam: r.n, levend: 0, geslacht: r.s, geboren, geboorteplaats, geboortejaar, overleden, overlijdensplaats, sterfjaar, beroep: r.o ?? null,
      vader: r.f, moeder: r.m, zeker: r.c, zk: r.zk ?? {}, ookbekend: r.alt?.replace(/^ook /, "") ?? null, toelichting: r.t ?? null, ruw: r, kinderen: [], bronnen: [], verhalen: [], stap: null,
    };
  });
  const op = new Map(mensen.map((p) => [p.id, p]));
  for (const p of mensen) {
    p.va = op.get(p.vader) ?? null;
    p.mo = op.get(p.moeder) ?? null;
    for (const [ouder, r] of [[p.va, "f"], [p.mo, "m"]]) if (ouder) { ouder.kinderen.push(p); ouder.band = p.zk[r]; } // hoe zeker is het dat dit een ouder is
    p.bronnen = (p.ruw?.src ?? []).map(([tekst, code, scan, adres]) => ({ p, tekst, archief: ARCHIEF[code], scan: scan ? scanNaam(scan) : null, link: adres || null }));
  }
  const verhalen = STORIES[SITE].map((s, i) => ({ id: `f${i + 1}`, titel: s.title, tijd: s.era.replace("ca. ", "rond "), tekst: s.text, media: STORYMEDIA[s.title], mensen: [...new Set(s.ids)].map((x) => op.get(x)).filter((p) => p && !p.levend) }));
  for (const v of verhalen) for (const p of v.mensen) p.verhalen.push(v);
  const wortel = mensen.find((p) => !p.kinderen.length);
  wortel.stap = 0;
  const rij = [wortel];
  for (const p of rij) for (const ouder of [p.va, p.mo]) if (ouder && ouder.stap === null) { ouder.stap = p.stap + 1; rij.push(ouder); }
  const spil = Boolean(wortel.va) !== Boolean(wortel.mo) ? wortel.va ?? wortel.mo : wortel;
  return { id: zij.name.toLowerCase().replace(/\s/g, ""), familie: zij.name, onder: zij.sub, op, mensen, verhalen, bronnen: mensen.flatMap((p) => p.bronnen), wortel, spil, begin: op.get(zij.start) };
})();
const doden = kant.mensen.filter((p) => !p.levend);
const { op } = kant;

const beeld = (_, scan, maat) => (maat === "klein" && THUMBS[`img/${scan}`]) || `img/${scan}`;
const aktedelen = (scan) => (TRANS[`img/${scan}`]?.parts ?? []).map(([kop, tekst, y0, y1, vertaling, x]) => {
  const [x0, x1] = x ?? TRANS[`img/${scan}`].x;
  return { kop, tekst, vertaling, vak: [x0, y0, x1, y1] };
});
const twijfel = (q) => (q.band && q.band !== "z" ? " los" : "");
/** Hoe zeker is p de ouder van deze kinderen? Bij verschil telt het minst zekere. */
const zekerVan = (p, kinderen) => kinderen.map((k) => k.zk[k.va === p ? "f" : "m"]).sort((a, b) => "owz".indexOf(a) - "owz".indexOf(b))[0];

// ---- kleine bouwstenen voor de openbare pagina

const label = (c) => (c ? `<span class="lbl ${c}" title="${esc(UITLEG[c])}">${ZEKERHEID[c]}</span>` : "");
const mens = (p, tekst = esc(p.naam)) => link(kant, `kaart/${esc(p.id)}`, tekst);
/** De app zoekt de kaart op met het nummer tussen haakjes achteraan, en neemt titel en bron van een foto over uit de drie regels onderaan. */
const mailto = (naam, nummer) => `mailto:${MAIL}?subject=${encodeURIComponent(`Reactie op ${naam}${nummer ? ` (${nummer})` : ""}`)}&body=${encodeURIComponent("\r\n\r\nStuur je een foto mee? Vul dit dan in.\r\nWie of wat staat erop:\r\nWanneer:\r\nVan wie is de foto:\r\n")}`;
const schilderij = () => ({ src: HERO.img, alt: HERO.cap, onderschrift: esc(HERO.cap), midden: 62 });
const held = (titel) => { const b = schilderij(); return `<div class="held"><img class="foto-boven" src="${b.src}" alt="${esc(b.alt)}" data-stijl="object-position:50% ${b.midden}%"><div class="kolom titel">${titel}</div><p class="herkomst">${b.onderschrift}</p></div>`; };
const jaarVan = (t) => Number(/(1[5-9]\d\d|20\d\d)/.exec(t ?? "")?.[1]) || null;
const wieIsWie = `<ul class="labels">${Object.keys(UITLEG).map((c) => `<li>${label(c)} ${UITLEG[c]}</li>`).join("")}</ul>`;

const uitleg = () => `<ul class="uitleg"><li><b>Boom</b> begint bij ${esc(kant.begin.naam)}. Tik op een naam om die kaart te openen. Daar lees je wie iemand was, met de aktes erbij.</li>
<li>Boven elke kaart staan drie tabs: <b>Kaart</b>, <b>Levenslijnen</b> (wie leefden tegelijk) en <b>Overzicht</b> (ouders en grootouders, of de hele lijn terug).</li>
<li>Onder <b>Meer</b> vind je de landkaart, de tijdlijn, de waaier, beroepen, alle aktes en de open vragen.</li></ul>`;

/** Vier dingen tellen mee: geboorte of doop, overlijden, beide ouders en een scan van een akte. */
function uitgezocht(p) {
  const vast = (t) => Boolean(jaarVan(t)) && !/ca\.|mogelijk|waarschijnlijk|aanname|vóór|–/.test(t);
  const alles = [["geboorte of doop", vast(p.ruw.b)], ["overlijden", vast(p.ruw.d)], ["beide ouders", Boolean(p.va && p.mo)], ["een scan van een akte", p.bronnen.some((b) => b.scan)]];
  return { n: alles.filter((x) => x[1]).length, mist: alles.filter((x) => !x[1]).map((x) => x[0]) };
}

const handtekening = ([id, src, tekst, akte], metNaam) => `<a class="hand" href="#/${kant.id}/akte/${esc(scanNaam(akte))}"><img src="${esc(src)}" alt="Handtekening: ${esc(tekst)}" loading="lazy">${metNaam ? `<b>${esc(op.get(id).naam)}</b>` : ""}<small>${esc(tekst)}</small></a>`;

function beeldenband(p) {
  const mooi = (b) => (/bidprent|bruiloft|krant|courant|foto|portret/i.test(b.tekst + b.archief) ? 0 : /huwelijk|trouw/i.test(b.tekst) ? 1 : 2);
  const scans = [...new Map(p.bronnen.filter((b) => b.scan).map((b) => [b.scan, b])).values()].sort((a, b) => mooi(a) - mooi(b)).slice(0, 2);
  return `<section class="band"><div class="kolom"><h2>Uit het leven van ${naam1(p)}</h2><div class="beelden${scans.length ? "" : " zonder"}">${scans.map((b) => `<a href="#/${kant.id}/akte/${esc(b.scan)}"><img src="${beeld(kant, b.scan, "groot")}" alt="" loading="lazy"><b>${esc(b.tekst)}</b><small>Tik om de akte mee te lezen</small></a>`).join("")}
<div class="oproep"><h3>Weet jij meer over ${naam1(p)}?</h3><p>Zie je een fout, of heb je een aanvulling of een foto? Mail het naar de samensteller.</p><a class="btn" href="${esc(mailto(p.naam, p.id))}">Mail de samensteller</a><p class="klein">${MAIL}</p></div></div></div></section>`;
}

function gegevens(p) {
  const rij = (kop, tekst, c) => `<div class="li"><span><small>${kop}</small>${tekst}</span>${label(c)}</div>`;
  const u = uitgezocht(p);
  return `<section class="deel"><h2>Hoe zeker is het?</h2><div><div class="lijst">${[
    p.ruw.b && rij(/gedoopt/.test(p.ruw.b) ? "Geboorte of doop" : "Geboren", esc(p.ruw.b), p.zk.b),
    p.ruw.d && rij(/^begraven/.test(p.ruw.d) ? "Begraven" : "Overleden", esc(p.ruw.d), p.zk.d),
    p.va && rij("Vader", mens(p.va), p.zk.f),
    p.mo && rij("Moeder", mens(p.mo), p.zk.m),
  ].filter(Boolean).join("")}</div><p class="klein onder">Uitgezocht: ${u.n} van de 4. ${u.mist.length ? `Nog te vinden: ${opsomming(u.mist)}.` : "Geboorte of doop, overlijden, ouders en een akte zijn gevonden."}</p></div></section>`;
}

// ---- landkaarten

const PN = Object.keys(PLACES).sort((a, b) => b.length - a.length);
const plaatsIn = (t) => (t ? PN.find((n) => new RegExp(`(^|[^A-Za-zÀ-ÿ])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^A-Za-zÀ-ÿ]|$)`).test(t)) ?? null : null);

/** Wie werd waar geboren, trouwde er of overleed er? */
function plaatsen() {
  const uit = new Map();
  const zet = (plaats, p, wat, jaar) => { if (!plaats) return; if (!uit.has(plaats)) uit.set(plaats, []); uit.get(plaats).push({ p, wat, jaar }); };
  for (const p of doden) {
    const na = (t) => (t ?? "").split(",").slice(1).join(",");
    zet(plaatsIn(na(p.ruw.b) || (p.ruw.b && !/\d/.test(p.ruw.b) ? p.ruw.b : "")), p, /gedoopt/.test(p.ruw.b) ? "gedoopt" : "geboren", p.geboortejaar);
    zet(plaatsIn(na(p.ruw.d)), p, /begraven/.test(p.ruw.d) ? "begraven" : "overleden", p.sterfjaar);
    for (const b of p.bronnen) {
      const m = /^(Huwelijksakte|Huwelijk|Trouwboek|Trouwen|Ondertrouw)( RK| NH)? (.+?) (\d{4})/.exec(b.tekst);
      const plaats = m && plaatsIn(m[3]);
      if (plaats && !uit.get(plaats)?.some((e) => e.p === p && e.wat === "getrouwd")) zet(plaats, p, "getrouwd", Number(m[4]));
    }
  }
  return uit;
}

/** Tekent land, water en grenzen in een uitsnede. */
function ondergrond(z, w, n, o, W) {
  const k = Math.cos(((z + n) / 2) * Math.PI / 180);
  const schaal = W / ((o - w) * k);
  const H = Math.round((n - z) * schaal);
  const X = (lengte) => Number(((lengte - w) * k * schaal).toFixed(1));
  const Y = (breedte) => Number(((n - breedte) * schaal).toFixed(1));
  const ring = (r) => `M${r.map(([l, b]) => `${X(l)},${Y(b)}`).join("L")}Z`;
  const landen = Object.values(GEO.land);
  return { X, Y, H, svg: `<path class="grond" d="${landen.flat().map(ring).join("")}"/><path class="water" d="${GEO.lakes.map(ring).join("")}"/>` };
}

// ---- voorlezen: ingesproken stukken uit geluid/, en anders de stem van de telefoon of computer zelf

const GELUID = new Set(["04bc87ed41f0ebdb", "06b3ea6e283e9a1e", "096d82eb0f8f4fc3", "19ccfaa4568c6eb7", "1a539e7fc8f43990", "1f53e24cd588a27e", "1f877da31260d9d5", "24dc7d30af3ea5d1", "2ce744e90aa1043a", "2d38ea1c220afb4f", "2dc8e935a9a91ce2", "34a6272253b2246e", "3577e777b292ded6", "392d40929ebacbd7", "39abdcbc361f1178", "3ae62bcbdc57a035", "3cf3fca3a5431804", "40b2eb8211f3320f", "40bd9c5e7d4957fa", "41b53e9ddc18466f", "41d2fdb02c149ac1", "45247ca69f97edb7", "4780f4f5105e75ce", "4a59c7786c755aee", "4d56b275201f89e5", "516c8ac51d955cd0", "562ce934ff766ec1", "574046fc3f1bfe7f", "5b0a0338c9703179", "5c059e00fd7a6ace", "5fd06ea58e2b92eb", "62822b946407732f", "651dc137f5e945bc", "69b121e1dad9cb58", "6a676084f420d5ea", "6a7441f757290bf2", "6ebba1169c59afff", "6fa64738ce04857f", "788f0128ed6c88c3", "7d80cbc7a57d1368", "7e3c5f1420546c54", "7e41bb9fd90b4e3c", "81512997c88cd7a1", "843506bcdd9037da", "85ee29e0e645ce3e", "8ad7799f166f8826", "8f72934242abc38e", "907b881ebf26ddd0", "91c84a86baa4ec27", "92a764e015c76b92", "93232b66dee1f397", "9833462915cab36c", "9b0ebba08af11d93", "a11e68e6a19d16c5", "a25941cc9150ed8c", "ac48785b073e8904", "ad19af880b3a3381", "b101601230501ef7", "b26403ef48451415", "bc3b350d26af9855", "c05b5df926809268", "c44f9ac37559af5d", "c4fb455c74a6d3f6", "cbeb3fdf4a000054", "cc09d5868fcddb3c", "cc10aba22db62628", "d15052ccae2344b4", "d7c47c55c87522de", "d809fb7602ee9a8c", "d99c9c47c66309ae", "db91d39784850e52", "dc223269c3b135f0", "de55985cc3d14649", "e08797677c645b57", "e2d72107af6441e6", "e8d7c47191a91ff7", "ead2d3c1f83cea5f", "ec04f92183d8307e", "edb2aad486ff4b42", "f078f4ce044cae45", "f0b461b72095a6e0", "f811a1027110e248"]); // app-vorm.py vult hier de namen van de mp3's in
const GELUIDV = "e136a854"; // verandert bij een nieuwe opname, zodat de browser niet de oude bewaart

const spreker = globalThis.speechSynthesis;
spreker?.getVoices(); // sommige browsers halen de stemmen pas op als je ernaar vraagt
const voorleesknop = () => (spreker || GELUID.size ? '<div class="row voorlees"><button type="button" class="btn o" data-lees>Lees voor</button><button type="button" class="btn o" data-stop hidden>Stop</button><p role="status"></p></div><p class="s tikuitleg">Tik op een alinea om vanaf daar te luisteren.</p>' : "");

/** De beste Nederlandse stem op het apparaat zelf. Andere stemmen sturen de tekst naar bijvoorbeeld Google. */
function stemkeuze(stemmen) {
  const punten = (s) => (/^nl[-_]NL/i.test(s.lang) ? 2 : 0) + (/enhanced|premium|verbeterd|natural|siri/i.test(s.name) ? 1 : 0);
  return stemmen.filter((s) => s.localService && /^nl\b|^nl_/i.test(s.lang)).sort((a, b) => punten(b) - punten(a))[0];
}

/** Knipt een alinea in zinnen: van lange stukken raken sommige browsers de draad kwijt. */
function zinnenVan(tekst) {
  const los = Intl.Segmenter ? [...new Intl.Segmenter("nl", { granularity: "sentence" }).segment(tekst)].map((s) => s.segment) : tekst.match(/[^.!?]+[.!?]*["”’')]*\s*|[.!?]+/g) ?? [];
  const uit = [];
  for (const zin of los) {
    if (uit.length && /(?:^|[\s("“„])(?:\p{Lu}|St|nr|ca|ds|dr)\.\s*$/u.test(uit.at(-1))) uit.push(uit.pop() + zin); // "St. Vit" en "P. J." horen bij elkaar
    else uit.push(zin);
  }
  return uit.map((z) => z.trim().replace(/(\d)\s?–\s?(?=\d)/g, "$1 tot ")).filter((z) => /[\p{L}\d]/u.test(z));
}

/** De naam van het geluid bij een stuk tekst, net als in de app: het begin van de sha256. */
async function geluidsnaam(tekst) {
  const som = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(tekst.replace(/\s+/g, " ").trim()));
  return [...new Uint8Array(som)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
}

/** Zet de knoppen op dit scherm aan. Leest de titel en alle tekst binnen "waar". */
function voorlezen(waar) {
  const rij = zoek("#blad .voorlees");
  if (!rij) return;
  const [knop, stop] = rij.querySelectorAll("button");
  const melding = rij.querySelector("p");
  const LUKTNIET = "Voorlezen lukt niet in deze browser.";
  const GEENSTEM = "Er staat geen Nederlandse stem op dit apparaat. Je kunt die toevoegen bij de instellingen voor spraak.";
  const stukken = [zoek("#blad h1"), ...document.querySelectorAll(`#blad ${waar} :is(h2,p,li)`)].map((blok) => ({ blok, zinnen: zinnenVan(blok.textContent) }));
  // alvast uitrekenen: op een iPhone mag geluid alleen beginnen in de klik zelf
  for (const s of GELUID.size ? stukken : []) geluidsnaam(s.blok.textContent).then((naam) => { if (GELUID.has(naam)) s.mp3 = `geluid/${naam}.mp3?v=${GELUIDV}`; }, () => {});
  const speler = new Audio(); // steeds dezelfde, want alleen die mag op een iPhone doorspelen
  let nu = 0;
  let zinNu = 0; // alleen voor de stem van het apparaat
  let beurt = 0; // telt op bij elke start en stop, zodat een oud stuk niets meer in gang zet
  let bezig = false;
  let begonnen = false;
  let licht;

  const toonStand = (tekst = "") => {
    knop.textContent = bezig ? "Pauze" : begonnen ? "Lees verder" : "Lees voor";
    stop.hidden = !begonnen;
    rij.classList.toggle("aan", begonnen); // dan blijven de knoppen in beeld
    melding.textContent = tekst;
  };
  const markeer = (blok) => {
    const oud = zoek("#blad .leest");
    if (oud === blok) return;
    const inBeeld = (b) => { const r = b.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
    const volgen = blok && (!oud || inBeeld(oud)); // wie zelf is weggescrold, blijft waar die is
    oud?.classList.remove("leest");
    blok?.classList.add("leest");
    if (volgen && blok.getBoundingClientRect().bottom > innerHeight) blok.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
  };
  const houOp = (tekst) => {
    beurt++;
    bezig = false;
    speler.pause();
    spreker?.cancel();
    meld({ stop: true });
    licht?.then((l) => l?.release());
    licht = undefined;
    toonStand(tekst);
  };
  const klaar = (tekst) => { nu = zinNu = 0; begonnen = false; speler.removeAttribute("src"); markeer(null); houOp(tekst); };
  const volgend = () => { nu++; zinNu = 0; lees(); };
  const meld = (detail) => document.dispatchEvent(new CustomEvent("voorlees", { detail })); // voor de tijdlijn

  const speel = ({ mp3 }, mijn) => {
    if (speler.getAttribute("src") !== mp3) speler.src = mp3; // na een pauze gaat hij verder waar hij was
    speler.onended = () => { if (mijn === beurt) { speler.removeAttribute("src"); volgend(); } };
    const mislukt = () => { if (mijn === beurt && stukken[nu].mp3) { delete stukken[nu].mp3; lees(); } }; // dan de stem van het apparaat
    speler.onerror = mislukt;
    speler.ontimeupdate = () => { if (mijn === beurt && speler.duration) meld({ blok: stukken[nu]?.blok, naam: mp3.slice(7, 23), tijd: speler.currentTime, duur: speler.duration }); };
    speler.play().catch(mislukt);
    const straks = stukken[nu + 1]?.mp3;
    if (straks) fetch(straks).catch(() => {}); // alvast ophalen, zodat er geen gat valt
  };
  const zeg = ({ zinnen }, mijn) => {
    if (zinNu >= zinnen.length) return volgend();
    const stemmen = spreker?.getVoices() ?? [];
    const stem = stemkeuze(stemmen);
    if (!spreker || (stemmen.length && !stem)) return klaar(spreker ? GEENSTEM : LUKTNIET);
    const uiting = new SpeechSynthesisUtterance(zinnen[zinNu]);
    uiting.lang = stem?.lang.replace("_", "-") ?? "nl-NL";
    if (stem) uiting.voice = stem;
    uiting.rate = 0.95;
    const wacht = setTimeout(() => mijn === beurt && klaar(LUKTNIET), 8000);
    uiting.onstart = () => { clearTimeout(wacht); meld({ blok: stukken[nu].blok, deel: (zinNu + 1) / zinnen.length }); };
    uiting.onend = () => { clearTimeout(wacht); if (mijn === beurt) { zinNu++; zeg({ zinnen }, mijn); } };
    uiting.onerror = () => { clearTimeout(wacht); if (mijn === beurt) klaar(LUKTNIET); };
    voorlezen.uiting = uiting; // bewaren, anders ruimt Chrome hem soms op voor het einde
    spreker.speak(uiting);
  };
  const lees = () => {
    if (nu >= stukken.length) { meld({ einde: true }); return klaar(); }
    markeer(stukken[nu].blok);
    (stukken[nu].mp3 ? speel : zeg)(stukken[nu], beurt);
  };

  // De stem van het apparaat begint na een pauze opnieuw met de zin: echt pauzeren werkt niet op Android.
  knop.addEventListener("click", () => {
    if (bezig) return houOp();
    beurt++;
    bezig = begonnen = true;
    spreker?.cancel();
    licht = navigator.wakeLock?.request("screen").catch(() => null); // anders gaat het scherm uit en stopt de stem
    toonStand();
    lees();
  });
  stop.addEventListener("click", () => { klaar(); knop.focus(); });
  // tikken op een alinea: daar begint of gaat het voorlezen verder
  const vanaf = (i) => {
    if (begonnen && i === nu) { if (!bezig) knop.click(); return; }
    beurt++;
    spreker?.cancel();
    speler.pause();
    speler.removeAttribute("src");
    nu = i;
    zinNu = 0;
    if (bezig) lees();
    else knop.click(); // meteen, want op een iPhone mag geluid alleen in de tik zelf beginnen
  };
  stukken.forEach(({ blok }, i) => {
    if (!i) return; // de titel niet: daarvoor is de knop
    blok.classList.add("tikbaar");
    blok.addEventListener("click", (e) => { if (!e.target.closest("a, button") && !String(getSelection())) vanaf(i); });
  });
  addEventListener("hashchange", () => klaar(), { once: true });
  addEventListener("pagehide", () => klaar(), { once: true });
}
// ---- de meelopende tijdlijn naast een verhaal (gegevens: tijdlijn-maak.cjs)

/** Zet de tijdlijn in "paneel" en laat hem meelopen met het scrollen en met het voorlezen van de tekst in "lees". */
function tijdlijn(lees, paneel, data) {
  const maak = (soort, klas, tekst) => { const e = document.createElement(soort); if (klas) e.className = klas; if (tekst) e.textContent = tekst; return e; };
  const rustig = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
  const baan = maak("div", "tl-baan");
  const onzeker = data.rijen.some((r) => r.lijn === "w" || r.lijn === "o");
  const kop = maak("div", "tl-kop");
  kop.append(maak("strong", "", "Wie is wie"));
  const uitleg = maak("span");
  const teken = (klas, tekst) => uitleg.append(maak("i", klas), ` ${tekst} `);
  if (onzeker) { teken("tl-streep", "zeker"); teken("tl-streep tl-sw", "waarschijnlijk"); if (data.rijen.some((r) => r.lijn === "o")) teken("tl-streep tl-so", "mogelijk"); }
  if (data.rijen.some((r) => r.zij)) teken("tl-kader", "geen voorouder");
  kop.append(uitleg);
  paneel.append(kop, baan);

  const rijen = data.rijen.map((r) => {
    const el = maak("div", `tl-rij${r.g ? " tl-g" : r.k ? " tl-k" : ""}${r.zij ? " tl-zij" : ""}${r.lijn ? ` tl-${r.lijn}` : ""}`);
    const vak = maak("div"), ins = maak("div", "tl-in");
    const erbij = [];
    if (r.k) ins.append(maak("div", "tl-tekst", r.naam));
    else {
      const as = maak("div", "tl-as");
      ins.append(maak("div", "tl-jaar", r.jaar), as);
      if (r.g) ins.append(maak("div", "tl-tekst", r.naam));
      else {
        as.append(maak("i"));
        const kaart = maak("div", "tl-kaart");
        if (r.gen) kaart.append(maak("span", "tl-gen", `generatie ${r.gen}`));
        kaart.append(maak("div", "tl-naam", r.naam), maak("div", "tl-rol", r.rol));
        if (r.leven) kaart.append(maak("div", "tl-rol", r.leven));
        for (const [id, tekst] of r.erbij) { const x = maak("div", "tl-erbij", tekst); erbij.push([`${r.id}.${id}`, x]); kaart.append(x); }
        ins.append(kaart);
      }
    }
    vak.append(ins); el.append(vak); baan.append(el);
    return { ...r, el, erbij };
  });

  // de woorden in de tekst markeren waarbij iets verschijnt
  const alineas = [...lees.querySelectorAll(":scope > :is(p,h2), :scope > ul > li")];
  const momenten = [];
  alineas.forEach((blok, i) => {
    const tekst = blok.textContent;
    const hier = data.momenten.filter((m) => m[0] === i).map(([, woorden, doel]) => ({ woorden, doel, plek: tekst.indexOf(woorden) })).filter((m) => m.plek >= 0).sort((a, b) => a.plek - b.plek);
    const delen = [];
    let vanaf = 0;
    for (const m of hier) {
      const overlapt = m.plek < vanaf;
      let el = momenten.at(-1)?.el;
      if (!overlapt) { delen.push(tekst.slice(vanaf, m.plek)); el = maak("span", "tl-woord", m.woorden); delen.push(el); vanaf = m.plek + m.woorden.length; }
      momenten.push({ el, doel: m.doel, blok, i, plek: m.plek });
    }
    if (hier.length) blok.replaceChildren(...delen, tekst.slice(vanaf));
  });
  const slot = maak("div", "tl-slot");
  lees.after(slot);
  momenten.push({ el: slot, doel: "einde", i: alineas.length, plek: 0 });

  let stand = -1, wacht = [];
  function toon(n) {
    if (n === stand) return;
    stand = n;
    const aan = new Set(momenten.slice(0, n).map((m) => m.doel));
    const alles = aan.has("einde");
    for (const d of [...aan]) aan.add(d.split(".")[0]);
    const genoemd = new Set(momenten.map((m) => m.doel.split(".")[0]));
    // wat niet bij een woord hoort, verschijnt samen met wat erna komt
    let erna = false;
    for (let i = rijen.length - 1; i >= 0; i--) {
      const r = rijen[i];
      r.zichtbaar = alles || aan.has(r.id) || ((r.stil || r.k || !genoemd.has(r.id)) && erna);
      if (!r.g && !r.k) erna ||= r.zichtbaar;
      r.el.classList.toggle("tl-aan", r.zichtbaar);
      for (const [id, x] of r.erbij) x.classList.toggle("tl-aan", alles || aan.has(id) || (r.zichtbaar && !momenten.some((m) => m.doel === id)));
    }
    momenten.forEach((m, i) => { m.el.classList.toggle("tl-aan", i < n); m.el.classList.toggle("tl-nu", i === n - 1 && m.doel !== "einde"); });
    const doel = n ? momenten[n - 1].doel.split(".")[0] : "";
    const rij = doel === "einde" ? rijen.filter((r) => r.zichtbaar).at(-1) : rijen.find((r) => r.id === doel);
    for (const r of rijen) r.el.classList.toggle("tl-nu", r === rij && doel !== "einde");
    wacht.forEach(clearTimeout);
    const schuif = () => baan.scrollTo({ top: rij ? Math.max(0, rij.el.offsetTop + rij.el.offsetHeight - baan.clientHeight + 16) : 0, behavior: rustig() ? "auto" : "smooth" });
    wacht = [setTimeout(schuif, 120), setTimeout(schuif, 780)]; // nog eens na het uitklappen
  }

  // meebewegen met scrollen: alles boven de leeslijn is verschenen
  let spreekt = false;
  const bijScroll = () => {
    if (spreekt) return;
    // nog niet gescrold: nog geen namen. Daarna zakt de leeslijn mee vanaf het begin van de tekst.
    if (scrollY <= 0) return toon(0);
    const begin = lees.getBoundingClientRect().top + scrollY;
    const lijn = Math.min(begin + scrollY, innerHeight * (matchMedia("(max-width:860px)").matches ? 0.75 : 0.65));
    const onderaan = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    let n = 0;
    momenten.forEach((m, i) => { if (m.el.getBoundingClientRect().top < lijn || (onderaan && m.doel !== "einde")) n = i + 1; });
    if (onderaan || slot.getBoundingClientRect().top < lijn) n = momenten.length;
    toon(n);
  };

  // meebewegen met de stem: pauzes in de opname leggen de zinseinden vast
  const gewicht = (t) => t.length + (t.match(/\d{4}/g)?.length ?? 0) * 18;
  function tijdVan(tekst, duur, stiltes) {
    const totaal = gewicht(tekst), ankers = [[0, 0]];
    let vrij = stiltes;
    for (const m of tekst.matchAll(/[.!?]["”]?\s+/g)) {
      const t = m.index + m[0].length, gok = (duur * gewicht(tekst.slice(0, t))) / totaal;
      const maat = ([a, e]) => Math.abs(e - gok) - (e - a) * 2;
      const stil = vrij.filter(([, e]) => Math.abs(e - gok) < 3).sort((a, b) => maat(a) - maat(b))[0];
      if (stil) { ankers.push([t, stil[1]]); vrij = vrij.filter(([a]) => a > stil[1]); }
    }
    ankers.push([tekst.length, duur]);
    return (plek) => {
      let i = 1;
      while (i < ankers.length - 1 && ankers[i][0] <= plek) i++;
      const [a, ta] = ankers[i - 1], [b, tb] = ankers[i];
      return ta + ((tb - ta) * gewicht(tekst.slice(a, plek))) / Math.max(1, gewicht(tekst.slice(a, b)));
    };
  }
  const bijStem = ({ detail }) => {
    if (detail.stop) { spreekt = false; return; }
    spreekt = true;
    if (detail.einde) { toon(momenten.length); spreekt = false; return; }
    const i = alineas.indexOf(detail.blok);
    if (i < 0) return;
    const tekst = alineas[i].textContent;
    let voorbij;
    if (detail.duur) {
      const opname = data.klok[detail.naam];
      const klopt = opname && Math.abs(opname[0] - detail.duur) < 0.4;
      const tijd = tijdVan(tekst, detail.duur, klopt ? opname[1] : []);
      voorbij = (m) => tijd(m.plek) <= detail.tijd + 0.25;
    } else voorbij = (m) => m.plek <= tekst.length * detail.deel;
    let n = momenten.findIndex((m) => m.i > i || (m.i === i && !voorbij(m)));
    if (n < 0) n = momenten.length;
    if (n === stand) return;
    toon(n);
    const woord = momenten[n - 1]?.el.getBoundingClientRect();
    if (woord && momenten[n - 1].i === i && woord.bottom > innerHeight * 0.85) scrollBy({ top: woord.top - innerHeight * 0.55, behavior: rustig() ? "auto" : "smooth" });
  };

  const bij = () => requestAnimationFrame(bijScroll);
  addEventListener("scroll", bij, { passive: true });
  addEventListener("resize", bij);
  document.addEventListener("voorlees", bijStem);
  addEventListener("hashchange", () => {
    removeEventListener("scroll", bij);
    removeEventListener("resize", bij);
    document.removeEventListener("voorlees", bijStem);
  }, { once: true });
  bijScroll();
}
const TIJDLIJN = {"De schout van Warmond":{"vanaf":"G55","rijen":[{"id":"G118","jaar":"1516","naam":"Jacob Claesz","rol":"leenman in Warmond, ‘veel kindere’","leven":"","zij":0,"gen":1,"erbij":[]},{"id":"G116","jaar":"1537","naam":"Pieter Jacopsz","rol":"waarschijnlijk zoon van Jacob","leven":"† waarschijnlijk vóór 1541","zij":0,"gen":2,"erbij":[],"lijn":"w"},{"id":"G115","jaar":"1541","naam":"Schout Hans","rol":"waarschijnlijk zoon van Pieter Jacopsz","leven":"Pieter Pietersz · geboren ca. 1525 · † na 1610","zij":0,"gen":3,"erbij":[["voogd","voogd: Claes Jacobsz"],["schout","1561: schout van Warmond"],["jutgen","getrouwd (2) met Jutgen"]],"lijn":"w"},{"id":"beeld","jaar":"1566","naam":"Beeldenstorm","g":1,"stil":0,"lijn":"z"},{"id":"opstand","jaar":"1568","naam":"Begin van de Opstand tegen Spanje","g":1,"stil":0,"lijn":"z"},{"id":"leiden","jaar":"1574","naam":"Beleg en ontzet van Leiden","g":1,"stil":0,"lijn":"z"},{"id":"G113","jaar":"1602","naam":"Jonge Pieter","rol":"zoon van Schout Hans","leven":"bouwman in Sassenheim · † vóór dec. 1604","zij":0,"gen":4,"erbij":[],"lijn":"z"},{"id":"G111","jaar":"1604","naam":"Cornelis","rol":"zoon van Jonge Pieter","leven":"geboren ca. 1584 · † waarschijnlijk vóór 1643","zij":0,"gen":5,"erbij":[],"lijn":"z"},{"id":"g16098","jaar":"1609","naam":"Twaalfjarig Bestand","g":1,"stil":1,"lijn":"z"},{"id":"G109","jaar":"1643","naam":"Pieter Cornelisz","rol":"zoon van Cornelis","leven":"† waarschijnlijk vóór 1684","zij":0,"gen":6,"erbij":[],"lijn":"z"},{"id":"g164810","jaar":"1648","naam":"Vrede van Münster","g":1,"stil":1,"lijn":"z"},{"id":"g167211","jaar":"1672","naam":"Rampjaar","g":1,"stil":1,"lijn":"z"},{"id":"G107","jaar":"1684","naam":"Claes Pietersz","rol":"zoon van Pieter Cornelisz","leven":"† waarschijnlijk vóór 1708","zij":0,"gen":7,"erbij":[["machtelt","1699: trouwt Machtelt Jelles"]],"lijn":"z"},{"id":"G69","jaar":"1717","naam":"Pieter van der Hans","rol":"zoon van Claes en Machtelt","leven":"† waarschijnlijk 1757","zij":0,"gen":8,"erbij":[],"lijn":"z"},{"id":"G55","jaar":"1736","naam":"Pieternelletje","rol":"dochter van Pieter","leven":"gedoopt 1736 · † 1812","zij":0,"gen":9,"erbij":[],"lijn":"z"},{"id":"tk","k":1,"naam":"De lijn naar nu","auto":1,"lijn":"z"},{"id":"G24","jaar":"1775","naam":"Cornelis van den Berg","rol":"zoon van Pieternelletje van der Hans","leven":"gedoopt 1775","gen":10,"erbij":[],"auto":1,"lijn":"z"},{"id":"G12","jaar":"1815","naam":"Pieter van den Berg","rol":"zoon van Cornelis van den Berg","leven":"geboren 1815 · † 1880","gen":11,"erbij":[],"auto":1,"lijn":"z"},{"id":"G6","jaar":"1859","naam":"Petrus van den Berg","rol":"zoon van Pieter van den Berg","leven":"geboren 1859 · † 1944","gen":12,"erbij":[],"auto":1,"lijn":"z"},{"id":"G3","jaar":"1904","naam":"Anna van den Berg","rol":"dochter van Petrus van den Berg","leven":"geboren 1904 · † 1960","gen":13,"erbij":[],"auto":1,"lijn":"z"}],"momenten":[[0,"20 oktober 1516","G118"],[1,"Pieter Jacopsz","G116"],[1,"Pieter Pietersz","G115"],[1,"Claes Jacobsz","G115.voogd"],[1,"Schout Hans","G115"],[1,"In 1561","G115.schout"],[1,"de beeldenstorm","beeld"],[1,"de opstand tegen Spanje","opstand"],[1,"het beleg van Leiden","leiden"],[2,"In 1602","G113"],[2,"Schout Hans","G115"],[2,"Jutgen","G115.jutgen"],[3,"Cornelis in 1604","G111"],[3,"Pieter Cornelisz in 1643","G109"],[3,"Claes Pietersz in 1684","G107"],[3,"Machtelt Jelles","G107.machtelt"],[3,"Hun zoon Pieter","G69"],[3,"Pieternelletje","G55"],[4,"wie de moeder van Schout Hans was","G115"],[4,"Jacob Claesz","G118"],[6,"Cornelis van den Berg","G24"],[6,"Pieter volgt","G12"],[6,"Petrus in 1859","G6"],[6,"Anna van den Berg","G3"]],"klok":{"93232b66dee1f397":[32.29,[[7.03,7.52],[13.34,13.99],[17.5,17.98],[20.29,20.57],[21.69,22.7],[24.76,25.25],[28.97,29.26]]],"85ee29e0e645ce3e":[53.24,[[1.91,2.51],[5.6,6.16],[8.25,8.7],[9.73,10.37],[11.88,12.27],[14.09,14.45],[15.17,15.47],[16.48,16.96],[18.7,19.29],[22.41,22.86],[25.92,26.44],[29.51,29.94],[33.98,34.43],[37.61,38.02],[38.94,39.25],[40.58,40.91],[42,42.51],[45.2,45.47]]],"2d38ea1c220afb4f":[37.15,[[0.87,1.38],[5.6,6.08],[8.93,9.31],[11.95,12.62],[17.57,18.15],[21.64,22.32],[25.71,26.04],[29.76,30.3],[32.38,32.77]]],"a25941cc9150ed8c":[41.4,[[1.54,1.9],[2.53,2.91],[4.66,5.18],[7.05,7.61],[10.41,10.89],[13.78,14.48],[18.77,19.3],[20.11,20.44],[21.21,22.07],[26.59,27.13],[32.47,32.84],[34.56,35.26]]],"6a7441f757290bf2":[17.71,[[1.05,1.67],[7.57,8.21],[9.91,10.4],[10.93,11.38],[13.55,13.88]]],"3ae62bcbdc57a035":[23.25,[[1.95,2.42],[6.97,7.48],[10.03,10.43],[12.94,13.38],[19.49,19.88]]]}},"Timmerman in Gerlings Hauß":{"vanaf":"G33","rijen":[{"id":"G47","jaar":"1673","naam":"Maria Christina Bonse","rol":"bruid van Sebastian, moeder van Gerlach","leven":"waarschijnlijk gedoopt 1673","zij":0,"gen":0,"erbij":[["meter","peetmoeder: een jonkvrouw Anna Maria Dro…"]]},{"id":"g16831","jaar":"1683","naam":"Gertrudis Storck waarschijnlijk gedoopt","g":1,"stil":1},{"id":"G46","jaar":"1705","naam":"Sebastian Tülken","rol":"vader van Gerlach","leven":"","zij":0,"gen":0,"erbij":[["naam","in de trouwakte: Frerichs (lezing niet zeker)"]]},{"id":"G48","jaar":"1709","naam":"Christophorus Baumhöver","rol":"vader van Agathe","leven":"","zij":0,"gen":0,"erbij":[["storck","trouwt met Gertrudis Storck"]]},{"id":"G45","jaar":"1713","naam":"Agathe Baumhöver","rol":"dochter van Christophorus en Gertrudis","leven":"gedoopt 1713","zij":0,"gen":0,"erbij":[["meter","peetmoeder: de vrouwe van Crassenstein"]],"lijn":"z"},{"id":"G44","jaar":"1715","naam":"Gerlach Tührling","rol":"zoon van Sebastian en Maria; timmerman","leven":"gedoopt 1715","zij":0,"gen":0,"erbij":[["trouw","1740: trouwt Agathe"]]},{"id":"G33","jaar":"1741","naam":"Anna Maria","rol":"oudste kind van Gerlach en Agathe","leven":"gedoopt 1741 · † 1794","zij":0,"gen":0,"erbij":[],"lijn":"z"},{"id":"lijst","jaar":"1750","naam":"De pastoor schrijft ‘Gerlings Hauß’ op","g":1,"stil":0,"lijn":"o"},{"id":"tk","k":1,"naam":"De lijn naar nu","auto":1,"lijn":"o"},{"id":"G16","jaar":"1766","naam":"Johann Hermann Eustergerling","rol":"mogelijk zoon van Anna Maria Thürling","leven":"mogelijk gedoopt 1766 · † 1830","gen":0,"erbij":[],"auto":1,"lijn":"o"},{"id":"G8","jaar":"1806","naam":"Hermanus Geerlings","rol":"zoon van Johann Hermann Eustergerling","leven":"geboren 1806 · † 1864","gen":0,"erbij":[],"auto":1,"lijn":"z"},{"id":"G4","jaar":"1860","naam":"Adrianus Geerlings","rol":"zoon van Hermanus Geerlings","leven":"geboren 1860 · † 1948","gen":0,"erbij":[],"auto":1,"lijn":"z"},{"id":"G2","jaar":"1901","naam":"Petrus Josephus Geerlings","rol":"zoon van Adrianus Geerlings","leven":"geboren 1901 · † 1976","gen":0,"erbij":[],"auto":1,"lijn":"z"}],"momenten":[[0,"januari 1750","lijst"],[0,"Gerlach Tührling","G44"],[0,"zijn vrouw Agathe","G45"],[0,"Anna Maria","G33"],[1,"Gerlach is in 1715","G44"],[1,"Agathe in 1713","G45"],[1,"Agatha Catharina de Wendt","G45.meter"],[1,"april 1740","G44.trouw"],[2,"februari 1705","G46"],[2,"Sebastian Frerichs","G46.naam"],[2,"Maria Christina Bonse","G47"],[2,"Anna Maria Dro","G47.meter"],[2,"Christophorus Baumhöwer","G48"],[2,"Gertrudis Storck","G48.storck"]],"klok":{"562ce934ff766ec1":[35.55,[[4.05,4.34],[6.61,7.12],[7.73,7.99],[9.01,9.41],[12.67,13.15],[15.27,15.89],[18.23,18.78],[22.27,22.71],[24.96,25.42],[31.49,31.95],[33.64,34.07]]],"2ce744e90aa1043a":[44.2,[[2.62,3.03],[6.35,6.84],[6.84,7.18],[12.59,13.02],[17.56,18.11],[21.47,21.94],[25.24,25.75],[33.38,34.23],[36.8,37.16],[39.56,40.14]]],"e8d7c47191a91ff7":[58.28,[[3.01,3.66],[7.8,8.38],[12.07,12.5],[13.7,14.17],[15.16,15.45],[17.35,17.89],[18.41,18.9],[22.98,23.41],[24.89,25.34],[28.65,28.93],[29.69,30.29],[35.51,36.02],[37.74,38.21],[40.41,40.9],[42.43,43.04],[47.91,48.26],[51.25,51.76]]]}},"Een naam uit Westfalen":{"vanaf":"G16","rijen":[{"id":"G71","jaar":"1677","naam":"Steffen Tijes","rol":"gerechtsbode; trouwt in 1677 met Margaretha Greßhoff","leven":"","zij":0,"gen":0,"erbij":[]},{"id":"G42","jaar":"1694","naam":"Antonius Tyes","rol":"waarschijnlijk zoon van Steffen","leven":"","zij":0,"gen":0,"erbij":[["bergman","1721: trouwt Anna Barbara Bergman"]],"lijn":"o"},{"id":"G43","jaar":"1701","naam":"Anna Barbara Bergman","rol":"waarschijnlijk de dopeling van 1701","leven":"","zij":0,"gen":0,"erbij":[]},{"id":"G32","jaar":"1732","naam":"Joseph Tigges","rol":"zoon van Antonius en Anna Barbara","leven":"gedoopt 1732 · † waarschijnlijk 1771","zij":0,"gen":0,"erbij":[],"lijn":"o"},{"id":"G33","jaar":"1741","naam":"Anna Maria","rol":"dochter van Gerlach en Agathe","leven":"gedoopt 1741 · † 1794","zij":0,"gen":0,"erbij":[["trouw","1761: trouwt Joseph"],["naam","ook geschreven als Anna Maria Gerling"]]},{"id":"oom","jaar":"1744","naam":"Hermannus","rol":"broer van Anna Maria; misschien de oudere Johann Hermann","leven":"","zij":1,"gen":0,"erbij":[["oud","† 1796 onderweg naar Holland (als het dezelfde man is)"]],"lijn":"o"},{"id":"vit","jaar":"1764","naam":"Johan Herman Henerich","rol":"de andere kandidaat, gedoopt in St. Vit","leven":"zoon van Joan Herm Eustergerling en Anna Maria Disselkamp","zij":1,"gen":0,"erbij":[],"lijn":"o"},{"id":"G16","jaar":"1766","naam":"Joan Hermen","rol":"zoon van Joseph en Anna Maria; mogelijk onze voorvader","leven":"later Johann Hermann Eustergerling? · mogelijk gedoopt 1766 · † 1830","zij":0,"gen":0,"erbij":[],"lijn":"o"},{"id":"tk","k":1,"naam":"De lijn naar nu","auto":1,"lijn":"z"},{"id":"G8","jaar":"1806","naam":"Hermanus Geerlings","rol":"zoon van Johann Hermann Eustergerling","leven":"geboren 1806 · † 1864","gen":0,"erbij":[],"auto":1,"lijn":"z"},{"id":"G4","jaar":"1860","naam":"Adrianus Geerlings","rol":"zoon van Hermanus Geerlings","leven":"geboren 1860 · † 1948","gen":0,"erbij":[],"auto":1,"lijn":"z"},{"id":"G2","jaar":"1901","naam":"Petrus Josephus Geerlings","rol":"zoon van Adrianus Geerlings","leven":"geboren 1901 · † 1976","gen":0,"erbij":[],"auto":1,"lijn":"z"}],"momenten":[[0,"In 1761","G33"],[0,"Anna Maria","G33.trouw"],[0,"Joseph Tigges","G32"],[0,"Joan Hermen","G16"],[1,"Antonius Tyes (of Thies)","G42"],[1,"Anna Barbara Bergman","G43"],[1,"juli 1721","G42.bergman"],[1,"Steffen Tijes","G71"],[2,"Anna Maria Gerling","G33.naam"],[2,"Joan Hermen later","G16"],[3,"Joan Herm Eustergerling","vit"],[4,"een oudere Johann Hermann Eustergerling","oom"],[4,"mortuus in via Hollandiae","oom.oud"],[4,"Joan Hermen Tigges","G16"]],"klok":{"e2d72107af6441e6":[33.41,[[4.22,4.52],[6.59,7.18],[10.55,10.91],[11.76,12.35],[14.27,14.75],[18.56,19.08],[22.25,22.71],[25.64,26.13],[29.99,30.42]]],"cbeb3fdf4a000054":[79.49,[[2.82,3.48],[12.5,12.86],[15.68,16.24],[24.31,24.98],[25.49,26.19],[29.02,29.62],[31.05,31.66],[38.76,39.43],[41.28,41.57],[42.37,42.69],[46.25,46.83],[53.72,54.2],[55.96,56.23],[57.62,58.11],[58.98,59.59],[60.56,61.03],[62.87,63.51],[69.42,70.11],[71.75,72.2],[77.29,77.82]]],"8f72934242abc38e":[60.03,[[2.36,3],[6.12,6.67],[10.63,11.08],[12.33,12.62],[16.45,16.78],[17.87,18.43],[20.8,21.33],[26.29,26.75],[33.73,34.23],[36.61,37.15],[40.72,41.19],[47.34,47.67],[50.86,51.32],[56.38,56.75]]],"ad19af880b3a3381":[41.56,[[2.73,3.28],[5.73,6.01],[9.06,9.32],[10.8,11.28],[13.7,14.02],[17.07,17.52],[21.2,21.52],[23.68,24.13],[26.79,27.19],[30.86,31.27],[35.37,35.81],[36.6,36.9],[38.42,38.77]]],"843506bcdd9037da":[53.39,[[3.74,4.42],[9.36,10.07],[13.97,14.56],[16.57,17.01],[18.87,19.78],[21.68,22.19],[26.3,26.61],[28.74,29.03],[30.73,31.31],[32.82,33.45],[35.69,36.21],[41.58,41.97],[43.69,43.98],[45.22,45.79],[50.86,51.39]]]}},"Drie huwelijken in Diestedde":{"vanaf":"G16","rijen":[{"id":"G17","jaar":"1766","naam":"Elisabeth Feldhaus","rol":"eerste vrouw","leven":"mogelijk gedoopt 1766 · † 1808","zij":0,"gen":0,"erbij":[["dood","† 19 december 1808 in het kraambed"]]},{"id":"G16","jaar":"1798","naam":"Johann Hermann Eustergerling","rol":"trouwt drie keer; vader van Hermanus","leven":"mogelijk gedoopt 1766 · † 1830","zij":0,"gen":0,"erbij":[["dag","dagloner in Entrup"]]},{"id":"pr","jaar":"1803","naam":"Het prinsbisdom komt aan Pruisen","g":1,"stil":0,"lijn":"z"},{"id":"G8","jaar":"1806","naam":"Hermanus","rol":"zoon van Johann Hermann en Elisabeth","leven":"gedoopt 1806 · † 1864","zij":0,"gen":0,"erbij":[],"lijn":"z"},{"id":"berg","jaar":"1808","naam":"Groothertogdom Berg, onder Franse invloed","g":1,"stil":0,"lijn":"z"},{"id":"hag","jaar":"1809","naam":"Elisabeth Hagenreick","rol":"tweede vrouw","leven":"† april 1815","zij":1,"gen":0,"erbij":[],"lijn":"z"},{"id":"terug","jaar":"1813","naam":"De Pruisen komen terug","g":1,"stil":0,"lijn":"z"},{"id":"voss","jaar":"1815","naam":"Gertrud Voss","rol":"derde vrouw","leven":"† 11 maart 1832","zij":1,"gen":0,"erbij":[],"lijn":"z"},{"id":"meisjes","jaar":"1821","naam":"Gertrud en haar halfzusje","rol":"zus en halfzusje van Hermanus","leven":"sterven binnen negen dagen","zij":1,"gen":0,"erbij":[],"lijn":"z"},{"id":"tk","k":1,"naam":"De lijn naar nu","auto":1,"lijn":"z"},{"id":"G4","jaar":"1860","naam":"Adrianus Geerlings","rol":"zoon van Hermanus Geerlings","leven":"geboren 1860 · † 1948","gen":0,"erbij":[],"auto":1,"lijn":"z"},{"id":"G2","jaar":"1901","naam":"Petrus Josephus Geerlings","rol":"zoon van Adrianus Geerlings","leven":"geboren 1901 · † 1976","gen":0,"erbij":[],"auto":1,"lijn":"z"}],"momenten":[[0,"6 februari 1798","G16"],[0,"Elisabeth Feldhaus","G17"],[0,"Gertrud","G8"],[0,"In 1803","pr"],[0,"In 1808","berg"],[0,"1813","terug"],[1,"19 december 1808","G17.dood"],[1,"Hermanus","G8"],[1,"Elisabeth Hagenreick","hag"],[1,"Gertrud Voss","voss"],[1,"Tagelöhner","G16.dag"],[2,"In mei 1821","meisjes"],[2,"Hermanus, vijftien jaar","G8"],[2,"26 maart 1830","G16"],[2,"11 maart 1832","voss"]],"klok":{"62822b946407732f":[78.52,[[2.93,3.18],[7.74,8.29],[10.61,11.3],[13.82,14.28],[16.12,16.42],[17.07,17.44],[18.34,18.62],[19.77,20.47],[23.27,23.82],[28.34,28.66],[30.35,30.83],[34.74,34.99],[36.24,36.58],[38.13,38.67],[40.85,41.36],[45.3,45.79],[51.96,52.6],[55.04,55.55],[58.35,58.6],[60.11,60.6],[64.39,64.73],[66.37,66.67],[68.23,68.8],[71.81,72.42]]],"9833462915cab36c":[38.35,[[2.58,3.12],[7.59,8.26],[10.16,10.83],[13.31,13.91],[15.36,15.89],[20.74,21.4],[23.87,24.24],[27.88,28.42],[31.51,31.88],[32.62,32.9],[33.98,34.41]]],"3cf3fca3a5431804":[96.37,[[2.33,2.86],[10.48,11.06],[17.89,18.59],[24.11,24.75],[27.89,28.68],[31.18,31.65],[32.26,32.67],[33.64,33.93],[35.13,36.09],[38.35,38.63],[39.41,40.08],[43.98,44.71],[46.25,46.74],[50.01,50.47],[52.59,52.91],[54.51,54.91],[56.86,57.51],[60.7,61.35],[62.45,62.76],[65.35,66.02],[67.41,67.72],[68.96,69.46],[71.84,72.36],[76.01,76.48],[79.47,80.19],[83.67,83.94],[85.14,85.45],[85.94,86.2],[87.18,87.62],[89.97,90.47],[91.93,92.55]]]}},"Twee grootmoeders in het gasthuis":{"vanaf":"G15","rijen":[{"id":"G82","jaar":"1741","naam":"Jan Eering","rol":"waarschijnlijk de broodbakker in Wassenaar","leven":"† vóór maart 1772","zij":0,"gen":0,"erbij":[]},{"id":"G104","jaar":"1741","naam":"Claasje Bouwman","rol":"vrouw van Jan, moeder van Jannetje","leven":"haar verklaring: 1767","zij":0,"gen":0,"erbij":[]},{"id":"G63","jaar":"1751","naam":"Jannetje Eering","rol":"dochter van Jan en Claasje","leven":"waarschijnlijk gedoopt 1751 · † 1838","zij":0,"gen":0,"erbij":[["kees","getrouwd met Cornelis Mooijekind"],["gast","† 23 april 1838 in het gasthuis"]],"lijn":"z"},{"id":"G76","jaar":"1764","naam":"Huibertje van Stijn","rol":"dochter van Evert van Stijn","leven":"geboren ca. 1764 · † 1838","zij":0,"gen":0,"erbij":[["gast","† 20 februari 1838 in het gasthuis"]]},{"id":"g17954","jaar":"1795","naam":"De Franse tijd begint","g":1,"stil":1},{"id":"G14","jaar":"1827","naam":"Pieter van Duin","rol":"kleinzoon van Huibertje","leven":"geboren ca. 1827 · † 1884","zij":0,"gen":0,"erbij":[]},{"id":"G15","jaar":"1828","naam":"Willemina Mooijekind","rol":"kleindochter van Jannetje","leven":"geboren 1828 · † 1879","zij":0,"gen":0,"erbij":[["trouw","1854: trouwt Pieter van Duin"]]},{"id":"tk","k":1,"naam":"De lijn naar nu","auto":1,"lijn":"z"},{"id":"G7","jaar":"1862","naam":"Wilhelmina van Duin","rol":"dochter van Willemina Johanna Mooijekind","leven":"geboren 1862 · † 1940","gen":0,"erbij":[],"auto":1,"lijn":"z"},{"id":"G3","jaar":"1904","naam":"Anna van den Berg","rol":"dochter van Wilhelmina van Duin","leven":"geboren 1904 · † 1960","gen":0,"erbij":[],"auto":1,"lijn":"z"}],"momenten":[[0,"Huibertje van Stijn","G76"],[0,"20 februari","G76.gast"],[0,"Jannetje Eering","G63"],[0,"23 april","G63.gast"],[0,"Cornelis Mooijekind","G63.kees"],[0,"Pieter van Duin","G14"],[0,"Willemina Mooijekind","G15"],[0,"In 1854","G15.trouw"],[1,"Jan Eering","G82"],[1,"Claasje Bouwman","G104"],[1,"In 1786","G63"],[2,"Huibertje en Jannetje","G63"]],"klok":{"d809fb7602ee9a8c":[43.73,[[6.3,6.74],[8.11,9.08],[11.64,11.95],[13.06,13.53],[16.77,17.58],[21.34,21.8],[26.9,27.52],[29.37,29.87],[31.43,32.09],[34.61,35.1],[37.24,37.76],[40.18,40.92]]],"5b0a0338c9703179":[66.43,[[2.33,2.91],[6.38,6.91],[16.11,16.42],[18.12,18.74],[21.69,22],[24.51,24.86],[26.45,26.86],[28.08,28.52],[31.98,32.45],[35.19,35.55],[36.89,37.56],[39.07,39.54],[43.15,43.46],[44.62,45.02],[46.81,47.32],[49.03,49.52],[53.74,54.17],[56.72,56.98],[59.99,60.27],[61.42,61.87],[63.75,64.16]]],"1f53e24cd588a27e":[33.57,[[6.46,7.14],[11.29,11.87],[13.13,13.62],[15.28,15.88],[18,18.57],[21.41,21.75],[24.29,24.89],[25.41,26.02],[28.73,29.23]]]}},"Een jongman uit Kleefsland":{"vanaf":"G18","rijen":[{"id":"G98","jaar":"1743","naam":"Celis Weijers","rol":"‘jongman van Emmerik’","leven":"† waarschijnlijk vóór 1780","zij":0,"gen":0,"erbij":[["naam","ook Wesselius of Seles"]]},{"id":"G99","jaar":"1743","naam":"Maartje van de Velde","rol":"bruid van Celis, uit Noordwijkerhout","leven":"","zij":0,"gen":0,"erbij":[]},{"id":"marijtje","jaar":"1744","naam":"Marijtje","rol":"oudste dochter van Celis en Maartje","leven":"","zij":1,"gen":0,"erbij":[],"lijn":"z"},{"id":"G36","jaar":"1745","naam":"Maarten Weijers","rol":"zoon van Celis en Maartje","leven":"geboren 1745 · † 1821","zij":0,"gen":0,"erbij":[["kind","elf kinderen"]],"lijn":"z"},{"id":"G37","jaar":"1796","naam":"Antje van Roon","rol":"eerste vrouw van Maarten","leven":"† vóór maart 1796","zij":0,"gen":0,"erbij":[]},{"id":"G18","jaar":"1778","naam":"Piet Weijers","rol":"zoon van Maarten en Antje","leven":"geboren ca. 1778 · † 1861","zij":0,"gen":0,"erbij":[["pekel","trouwt Geertruy Pekel"],["jager","waarschijnlijk ‘Piet de Jager’"]],"lijn":"z"},{"id":"bs","jaar":"1811","naam":"Begin van de burgerlijke stand","g":1,"stil":0,"lijn":"z"},{"id":"tk","k":1,"naam":"De lijn naar nu","auto":1,"lijn":"z"},{"id":"G9","jaar":"1818","naam":"Maria Weijers","rol":"dochter van Pieter Weijers","leven":"geboren 1818 · † 1884","gen":0,"erbij":[],"auto":1,"lijn":"z"},{"id":"G4","jaar":"1860","naam":"Adrianus Geerlings","rol":"zoon van Maria Weijers","leven":"geboren 1860 · † 1948","gen":0,"erbij":[],"auto":1,"lijn":"z"},{"id":"G2","jaar":"1901","naam":"Petrus Josephus Geerlings","rol":"zoon van Adrianus Geerlings","leven":"geboren 1901 · † 1976","gen":0,"erbij":[],"auto":1,"lijn":"z"}],"momenten":[[0,"27 mei 1743","G98"],[0,"Celis of Seles","G98.naam"],[0,"Maartje van de Velde","G99"],[1,"Marijtje","marijtje"],[1,"Seles Weijers","G98"],[2,"Zijn zoon Maarten","G36"],[2,"er elf","G36.kind"],[2,"Antje van Roon","G37"],[2,"Piet is 19","G18"],[3,"Geertruy Pekel","G18.pekel"],[3,"burgerlijke stand","bs"],[3,"Piet de Jager","G18.jager"]],"klok":{"19ccfaa4568c6eb7":[27.17,[[5.96,6.66],[8.98,9.31],[11.43,11.96],[15.07,15.63],[21.01,21.58],[23.1,23.57],[25.24,25.53]]],"bc3b350d26af9855":[30.28,[[2.74,3.23],[5.71,6.26],[11.6,12.12],[14.36,14.85],[15.85,16.4],[21.52,21.9],[23.91,24.43],[28.15,28.64]]],"4a59c7786c755aee":[29.23,[[5.49,6.1],[9.81,10.38],[17.66,18.18],[19.93,20.35],[21.43,21.88],[23.88,24.47],[25.03,25.53]]],"f0b461b72095a6e0":[42.37,[[2.01,2.5],[3.53,3.79],[6.31,6.6],[10.2,10.58],[14.38,15.02],[20.09,20.35],[22.2,22.64],[24.03,24.5],[27.94,28.5],[33.29,33.65],[34.86,35.36],[36.82,37.3],[40.56,40.88]]],"b26403ef48451415":[12.04,[[1.08,1.69],[5.46,6.03],[10.22,10.76]]]}},"Hermanus trekt naar Holland":{"vanaf":"G8","rijen":[{"id":"G16","jaar":"1798","naam":"Herman Eustergerling","rol":"vader van Hermanus","leven":"mogelijk gedoopt 1766 · † 1830","zij":0,"gen":0,"erbij":[]},{"id":"G8","jaar":"1806","naam":"Hermanus","rol":"geboren in Düllo als Johann Hermann","leven":"later Geerlings · geboren 1806 · † 1864","zij":0,"gen":0,"erbij":[["stief","moeder † 1808, vader † 1830"],["werk","1847: landbouwer in Noordwijkerhout"],["dood","† 20 januari 1864"]],"lijn":"z"},{"id":"horig","jaar":"1808","naam":"Horigheid afgeschaft in Berg","g":1,"stil":0},{"id":"telling","jaar":"1829","naam":"Volkstelling: Hermanus staat er nog niet in","g":1,"stil":0},{"id":"aard","jaar":"1845","naam":"Aardappelziekte","g":1,"stil":0},{"id":"G9","jaar":"1847","naam":"Maria Weijers","rol":"trouwt in 1847 met Hermanus","leven":"geboren 1818 · † 1884","zij":0,"gen":0,"erbij":[["vader","dochter van Piet Weijers"]]},{"id":"eliz","jaar":"1848","naam":"Elizabeth Maria","rol":"eerste dochter","leven":"1848–1873","zij":1,"gen":0,"erbij":[],"lijn":"z"},{"id":"zes","jaar":"1860","naam":"Nog zes kinderen","rol":"onder wie Adrianus (1860), onze voorvader","leven":"","zij":1,"gen":0,"erbij":[],"lijn":"z"},{"id":"tk","k":1,"naam":"De lijn naar nu","auto":1,"lijn":"z"},{"id":"G4","jaar":"1860","naam":"Adrianus Geerlings","rol":"zoon van Hermanus Geerlings","leven":"geboren 1860 · † 1948","gen":0,"erbij":[],"auto":1,"lijn":"z"},{"id":"G2","jaar":"1901","naam":"Petrus Josephus Geerlings","rol":"zoon van Adrianus Geerlings","leven":"geboren 1901 · † 1976","gen":0,"erbij":[],"auto":1,"lijn":"z"}],"momenten":[[0,"8 maart 1806","G8"],[0,"december 1808","horig"],[0,"Herman Eustergerling","G16"],[0,"zijn moeder sterft","G8.stief"],[1,"van 1829","telling"],[2,"Sinds 1845","aard"],[2,"landbouwer","G8.werk"],[3,"Maria Weijers","G9"],[3,"Piet Weijers","G9.vader"],[4,"Latijns doopattest","G8"],[5,"Elizabeth Maria","eliz"],[5,"nog zes kinderen","zes"],[7,"20 januari 1864","G8.dood"],[7,"juli 1873","eliz"]],"klok":{"e08797677c645b57":[59.64,[[3.46,3.94],[7.25,8],[12.61,13.32],[15.83,16.49],[18.52,18.99],[19.58,19.84],[20.92,21.48],[24.07,24.44],[25.29,25.77],[26.28,26.61],[27.82,28.42],[32.14,32.6],[34.59,34.87],[39.15,39.51],[40.9,41.47],[44.27,44.68],[46.45,47.39],[51.04,51.5],[53.53,53.94],[56.75,57.22]]],"81512997c88cd7a1":[29,[[2.19,2.78],[5.39,5.82],[8.65,9.08],[11.86,12.44],[13.9,14.5],[15.59,16.08],[17.22,17.64],[22.51,22.96],[26.07,26.44]]],"7e3c5f1420546c54":[27.32,[[3.15,3.46],[4.29,4.93],[8.54,8.98],[13.96,14.36],[17.02,17.5],[21.61,22.4],[24.24,24.5],[25.11,25.38]]],"516c8ac51d955cd0":[26.36,[[6.12,6.44],[7.3,7.63],[8.71,9.49],[12.07,12.41],[15.69,16.37],[18.5,19.1],[21.12,21.45],[22.21,22.65],[23.4,24.01]]],"a11e68e6a19d16c5":[44.67,[[3.23,3.69],[6.36,6.8],[8.72,9.13],[13.65,14.12],[18.35,18.75],[21.35,21.97],[24.76,25.56],[27.52,27.93],[32.9,33.27],[35.96,36.4],[41.11,41.64]]],"392d40929ebacbd7":[24.92,[[5.52,6.29],[7.84,8.12],[9.82,10.38],[14.17,15.09],[17.57,18.17],[20.49,20.75],[21.53,21.8]]],"41b53e9ddc18466f":[24.92,[[2.71,3.16],[9.05,9.52],[12.18,12.81],[17.77,18.03],[18.87,19.23],[21.59,22.01]]],"edb2aad486ff4b42":[36.44,[[3.58,3.98],[5.45,6.09],[8.76,9.17],[12.35,12.91],[18.29,18.82],[23.21,23.7],[25.72,26.42],[30.2,30.7],[33.39,33.82]]],"39abdcbc361f1178":[17.87,[[3.1,3.63],[5.63,6],[7.57,7.96],[12.05,12.69],[15.75,16.25]]]}},"Drie keer Jasper":{"vanaf":"G10","rijen":[{"id":"G21","jaar":"1793","naam":"Elisabeth Windmeijer","rol":"moeder van Petrus","leven":"gedoopt 1793 · † 1862","zij":0,"gen":0,"erbij":[]},{"id":"tante","jaar":"1800","naam":"Adriana Windmeijer","rol":"tante van Petrus","leven":"† 1881","zij":1,"gen":0,"erbij":[]},{"id":"djk","jaar":"1807","naam":"Cornelia Dijkman","rol":"grootmoeder van moeder Cornelia","leven":"† 1807, 33 jaar","zij":1,"gen":0,"erbij":[]},{"id":"G20","jaar":"1780","naam":"Theodorus Berkhout","rol":"vader van Petrus; arbeider uit Leiden","leven":"gedoopt 1780 · † 1864","zij":0,"gen":0,"erbij":[]},{"id":"G10","jaar":"1831","naam":"Petrus Berkhout","rol":"zoon van Theodorus en Elisabeth; metselaar","leven":"geboren 1831 · † 1914","zij":0,"gen":0,"erbij":[],"lijn":"z"},{"id":"G11","jaar":"1834","naam":"Cornelia van Haastert","rol":"vrouw van Petrus","leven":"geboren waarschijnlijk 1834 · † 1904","zij":0,"gen":0,"erbij":[]},{"id":"j1","jaar":"1865","naam":"Jaspert","rol":"zoon van Petrus en Cornelia","leven":"leeft zeven weken","zij":1,"gen":0,"erbij":[],"lijn":"z"},{"id":"j2","jaar":"1866","naam":"Jasper","rol":"de tweede","leven":"† mei 1866","zij":1,"gen":0,"erbij":[],"lijn":"z"},{"id":"j3","jaar":"1867","naam":"Jasper","rol":"de derde","leven":"† juli 1867","zij":1,"gen":0,"erbij":[],"lijn":"z"},{"id":"meisjes","jaar":"1869","naam":"Theodora en Elizabeth","rol":"twee dochtertjes","leven":"† 1869 en 1870","zij":1,"gen":0,"erbij":[],"lijn":"z"},{"id":"tk","k":1,"naam":"De lijn naar nu","auto":1,"lijn":"z"},{"id":"G5","jaar":"1860","naam":"Elisabetha Berkhout","rol":"dochter van Petrus Berkhout","leven":"geboren 1860 · † 1933","gen":0,"erbij":[],"auto":1,"lijn":"z"},{"id":"G2","jaar":"1901","naam":"Petrus Josephus Geerlings","rol":"zoon van Elisabetha Berkhout","leven":"geboren 1901 · † 1976","gen":0,"erbij":[],"auto":1,"lijn":"z"}],"momenten":[[0,"2 februari 1865","j1"],[0,"18 januari 1866","j2"],[0,"14 mei 1867","j3"],[0,"Petrus Berkhout","G10"],[1,"Cornelia van Haastert","G11"],[1,"Cornelia Dijkman","djk"],[2,"Theodora","meisjes"],[3,"Petrus is in 1831","G10"],[3,"Zijn vader Theodorus","G20"],[3,"Elisabeth Windmeijer","G21"],[3,"Adriana Windmeijer","tante"]],"klok":{"7d80cbc7a57d1368":[29.65,[[6.21,6.83],[8.19,8.9],[13.02,13.54],[14.54,15.16],[19.21,19.64],[20.81,21.66],[27.06,27.6]]],"8ad7799f166f8826":[24.69,[[3.49,4.04],[5.68,6.28],[13.93,14.31],[16.98,17.52],[18.04,18.8],[22.5,22.84]]],"b101601230501ef7":[29.81,[[1.96,2.41],[3.73,4.45],[9.4,10.04],[14.89,15.35],[16.63,17.1],[18.71,19.36],[23.43,24.02],[25.23,25.68],[27.31,27.57]]],"c44f9ac37559af5d":[47.49,[[3.58,4.16],[7.12,7.61],[9.31,9.6],[11.07,11.57],[15.05,15.31],[18.44,18.93],[21.67,22.08],[26.23,26.78],[30.54,30.99],[35.5,35.8],[38.01,38.4],[40.61,41.06],[43.65,44.12],[44.69,45.12]]],"4d56b275201f89e5":[5.64,[[1.1,1.77],[3.23,3.77]]]}},"Tuinders in de Bollenstreek":{"vanaf":"G4","rijen":[{"id":"G8","jaar":"1806","naam":"Hermanus Geerlings","rol":"vader van Adrianus","leven":"geboren 1806 · † 1864","zij":0,"gen":0,"erbij":[]},{"id":"G4","jaar":"1860","naam":"Adrianus Geerlings","rol":"zoon van Hermanus; tuinder","leven":"geboren 1860 · † 1948","zij":0,"gen":0,"erbij":[["anna","1884: trouwt Anna van Moorsel († 1885)"],["maria","dochter Maria (1885), wordt 24"],["kind","veertien kinderen met Elisabetha"],["fail","1903: failliet, hetzelfde jaar geschikt"]],"lijn":"z"},{"id":"crisis","jaar":"1878","naam":"Landbouwcrisis (tot 1895)","g":1,"stil":0},{"id":"G5","jaar":"1885","naam":"Elisabetha Berkhout","rol":"trouwt in 1885 met Adrianus","leven":"geboren 1860 · † 1933","zij":0,"gen":0,"erbij":[]},{"id":"bol","jaar":"1890","naam":"Eerste grond voor bollen","g":1,"stil":0,"lijn":"z"},{"id":"G2","jaar":"1901","naam":"Petrus Josephus","rol":"jongste zoon van Adrianus en Elisabetha","leven":"geboren 1901 · † 1976","zij":0,"gen":0,"erbij":[],"lijn":"z"}],"momenten":[[0,"31 juli 1903","G4.fail"],[0,"Adrianus Geerlings","G4"],[1,"8 maart 1860","G4"],[1,"Hermanus","G8"],[2,"landbouwcrisis","crisis"],[3,"Anna van Moorsel","G4.anna"],[3,"dochter Maria","G4.maria"],[3,"Elisabetha Berkhout","G5"],[4,"Rond 1890","bol"],[5,"veertien kinderen","G4.kind"],[5,"Petrus Josephus","G2"],[6,"Elisabetha sterft in 1933","G5"],[6,"27 februari 1948","G4"]],"klok":{"c05b5df926809268":[26.04,[[4.74,5.39],[6.53,7.05],[11.22,11.83],[14.2,14.78],[19.74,20.68],[22.47,23.07]]],"34a6272253b2246e":[15.88,[[4.59,5],[6.98,7.38],[9.41,10.08],[11.97,12.47]]],"04bc87ed41f0ebdb":[26.83,[[3.64,4.27],[12.19,12.77],[14.04,15.01],[20.46,21.07],[23.86,24.46]]],"3577e777b292ded6":[47.49,[[6.17,6.84],[9.96,10.23],[11.05,11.36],[13.78,14.47],[16.04,17.09],[21.07,21.33],[24.07,24.61],[26.94,27.59],[32.42,32.7],[34.02,34.54],[41.23,41.48],[42.92,43.46]]],"06b3ea6e283e9a1e":[29,[[1.95,2.49],[7.84,8.33],[11.17,11.74],[16.59,17.13],[20.55,21.06],[22.8,23.29],[24.91,25.46]]],"69b121e1dad9cb58":[50.99,[[2.99,3.33],[4.99,5.7],[8.37,8.9],[10.44,11.02],[12.67,13.19],[16.17,16.68],[18.47,18.84],[20.21,20.64],[22,22.37],[23.08,23.37],[24.95,25.35],[30.21,30.51],[31.8,32.36],[36.49,36.98],[39.68,40.38],[48.53,49.08]]],"2dc8e935a9a91ce2":[25.73,[[3.48,4.1],[6.38,6.81],[10.58,10.84],[11.66,11.92],[13.32,13.89],[16.9,17.62],[21.52,22.02]]]}},"Het café aan de Ruigenhoek":{"vanaf":"G4","rijen":[{"id":"G8","jaar":"1806","naam":"Hermanus Geerlings","rol":"vader van Gijs en Arie","leven":"geboren 1806 · † 1864","zij":0,"gen":0,"erbij":[]},{"id":"gijs","jaar":"1857","naam":"Gijs Geerlings","rol":"zoon van Hermanus; begon het café","leven":"1857–1947","zij":1,"gen":0,"erbij":[["neel","vrouw: Neeltje Koster, veertien kinderen"]],"lijn":"z"},{"id":"G4","jaar":"1860","naam":"Adrianus (Arie)","rol":"jongere broer van Gijs; onze voorvader","leven":"geboren 1860 · † 1948","zij":0,"gen":0,"erbij":[],"lijn":"z"},{"id":"jaap","jaar":"1912","naam":"Jaap","rol":"zoon van Gijs","leven":"„J. Geerlings”: vrijwel zeker Jaap","zij":1,"gen":0,"erbij":[],"lijn":"z"},{"id":"gerrit","jaar":"1919","naam":"Gerrit","rol":"broer van Jaap, achter de tap (aanname)","leven":"","zij":1,"gen":0,"erbij":[],"lijn":"z"},{"id":"bus","jaar":"1934","naam":"Busongeluk voor de deur","g":1,"stil":0,"lijn":"z"},{"id":"oorlog","jaar":"1940","naam":"Tweede Wereldoorlog","g":1,"stil":0,"lijn":"z"},{"id":"jan","jaar":"1948","naam":"Jan en Bets","rol":"Jan is een zoon van Jaap; Café De Ruigenhoek","leven":"Jan 1923–1997 · Bets 1926–2009","zij":1,"gen":0,"erbij":[],"lijn":"z"},{"id":"tk","k":1,"naam":"De lijn naar nu","auto":1,"lijn":"z"},{"id":"G2","jaar":"1901","naam":"Petrus Josephus Geerlings","rol":"zoon van Adrianus Geerlings","leven":"geboren 1901 · † 1976","gen":0,"erbij":[],"auto":1,"lijn":"z"}],"momenten":[[0,"Gijs Geerlings","gijs"],[0,"Arie Geerlings","G4"],[1,"Neeltje Koster","gijs.neel"],[2,"zoon Jaap","jaap"],[3,"broer Gerrit","gerrit"],[4,"17 september 1934","bus"],[5,"In de oorlog","oorlog"],[5,"5 april 1947","gijs"],[6,"Jan Geerlings","jan"]],"appMomenten":[[0,"Gijs Geerlings","gijs"],[0,"Arie Geerlings","G4"],[2,"Neeltje Koster","gijs.neel"],[6,"zoon Jaap","jaap"],[8,"broer Gerrit","gerrit"],[16,"17 september 1934","bus"],[20,"voor de oorlog","oorlog"],[21,"5 april 1947","gijs"],[23,"Jan Geerlings","jan"]],"klok":{"788f0128ed6c88c3":[19.72,[[4.43,4.77],[6.65,7.32],[9.46,10.06],[11.91,12.17]]],"41d2fdb02c149ac1":[29.39,[[7.04,7.71],[10.12,10.58],[13.64,14.41],[15.97,16.54],[18.15,18.43],[21.32,22.02],[25.84,26.24]]],"7e41bb9fd90b4e3c":[29.07,[[8.71,9.38],[13.01,13.76],[16.32,16.87],[21.33,21.84],[26.44,26.76]]],"de55985cc3d14649":[29.07,[[3.19,3.91],[6.91,7.18],[8.64,9.23],[10.42,10.92],[12.08,12.7],[17.89,18.18],[19.14,19.67],[23.42,24.04]]],"d99c9c47c66309ae":[34.59,[[8.54,9],[11.24,12.03],[15.07,15.56],[17.13,17.46],[20.97,21.72],[26.14,26.42],[28.01,28.66],[30.06,30.33],[31.26,31.85]]],"907b881ebf26ddd0":[27.17,[[2.46,2.98],[10.71,11.42],[15.41,16.02],[18.44,19.06],[21.34,21.92],[25.1,25.49]]],"5fd06ea58e2b92eb":[34.35,[[3.77,4.04],[8.88,9.14],[10.69,11],[13.67,14.45],[16.66,17.22],[21.05,21.61],[23.85,24.37],[31.33,31.91]]],"cc09d5868fcddb3c":[34.04,[[1.47,2.02],[4.42,5.04],[7.61,8.25],[13.82,14.22],[14.95,15.7],[16.17,16.76],[19.44,19.95],[21.63,22.07],[23.75,24.18],[28.47,28.9],[31.63,31.91]]]}},"Een groot gezin, op het land en op het water":{"rijen":[{"id":"G6","jaar":"1859","naam":"Petrus van den Berg","rol":"vader van Anna; bloemistknecht","leven":"geboren 1859 · † 1944","zij":0,"gen":0,"erbij":[]},{"id":"G2","jaar":"1901","naam":"Petrus Josephus Geerlings","rol":"landarbeider, schipper, marktkoopman","leven":"geboren 1901 · † 1976","zij":0,"gen":0,"erbij":[]},{"id":"G3","jaar":"1904","naam":"Anna van den Berg","rol":"dochter van Petrus van den Berg","leven":"geboren 1904 · † 1960","zij":0,"gen":0,"erbij":[["trouw","10 juni 1925: trouwt Petrus Josephus"],["kind","minstens dertien kinderen"]]},{"id":"krach","jaar":"1929","naam":"Beurskrach, crisisjaren","g":1,"stil":0,"lijn":"z"},{"id":"jong","jaar":"1932","naam":"Drie jonge kinderen","rol":"† 1932, 1936 en 1937","leven":"","zij":1,"gen":0,"erbij":[],"lijn":"z"},{"id":"G1","jaar":"1937","naam":"Wilhelmus","rol":"zoon van Petrus Josephus en Anna","leven":"geboren 1937 · † 2022","zij":0,"gen":0,"erbij":[],"lijn":"z"},{"id":"uit","jaar":"1939","naam":"De oorlog breekt uit","g":1,"stil":0},{"id":"honger","jaar":"1944","naam":"Hongerwinter","g":1,"stil":0}],"momenten":[[0,"P.J. Geerlings","G2"],[1,"winter van 1944","honger"],[1,"Petrus Josephus en Anna","G2"],[2,"Anna van den Berg","G3"],[2,"10 juni 1925","G3.trouw"],[2,"Petrus van den Berg","G6"],[3,"dertien kinderen","G3.kind"],[3,"beurskrach","krach"],[3,"oorlog uitbreekt","uit"],[4,"Drie kinderen","jong"],[4,"Wilhelmus.","G1"],[5,"Anna sterft in 1960","G3"],[5,"Petrus Josephus overleeft","G2"]],"klok":{"1a539e7fc8f43990":[19.8,[[8.53,9.1],[10.32,10.75],[13.27,13.87],[14.48,14.83],[16.83,17.32]]],"dc223269c3b135f0":[42.45,[[3.43,3.92],[6.05,6.91],[10.63,10.94],[12.97,13.75],[20.15,20.58],[22.39,22.91],[25.23,25.55],[27.43,28.13],[30.62,31.06],[33.73,34.3],[34.46,34.72],[38.94,39.59],[41.15,41.43]]],"4780f4f5105e75ce":[16.67,[[2.07,2.65],[9.1,9.76],[12.75,13.3]]],"45247ca69f97edb7":[49.01,[[2.12,2.65],[6.37,6.65],[7.73,8.31],[9.35,9.89],[12.11,12.4],[17.48,18],[19.82,20.28],[23.5,24.04],[25.25,25.67],[30.3,30.83],[36.08,36.36],[38.04,38.51],[41.78,42.19],[46.04,46.52]]],"f078f4ce044cae45":[29.23,[[1.53,2.2],[6.68,7.3],[11.32,11.88],[16.33,16.71],[17.53,18.35],[23.68,24.24],[27.91,28.29]]],"ec04f92183d8307e":[51.96,[[4.17,4.48],[8.45,8.98],[11.48,11.74],[12.6,13.64],[16.28,16.57],[17.87,18.39],[18.39,18.67],[21.32,22.14],[26.01,26.45],[29.42,30.04],[33.24,33.84],[41.19,42.01],[42.95,43.23],[44.43,44.85],[45.72,46.01],[46.81,47.27],[48.93,49.48]]]}},"Naar Zeeland":{"rijen":[{"id":"G8","jaar":"1806","naam":"Hermanus","rol":"de man die naar Holland trok","leven":"overgrootvader van Wilhelmus · geboren 1806 · † 1864","zij":0,"gen":0,"erbij":[]},{"id":"G2","jaar":"1901","naam":"Petrus Josephus","rol":"vader van Wilhelmus","leven":"geboren 1901 · † 1976","zij":0,"gen":0,"erbij":[]},{"id":"G1","jaar":"1937","naam":"Wilhelmus Geerlings","rol":"zoon van Petrus Josephus","leven":"geboren 1937 · † 2022","zij":0,"gen":0,"erbij":[["hoorn","trouwde in Hoorn"],["souburg","woonde in Oost-Souburg"],["goes","† 2022 in Goes"]],"lijn":"z"}],"momenten":[[0,"9 april 1937","G1"],[0,"In dat gezin","G2"],[0,"in Hoorn","G1.hoorn"],[0,"Oost-Souburg","G1.souburg"],[0,"in 2022","G1.goes"],[0,"Hermanus","G8"]],"klok":{"92a764e015c76b92":[41.17,[[5.04,5.54],[6.48,6.85],[7.61,8.27],[10.82,11.35],[16.65,17.41],[19.43,19.89],[25.2,25.8],[28.54,28.95],[30.15,30.62],[31.3,31.55],[32.3,32.71],[34.18,34.44],[35.69,36.29]]]}}}; // app-vorm.py vult dit met tijdlijn-<kant>.json

/** Het kaartje bij een verhaal. */
function kaartje(namen) {
  const hier = namen.filter((x) => PLACES[x]);
  if (!hier.length) return "";
  const la = hier.map((x) => PLACES[x][0]);
  const lo = hier.map((x) => PLACES[x][1]);
  const cy = (Math.min(...la) + Math.max(...la)) / 2;
  const cx = (Math.min(...lo) + Math.max(...lo)) / 2;
  const k = Math.cos(cy * Math.PI / 180);
  let hoog = Math.max((Math.max(...la) - Math.min(...la)) / 2 + 0.2, 0.7);
  let breed = Math.max((Math.max(...lo) - Math.min(...lo)) / 2 + 0.35, 1.1);
  if (breed * k < hoog * 1.25) breed = hoog * 1.25 / k;
  if (hoog < breed * k * 0.62) hoog = breed * k * 0.62;
  const mx = Math.min(Math.max(cx, 2.85 + breed), 9.15 - breed);
  const my = Math.min(Math.max(cy, 50.65 + hoog), 53.75 - hoog);
  const W = 420;
  const { X, Y, H, svg } = ondergrond(my - hoog, mx - breed, my + hoog, mx + breed, W);
  const bezet = [];
  const namenOpKaart = hier.map((x) => {
    const px = X(PLACES[x][1]);
    const py = Y(PLACES[x][0]);
    const lang = x.length * 9 + 4;
    const keuzes = [6, -10, 22, -26, 38, -42].flatMap((dy) => [1, -1].map((kantje) => [px + 11 * kantje, py + dy, kantje > 0 ? "start" : "end"]));
    const vrij = ([tx, ty, a]) => { const x0 = a === "start" ? tx : tx - lang; return x0 > 2 && x0 + lang < W - 2 && !bezet.some((b) => x0 < b[2] && x0 + lang > b[0] && ty - 14 < b[3] && ty > b[1]); };
    const o = keuzes.find(vrij) ?? keuzes[0];
    const x0 = o[2] === "start" ? o[0] : o[0] - lang;
    bezet.push([x0, o[1] - 14, x0 + lang, o[1]]);
    return `<circle class="stip aan" cx="${px}" cy="${py}" r="7"/><text x="${o[0]}" y="${o[1]}" text-anchor="${o[2]}">${esc(x)}</text>`;
  }).join("");
  const lijn = hier.length > 1 ? `<path class="route" d="M${hier.map((x) => `${X(PLACES[x][1])},${Y(PLACES[x][0])}`).join("L")}"/>` : "";
  return `<svg class="kaartje" viewBox="0 0 ${W} ${H}" role="img" aria-label="Kaartje: ${esc(hier.join(", "))}">${svg}${lijn}${namenOpKaart}</svg>`;
}

let streek = 0;
function tekenKaart(alles) {
  let [z, w, n, o] = REGIONS[streek][1] ?? [];
  if (z === undefined) {
    const la = [...alles.keys()].map((x) => PLACES[x][0]);
    const lo = [...alles.keys()].map((x) => PLACES[x][1]);
    [z, n, w, o] = [Math.min(...la) - 0.18, Math.max(...la) + 0.18, Math.min(...lo) - 0.3, Math.max(...lo) + 0.6];
  }
  const nodig = ((n - z) * 1.02) / Math.cos(((z + n) / 2) * Math.PI / 180);
  if (o - w < nodig) { const c = (o + w) / 2; w = c - nodig / 2; o = c + nodig / 2; }
  const hoogte = ((o - w) * Math.cos(((z + n) / 2) * Math.PI / 180)) * 0.72; // niet te plat, anders zie je de omgeving niet
  if (n - z < hoogte) { const c = Math.min(Math.max((n + z) / 2, 50.65 + hoogte / 2), 53.75 - hoogte / 2); z = c - hoogte / 2; n = c + hoogte / 2; }
  const W = 700;
  const { X, Y, H, svg } = ondergrond(z, w, n, o, W);
  // de stamlijn, van vader op zoon
  const route = [];
  for (let p = kant.begin; p; p = p.va) { const x = plaatsIn(p.ruw.b); if (x && route[0] !== x) route.unshift(x); }
  const eind = plaatsIn((kant.begin.ruw.d ?? "").split(",").slice(1).join(","));
  if (eind && route.at(-1) !== eind) route.push(eind);
  const bezet = [];
  const pinnen = [...alles].filter(([x]) => { const [b, l] = PLACES[x]; return b >= z && b <= n && l >= w && l <= o; })
    .sort((a, b) => (b[0] === stand.plaats) - (a[0] === stand.plaats) || b[1].length - a[1].length).map(([x, wie]) => {
      const cx = X(PLACES[x][1]);
      const cy = Y(PLACES[x][0]);
      const r = 5 + Math.min(wie.length, 14) * 0.7;
      const links = cx > W - 130;
      const breed = x.length * 9;
      const vak = [links ? cx - r - breed : cx - r, cy - 13, links ? cx + r : cx + r + 5 + breed, cy + 9];
      const vrij = bezet.every((b) => vak[2] < b[0] || vak[0] > b[2] || vak[3] < b[1] || vak[1] > b[3]);
      if (vrij) bezet.push(vak);
      return `<g class="pin" data-plaats="${esc(x)}"><circle cx="${cx}" cy="${cy}" r="18" fill="transparent"/><circle class="stip${x === stand.plaats ? " aan" : ""}" cx="${cx}" cy="${cy}" r="${r}"/>${vrij ? `<text x="${links ? cx - r - 5 : cx + r + 5}" y="${cy + 6}" text-anchor="${links ? "end" : "start"}">${esc(x)}</text>` : ""}</g>`;
    }).reverse().join("");
  zoek("#land").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Landkaart met de plaatsen van de familie">${svg}${route.length > 1 ? `<path class="route" d="M${route.map((x) => `${X(PLACES[x][1])},${Y(PLACES[x][0])}`).join("L")}"/>` : ""}${pinnen}</svg>`;
  const perMens = new Map();
  for (const e of alles.get(stand.plaats) ?? []) perMens.set(e.p, [...(perMens.get(e.p) ?? []), e]);
  zoek("#plek").innerHTML = `<h2>${esc(stand.plaats)}</h2>${[...perMens].sort((a, b) => opJaar(a[0], b[0])).map(([p, wat]) => regel(kant, p, wat.sort((a, b) => (a.jaar ?? 0) - (b.jaar ?? 0)).map((e) => `${e.wat}${e.jaar ? ` ${e.jaar}` : ""}`).join(", "))).join("")}`;
  for (const knop of document.querySelectorAll(".plaatsen button")) knop.setAttribute("aria-pressed", String(knop.dataset.plaats === stand.plaats));
  for (const knop of document.querySelectorAll("[data-streek]")) knop.setAttribute("aria-pressed", String(Number(knop.dataset.streek) === streek));
}

// ---- waaier: alle voorouders in een halve cirkel

let kleurVan = "ver";
const VER = ["alleen een naam, of een schatting", "1 van de 4 gevonden", "2 van de 4", "3 van de 4", "alle 4 gevonden"];
function waaier(top, titel, intro) {
  const diep = (p) => (p ? 1 + Math.max(diep(p.va), diep(p.mo)) : 0);
  const G = Math.min(diep(top), 9);
  const plek = { 1: top };
  for (let n = 1; n < 2 ** (G - 1); n++) if (plek[n]) { plek[2 * n] = plek[n].va; plek[2 * n + 1] = plek[n].mo; }
  const R = [0, 72, 140, 205, 275, 345, 395, 435, 468, 495];
  const [cx, cy] = [500, 505];
  const f = (v) => v.toFixed(1);
  const pt = (r, a) => `${f(cx + r * Math.cos(a))},${f(cy + r * Math.sin(a))}`;
  let uit = "";
  for (let g = 1; g <= G; g++) {
    const N = 2 ** (g - 1);
    const [r0, r1] = [R[g - 1], R[g]];
    for (let i = 0; i < N; i++) {
      const p = plek[N + i];
      const a0 = Math.PI + Math.PI * i / N;
      const a1 = Math.PI + Math.PI * (i + 1) / N;
      const am = (a0 + a1) / 2;
      const d = g === 1 ? `M${cx - r1},${cy}A${r1},${r1} 0 0 1 ${cx + r1},${cy}Z` : `M${pt(r1, a0)}A${r1},${r1} 0 0 1 ${pt(r1, a1)}L${pt(r0, a1)}A${r0},${r0} 0 0 0 ${pt(r0, a0)}Z`;
      if (!p) { uit += `<path class="x" d="${d}"><title>Nog niet gevonden</title></path>`; continue; }
      const u = p.levend ? null : uitgezocht(p);
      const kort = p.naam.replace(/\s*\(.*?\)/, "");
      const [eerste, ...rest] = kort.split(" ");
      const x = f(cx + (r0 + r1) / 2 * Math.cos(am));
      const y = f(cy + (r0 + r1) / 2 * Math.sin(am));
      const graad = am * 180 / Math.PI;
      let tekst = "";
      if (g === 1) tekst = `<text x="${cx}" y="${cy - 34}" text-anchor="middle" font-size="15">${esc(eerste)}</text><text x="${cx}" y="${cy - 15}" text-anchor="middle" font-size="15">${esc(rest.join(" "))}</text>`;
      else if (g <= 3) tekst = `<text transform="translate(${x},${y}) rotate(${f(graad + 90)})" text-anchor="middle" font-size="${g === 2 ? 15 : 13}"><tspan x="0" dy="-2">${esc(eerste)}</tspan><tspan x="0" dy="16">${esc(rest.join(" "))}</tspan></text>`;
      else if (g <= 5) tekst = `<text transform="translate(${x},${y}) rotate(${f(graad < 270 ? graad + 180 : graad)})" text-anchor="middle" dy="4" font-size="${g === 4 ? 13 : 12}">${esc(eerste.length > 11 ? `${eerste.slice(0, 10)}…` : eerste)}</text>`;
      const klas = p.levend ? "x" : kleurVan === "ver" ? `v${u.n}` : `h${p.zeker || "w"}`;
      uit += `<a class="fs" href="#/${kant.id}/kaart/${esc(p.id)}"><title>${esc([p.naam, jaren(p), u && `uitgezocht: ${u.n} van de 4`, u && ZEKERHEID[p.zeker || "w"]].filter(Boolean).join(" · "))}</title><path class="${klas}" d="${d}"/>${tekst}</a>`;
    }
  }
  const ringen = [...new Set([2, 3, 4, 5, G])].filter((g) => g <= G).map((g) => `<text class="ring" x="${f(cx + R[g] + 4)}" y="${cy + 17}" text-anchor="end">${g}</text>`).join("");
  return `<h2>${esc(titel)}</h2>${intro ? `<p>${esc(intro)}</p>` : ""}<div class="waaier"><svg viewBox="0 0 1000 530" role="group" aria-label="Waaier van ${G} generaties">${uit}${ringen}<text class="ring" x="${cx}" y="${cy + 20}" text-anchor="middle">generatie</text></svg></div>`;
}
const waaierSleutel = () => (kleurVan === "ver"
  ? VER.map((t, i) => `<li><svg viewBox="0 0 18 18" aria-hidden="true"><rect class="v${i}" width="18" height="18" rx="4"/></svg>${t}</li>`).join("")
  : Object.keys(ZEKERHEID).map((c) => `<li><svg viewBox="0 0 18 18" aria-hidden="true"><rect class="h${c}" width="18" height="18" rx="4"/></svg>${ZEKERHEID[c]}</li>`).join(""));
function tekenWaaiers() {
  zoek("#waaiers").innerHTML = `<div class="stap knoppen"><button type="button" data-kleur="ver" aria-pressed="${kleurVan === "ver"}">Hoe ver uitgezocht</button><button type="button" data-kleur="zeker" aria-pressed="${kleurVan === "zeker"}">Hoe zeker</button></div>
<ul class="sleutel waaier">${waaierSleutel()}</ul>${kleurVan === "ver" ? '<p class="klein">We tellen vier dingen: geboorte of doop, overlijden, beide ouders en een scan van een akte.</p>' : ""}
${waaier(kant.begin, `Vanaf ${kant.begin.naam}`)}${(SIDES[SITE].fans ?? []).map((x) => waaier(op.get(x.root), x.title, x.intro)).join("")}`;
}

/** De generaties, geteld zoals op de rest van de pagina: de ouders van de wortel zijn generatie 1. */
function generaties() {
  const naam = (n) => ["ouder", "grootouders", "overgrootouders", "betovergrootouders"][n - 1] ;
  const eerste = SIDES[SITE].off ?? 0;
  const gezien = new Set();
  const uit = [];
  for (let laag = [kant.begin]; laag.length; laag = [...new Set(laag.flatMap((p) => [p.va, p.mo]))].filter((p) => p && !gezien.has(p))) {
    laag.forEach((p) => gezien.add(p));
    uit.push(laag);
  }
  return uit.map((laag, i) => ({ laag, n: i + 1 + eerste, naam: i + 1 + eerste > 4 ? "" : naam(i + 1 + eerste) }));
}

// ---- schermen

const schermen = {
  lijnen(kant, id) {
    const p = kies(kant, id);
    if (!p) return schermen.weg(kant);
    stand.laatst[kant.id] = p.id;
    const wie = naasten(p);
    const rijen = [...wie].filter(gedateerd).sort(opJaar);
    const kop = `${tabs(kant, p, "lijnen")}<article class="open blad"><div class="kop"><h1 tabindex="-1">${esc(p.naam)}</h1><p>${jaren(p)}</p></div>`;
    if (!rijen.length) return { html: `<div class="vel">${kop}<p class="toe">Van deze familie zijn nog geen jaartallen bekend.</p></article></div>` };
    const t = as(rijen);
    const { stof, kleur, doek } = kleuren(p, wie);
    const stap = t.tot - t.van > 240 ? 40 : 20;
    const streep = [];
    for (let j = t.van; j <= t.tot; j += stap) streep.push(j);
    const zonder = [...wie].filter((q) => !gedateerd(q) && !q.levend);
    const uit = stof(p); // ouders tellen voor de helft, grootouders voor een kwart
    const html = `<div class="vel">${kop}
<div class="vak">${streep.map((j) => `<i class="gl" data-stijl="left:${t.x(j)}%"></i>`).join("")}<i class="nu"></i>
${rijen.map((q) => {
    const x = t.x(vanaf(q));
    const rechts = x > 62;
    return `<a class="r${q === p ? " ik" : ""}" data-wie="${esc(q.id)}" href="#/${kant.id}/${q === p ? "kaart" : "lijnen"}/${esc(q.id)}"><span class="nm" data-stijl="${rechts ? `right:${Math.max(0, 100 - t.x(totEnMet(q)))}%` : `left:${x}%`}"><u>${esc(q.naam)}</u><span class="lt"></span></span><i class="b" data-stijl="left:${x}%;width:${t.x(totEnMet(q)) - x}%;background:${doek(q)}${vaag(q)}"></i>${q === p ? '<i class="st"></i>' : ""}</a>`;
  }).join("")}</div>
<div class="as" aria-hidden="true">${streep.map((j) => `<span data-stijl="left:${t.x(j)}%">${j}</span>`).join("")}</div>
<input type="range" id="jr" min="${t.van}" max="${t.tot}" aria-label="Kies een jaar">
<div class="toen"><div class="jaar" id="jaar"></div><p id="toen"></p><div class="stap"><button type="button" id="eerder">Eerder</button><button type="button" id="later">Later</button></div></div>
${rijen.some(vaag) ? '<p class="klein">Een baan die vervaagt: daar is het jaar niet bekend.</p>' : ""}
${zonder.length ? `<p class="klein">Zonder jaartallen: ${zonder.map((q) => link(kant, `kaart/${esc(q.id)}`, esc(q.naam))).join(", ")}.</p>` : ""}
${uit.length > 1 ? `<h2>${uit.every(([, d]) => d < 0.5) ? "De grootouders" : uit.length === 2 ? "De ouders" : "De ouders en grootouders"} van ${naam1(p)}</h2><p>De kleuren in de balk van ${naam1(p)} horen bij deze mensen.</p>
<div class="stof"><i data-stijl="background:${doek(p)}"></i><ol>${uit.map(([q, d]) => `<li data-stijl="flex:${d} 1 0"><i data-stijl="background:${kleur(q)}"></i>${q ? link(kant, `lijnen/${esc(q.id)}`, esc(q.naam)) : "Onbekend"} <small>${d < 0.5 ? "groot" : ""}${{ m: "vader", v: "moeder" }[q?.geslacht] ?? "ouder"}</small></li>`).join("")}</ol></div>` : ""}</article></div>`;
    return { html, na: () => schuif(kant, p, rijen, t) };
  },
  overzicht(kant, id) {
    const p = kies(kant, id);
    if (!p) return schermen.weg(kant);
    stand.laatst[kant.id] = p.id;
    return { html: `<div class="vel">${tabs(kant, p, "overzicht")}<article class="open blad overzicht"><div class="kop"><h1 tabindex="-1">Overzicht</h1></div><div id="boom"></div></article></div>`, na: () => tekenOverzicht(kant, p) };
  },
  verhalen: (kant) => gewoon(`<h1 tabindex="-1">Verhalen</h1><div class="lijst">${kant.verhalen.map((v) => verhaalkaart(kant, v, "h2")).join("")}</div>`),
  zoeken: (kant) => ({
    ...gewoon(`<h1 tabindex="-1">Zoeken</h1><label class="f"><span>Naam, plaats of beroep</span><input type="search" id="zoek" autocomplete="off"></label><p class="klein" id="aantal" role="status"></p><div class="lijst" id="uit"></div>`),
    na() {
      const alles = [...doden].sort((a, b) => a.naam.localeCompare(b.naam, "nl"));
      const toon = () => {
        stand.zoek = zoek("#zoek").value;
        const woorden = plat(stand.zoek).split(/\s+/).filter(Boolean);
        const gevonden = alles.filter((p) => {
          const tekst = plat([p.naam, p.roepnaam, p.ookbekend, p.geboorteplaats, p.overlijdensplaats, p.beroep, p.geboortejaar, p.sterfjaar].filter(Boolean).join(" "));
          return woorden.every((w) => tekst.includes(w));
        });
        zoek("#aantal").textContent = gevonden.length === 1 ? "1 persoon" : gevonden.length ? `${gevonden.length} personen` : "Niemand gevonden. Probeer een deel van de naam.";
        zoek("#uit").innerHTML = gevonden.map((p) => regel(kant, p, [metRoepnaam(p), p.beroep, [...new Set([p.geboorteplaats, p.overlijdensplaats])].filter(Boolean).join(" en ")].filter(Boolean).join(", "))).join("");
      };
      zoek("#zoek").value = stand.zoek; // zo staat je zoekwoord er nog als je terugkomt
      zoek("#zoek").addEventListener("input", toon);
      toon();
    },
  }),
  akte(kant, scan) {
    const bronnen = kant.bronnen.filter((b) => b.scan === scan && b.p);
    if (!bronnen.length) return schermen.weg(kant);
    const [b] = bronnen;
    const delen = aktedelen(scan);
    return {
      html: `<div class="vel"><article class="open akteblad"><div class="kop"><h1 tabindex="-1">${esc(b.tekst)}</h1></div>
<p class="wie">${esc(b.archief)}${b.link ? ` <a class="lnk" href="${esc(b.link)}" target="_blank" rel="noopener noreferrer">Bekijk bij het archief</a>` : ""}</p>
<div class="lezen"><div class="links"><div class="schouw" id="schouw" tabindex="0" aria-label="Scan, schuif om te bekijken"><div class="scan"><img src="${beeld(kant, scan, "groot")}" alt="Scan: ${esc(b.tekst)}"><i class="hier" hidden></i></div></div><div class="stap"><button type="button" id="kleiner">Kleiner</button><button type="button" id="groter">Groter</button></div></div>
<div><h2>Lees de akte mee</h2><p class="klein">Tik op een deel, dan zie je waar het op de scan staat. De spelling is die van de akte. Een (?) is lastig te lezen.</p>
<ol class="delen">${delen.map((d, i) => `<li><button type="button" data-deel="${i}" aria-pressed="false"><b>${esc(d.kop)}</b><span>${esc(d.tekst)}</span></button>${d.vertaling ? `<div class="antwoord"><small>In gewoon Nederlands</small><p>${esc(d.vertaling)}</p></div>` : ""}</li>`).join("")}</ol></div></div>
<h2>Gaat over</h2><div class="lijst">${[...new Set(bronnen.map((x) => x.p))].map((p) => regel(kant, p)).join("")}</div></article></div>`,
      na: () => meelezen(delen),
    };
  },
  weg: () => gewoon(`<h1 tabindex="-1">Dit staat er niet</h1><p>Misschien is het verplaatst of klopt de link niet.</p>`),

  start() {
    const oudste = doden.filter((p) => p.geboortejaar).sort(opJaar)[0];
    const [datum] = NIEUWS[0] ?? [];
    const nieuws = NIEUWS.map(([dag, id, tekst]) => `<a class="li" href="#/${kant.id}/kaart/${esc(id)}"><span><b>${esc(op.get(id).naam)}</b><small>${dag === datum ? "" : `${esc(dag)}. `}${esc(tekst)}</small></span></a>`);
    return { html: `<div class="vel"><article class="open gewoon met">${held(`<h1 tabindex="-1">Familie ${esc(kant.familie)}</h1><p>${doden.length} voorouders${oudste ? `, terug tot ${oudste.geboortejaar}` : ""}</p>`)}
<div class="kolom"><div class="begin"><div class="inleiding"><p>Dit is de stamboom van de familie ${esc(kant.familie)}: ${esc(kant.onder.charAt(0).toLowerCase() + kant.onder.slice(1))}.</p><p>Alles is uitgezocht in akten, kerkboeken en kranten. Bij elke voorouder staat waar het vandaan komt en hoe zeker het is.</p></div>
<section class="zo"><h2>Zo werkt het</h2>${uitleg()}</section></div>
<div class="keus">${link(kant, `kaart/${esc(kant.begin.id)}`, `<b>Naar de stamboom</b><small>Begin bij ${esc(kant.begin.naam)}</small>`, "")}${link(kant, `overzicht/${esc(kant.begin.id)}`, "<b>Overzicht</b><small>Ouders, grootouders en verder terug</small>", "")}</div>
<h2>Verhalen</h2><div class="lijst naast">${kant.verhalen.slice(0, 3).map((v) => verhaalkaart(kant, v)).join("")}</div>
<div class="row">${link(kant, "verhalen", "Alle verhalen", "btn o")}</div>
${nieuws.length ? `<section class="nieuw"><h2>Laatst bijgewerkt</h2><p class="klein">Dat was op ${esc(datum)}.</p><div class="lijst">${nieuws.slice(0, 6).join("")}</div>${nieuws.length > 6 ? `<details><summary>Nog ${nieuws.length - 6} meer</summary><div class="lijst">${nieuws.slice(6).join("")}</div></details>` : ""}</section>` : ""}</div></article></div>` };
  },

  kaart(_, id) {
    const p = kies(kant, id);
    if (!p || p.levend) return schermen.weg(kant);
    stand.laatst[kant.id] = p.id;
    const lid = (q) => `<a href="#/${kant.id}/kaart/${esc(q.id)}"><span>${esc(q.naam)}</span> <small>${esc(jaren(q))}</small></a>`;
    const samen = partners(p);
    const groepen = [
      [p.va && p.mo ? "Ouders" : p.va ? "Vader" : "Moeder", [p.va, p.mo].filter(Boolean)],
      [samen.length > 1 ? "Partners" : "Partner", samen],
      [p.kinderen.length > 1 ? "Kinderen" : "Kind", [...p.kinderen].sort(opJaar)],
    ].filter(([, wie]) => wie.length);
    const zeker = { w: "Dit is waarschijnlijk een voorouder. Het bewijs is nog niet rond.", o: "Het is niet zeker dat dit een voorouder is." }[p.zeker];
    const ook = p.ookbekend && (p.ookbekend.startsWith("geboren") ? `${hoofd(p.ookbekend)}.` : `Komt ook voor als ${p.ookbekend}.`);
    const wie = [...naasten(p)].filter(gedateerd).sort(opJaar);
    const lijn = gedateerd(p) && wie.length > 1 ? as(wie) : null;
    const { doek } = kleuren(p, naasten(p));
    const band = verwant(kant, p);
    const onder = jaren(p) && band ? `${jaren(p)}, ${band.charAt(0).toLowerCase()}${band.slice(1)}` : jaren(p) || band;
    const handen = SIGS.filter((s) => s[0] === p.id);
    const open = QUESTIONS.filter((v) => v.ids.includes(p.id));
    return { html: `<div class="vel"><article class="open kaartblad">${held(`<h1 tabindex="-1">${esc(p.naam)}</h1>${onder ? `<p>${esc(onder)}</p>` : ""}`)}
<div class="kolom leven">${tabs(kant, p, "kaart")}
<div class="mid">${levensverhaal(kant, p)}
${zeker ? `<p class="wacht">${zeker}</p>` : ""}
${p.toelichting || ook ? `<div class="toe">${ook ? `<p>${esc(ook)}</p>` : ""}${p.toelichting ? alinea(p.toelichting) : ""}</div>` : ""}</div>
${groepen.length ? `<section class="gezin" aria-label="Familie van ${esc(p.naam)}">${groepen.map(([kop, leden]) => `<div><h2>${kop}</h2>${leden.map(lid).join("")}</div>`).join("")}</section>` : ""}</div>
${beeldenband(p)}
<div class="kolom delen-kaart">
${gegevens(p)}
${open.length ? `<section class="deel"><h2>${open.length > 1 ? "Open vragen" : "Open vraag"}</h2><div class="lijst">${open.map((v) => `<a class="stuk" href="#/${kant.id}/vragen/${QUESTIONS.indexOf(v) + 1}"><h3>${esc(v.q)}</h3><p>${esc(kortom(v.t, 190))}</p></a>`).join("")}</div></section>` : ""}
${handen.length ? `<section class="deel"><h2>${handen.length > 1 ? "Handtekeningen" : "Handtekening"}</h2><div class="handen">${handen.map((s) => handtekening(s)).join("")}</div></section>` : ""}
${p.verhalen.length ? `<section class="deel"><h2>${p.verhalen.length > 1 ? "Verhalen" : "Verhaal"}</h2><div class="lijst">${p.verhalen.map((v) => verhaalkaart(kant, v)).join("")}</div></section>` : ""}
<section class="deel"><h2>Aktes en andere bronnen</h2><div class="lijst">${p.bronnen.map((b) => bronregel(kant, b)).join("") || '<p class="li">Bekend uit de akten van een kind of kleinkind.</p>'}</div></section>
${lijn ? `<section class="deel"><h2>Levenslijnen</h2><a class="proef" href="#/${kant.id}/lijnen/${esc(p.id)}">${wie.map((q) => `<i${q === p ? ' class="ik"' : ""} data-stijl="margin-left:${lijn.x(vanaf(q))}%;width:${lijn.x(totEnMet(q)) - lijn.x(vanaf(q))}%;background:${doek(q)}${vaag(q)}"></i>`).join("")}<span class="lnk">Bekijk ${naam1(p)} tussen de familie</span></a></section>` : ""}
</div></article></div>` };
  },

  verhaal(_, id) {
    const i = kant.verhalen.findIndex((v) => v.id === id);
    if (i < 0) return schermen.weg(kant);
    const v = kant.verhalen[i];
    const volgend = kant.verhalen[i + 1];
    const scan = v.media?.scan && scanNaam(v.media.scan);
    const erbij = v.media ? `<aside class="erbij">${kaartje(v.media.places)}${scan ? `<a href="#/${kant.id}/akte/${esc(scan)}"><img src="${beeld(kant, scan, "groot")}" alt="" loading="lazy"><b>${esc(v.media.cap)}</b><small>Tik om de akte mee te lezen</small></a>` : ""}</aside>` : "";
    return { ...gewoon(`<h1 tabindex="-1">${esc(v.titel)}</h1>${v.tijd ? `<p class="s">${esc(hoofd(v.tijd))}</p>` : ""}${voorleesknop()}${TIJDLIJN[v.titel] ? `<div class="vertel metlijn"><div><div class="lees">${lang(v.tekst)}</div>${erbij}</div><aside class="tlijn" aria-label="Meelopende tijdlijn"></aside></div>` : `<div class="vertel"><div class="lees">${lang(v.tekst)}</div>${erbij}</div>`}
${v.mensen.length ? `<h2>Gaat over</h2><div class="lijst">${v.mensen.map((p) => regel(kant, p)).join("")}</div>` : ""}
<div class="row">${volgend ? link(kant, `verhaal/${esc(volgend.id)}`, `Verder: ${esc(volgend.titel)}`, "btn o") : ""}${link(kant, "verhalen", "Alle verhalen", "btn o")}</div>`), na: () => { voorlezen(".lees"); if (TIJDLIJN[v.titel]) tijdlijn(zoek("#blad .lees"), zoek("#blad .tlijn"), TIJDLIJN[v.titel]); } };
  },

  meer: () => gewoon(`<h1 tabindex="-1">Meer</h1><div class="keus">${[
    ["landkaart", "Landkaart", "Waar de familie woonde"],
    ["tijdlijn", "Tijdlijn", "De familie en het land, jaar na jaar"],
    ["waaier", "Waaier", "Alle voorouders in één halve cirkel, en per generatie"],
    ["aktes", "Aktes", "Waar alles vandaan komt, met scans om mee te lezen"],
    ["handtekeningen", "Handtekeningen", "Wie kon schrijven, zette zelf zijn naam"],
    ["beroepen", "Beroepen", "Wat ze deden voor de kost"],
    ["vragen", "Open vragen", "Wat we nog niet weten. Misschien weet jij het?"],
    ["feiten", "Feiten en cijfers", "Hoe oud ze werden en welke namen terugkomen"],
    ["uitleg", "Uitleg", "Zo werkt het, en hoe zeker alles is"],
    ["instellingen", "Instellingen", "Letters en kleuren"],
  ].map(([pad, kop, tekst]) => link(kant, pad, `<b>${kop}</b><small>${tekst}</small>`, "")).join("")}</div>`),

  uitleg: () => smal(`<h1 tabindex="-1">Zo werkt het</h1>${uitleg()}<h2>Hoe zeker is het?</h2><p>Bij elk gegeven staat hoe zeker het is.</p>${wieIsWie}
<h2>Wat staat er niet in?</h2><p>Mensen die leven staan er alleen met voor- en achternaam, zonder andere gegevens.</p>
<h2>Fout gezien?</h2><p>Heb je een aanvulling, een foto of een akte? Mail de samensteller: <a class="lnk" href="mailto:${MAIL}">${MAIL}</a>.</p>`),

  landkaart() {
    const alles = plaatsen();
    const lijst = [...alles].sort((a, b) => b[1].length - a[1].length);
    if (!alles.has(stand.plaats)) stand.plaats = lijst[0][0];
    return {
      ...gewoon(`<h1 tabindex="-1">Landkaart</h1><p>Tik op een plaats om te zien wie daar geboren, getrouwd of overleden is. De lijn volgt de stamlijn van vader op zoon.</p>
<div class="krt"><div><div id="land"></div><div class="stap">${REGIONS.map((r, i) => `<button type="button" data-streek="${i}">${esc(r[0])}</button>`).join("")}</div></div><div id="plek" aria-live="polite"></div></div>
<h2>Alle plaatsen</h2><div class="plaatsen">${lijst.map(([n, wie]) => `<span><button type="button" class="lnk" data-plaats="${esc(n)}">${esc(n)}</button> <small>${new Set(wie.map((e) => e.p)).size}</small></span>`).join("")}</div>
<p class="klein">Plaatsen staan er bij benadering, op de dorpskern. Kust en grenzen zijn van nu: de Zuiderzee, de Haarlemmermeer en veel polders zagen er vroeger anders uit. Kaartgegevens: Natural Earth (publiek domein).</p>`),
      na() {
        zoek("#blad .gewoon").addEventListener("click", (e) => {
          const plaats = e.target.closest("[data-plaats]")?.dataset.plaats;
          const nummer = e.target.closest("[data-streek]")?.dataset.streek;
          if (nummer) streek = Number(nummer);
          else if (!plaats) return;
          else {
            stand.plaats = plaats;
            const [b, l] = PLACES[plaats];
            const vak = REGIONS[streek][1];
            if (vak && (b < vak[0] || b > vak[2] || l < vak[1] || l > vak[3])) streek = 0; // anders staat hij niet in beeld
          }
          tekenKaart(alles);
        });
        tekenKaart(alles);
      },
    };
  },

  tijdlijn() {
    const alles = doden.filter(gedateerd);
    const van = Math.min(...alles.map((p) => p.geboortejaar ?? p.sterfjaar));
    return gewoon(`<h1 tabindex="-1">Tijdlijn</h1><p>De familie, met in een groen vak wat er in het land gebeurde.</p><div class="row">${link(kant, "levens", "Bekijk alle levens als balken", "btn o")}</div><ol class="tl">${gebeurd(kant, alles, van, 9999)
      .map((g) => `<li${g.p ? "" : ' class="h"'}><b>${g.jaar}</b><div>${g.p ? mens(g.p, esc(g.tekst)) : esc(g.tekst)}</div></li>`).join("")}</ol>`);
  },

  levens() {
    const wie = doden.filter((p) => p.geboortejaar || p.sterfjaar).sort(opJaar);
    const van = Math.floor((Math.min(...wie.map((p) => p.geboortejaar ?? p.sterfjaar), EVENTS[0][0]) - 10) / 50) * 50;
    const x = (jaar) => ((jaar - van) / (2030 - van)) * 100;
    const strepen = Array.from({ length: Math.floor((2030 - van) / 50) + 1 }, (_, i) => van + i * 50);
    const zonder = doden.length - wie.length;
    return gewoon(`<h1 tabindex="-1">Alle levens</h1><p>Elke balk is een leven, van geboorte of doop tot overlijden. Een korte streep betekent dat maar één jaartal bekend is. De genummerde banen zijn gebeurtenissen in de wereld.</p>
<div class="balken" tabindex="0" aria-label="Alle levens als balken"><div class="bk as2"><span></span><div>${strepen.map((j) => `<small data-stijl="left:${x(j)}%">${j}</small>`).join("")}</div></div>
<div class="bkl"><div class="bk tijd"><span></span><div>${EVENTS.map(([a, b, t], i) => `<i data-stijl="left:${x(a)}%;width:${x(b + 1) - x(a)}%" title="${esc(t)}"><b>${i + 1}</b></i>`).join("")}</div></div>
${wie.map((p) => { const a = p.geboortejaar ?? p.sterfjaar; const b = p.sterfjaar ?? p.geboortejaar; return `<div class="bk"><a class="lnk" href="#/${kant.id}/kaart/${esc(p.id)}">${esc(p.naam)}</a><div title="${esc(jaren(p))}"><i class="h${p.zeker || "w"}" data-stijl="left:${x(a)}%;width:${x(b + 1) - x(a)}%"></i></div></div>`; }).join("")}</div></div>
<ul class="sleutel waaier">${Object.keys(ZEKERHEID).map((c) => `<li><svg viewBox="0 0 18 18" aria-hidden="true"><rect class="h${c}" width="18" height="18" rx="4"/></svg>${ZEKERHEID[c]}</li>`).join("")}</ul>
<h2>Wat gebeurde er in de wereld?</h2><ol class="tl nummers">${EVENTS.map(([a, b, t], i) => `<li><b>${i + 1}</b><div>${a}${b > a ? `–${b}` : ""}: ${esc(t)}</div></li>`).join("")}</ol>${zonder ? `<p class="klein">${zonder} voorouders hebben nog geen jaartal en staan niet op deze pagina.</p>` : ""}`);
  },

  waaier: () => ({
    ...gewoon(`<h1 tabindex="-1">Waaier</h1><p>Vaders links, moeders rechts, elke ring een generatie verder terug. Een leeg vak is een voorouder die nog niet gevonden is. Tik op een vak om die kaart te openen.</p><div id="waaiers"></div>
<h2>Alle generaties</h2>${generaties().map((g) => `<h3 class="akte">Generatie ${g.n} <small>${g.naam}</small></h3><div class="plaatsen">${g.laag.map((p) => `<a class="lnk naam" href="#/${kant.id}/kaart/${esc(p.id)}">${esc(p.naam)}</a>`).join("")}</div>`).join("")}`),
    na() {
      tekenWaaiers();
      zoek("#waaiers").addEventListener("click", (e) => {
        const kleur = e.target.closest("[data-kleur]")?.dataset.kleur;
        if (!kleur) return;
        kleurVan = kleur;
        tekenWaaiers();
        zoek(`[data-kleur="${kleur}"]`).focus({ preventScroll: true });
      });
    },
  }),

  aktes: () => ({
    ...gewoon(`<h1 tabindex="-1">Aktes</h1><p>Per persoon de aktes en andere bronnen. Staat er een scan bij, tik er dan op om de akte mee te lezen.</p>
<label class="f"><span>Zoek in de bronnen</span><input type="search" id="zoek" autocomplete="off" placeholder="${"bijv. doop, Diestedde, 1847"}"></label><p class="klein" id="aantal" role="status"></p><div id="uit"></div>`),
    na() {
      const wie = doden.filter((p) => p.bronnen.length).sort((a, b) => a.stap - b.stap || opJaar(a, b));
      const toon = () => {
        stand.bron = zoek("#zoek").value;
        const woorden = plat(stand.bron).split(/\s+/).filter(Boolean);
        const rijen = wie.map((p) => [p, p.bronnen.filter((b) => { const t = plat(`${b.tekst} ${b.archief} ${p.naam}`); return woorden.every((w) => t.includes(w)); })]).filter(([, b]) => b.length);
        const gevonden = rijen.flatMap(([, b]) => b);
        zoek("#aantal").textContent = `${gevonden.length} bronnen, met ${new Set(gevonden.map((b) => b.scan).filter(Boolean)).size} scans.`;
        zoek("#uit").innerHTML = rijen.map(([p, b]) => `<h2 class="akte">${mens(p)} <small>${jaren(p)}</small></h2>${b.map((x) => bronregel(kant, x)).join("")}`).join("");
      };
      zoek("#zoek").value = stand.bron ?? "";
      zoek("#zoek").addEventListener("input", toon);
      toon();
    },
  }),

  handtekeningen: () => gewoon(`<h1 tabindex="-1">Handtekeningen</h1><p>Wie kon schrijven, zette zelf zijn naam onder de akte. Wie het niet kon, staat in de akte als "niet te kunnen schrijven". Tik op een handtekening om de hele akte te zien.</p><div class="handen">${SIGS.map((s) => handtekening(s, true)).join("")}</div>`),

  beroepen() {
    const lijst = new Map();
    for (const p of doden) for (const ruw of (p.beroep ?? "").split(/[,;]/)) {
      const misschien = /mogelijk|\?/.test(ruw);
      let t = ruw.replace(/\(.*?\)/g, "").replace(/'/g, "").trim().replace(/^in \d{4}\s+/, "").replace(/^(later|mogelijk)\s+/, "").replace(/^(mogelijk)\s+/, "").replace(/\s+in\s+.*$/, "").trim().toLowerCase();
      if (!t || PN.some((n) => n.toLowerCase() === t)) continue;
      const tussen = /\((.*?)\)/.exec(ruw)?.[1];
      if (tussen && GLOSS[tussen]) t = tussen;
      lijst.set(t, [...(lijst.get(t) ?? []), { p, misschien }]);
    }
    const rijen = [...lijst].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], "nl"));
    return gewoon(`<h1 tabindex="-1">Beroepen</h1><p>${rijen.length} verschillende beroepen, zoals ze in de akten staan. "Mogelijk" betekent dat de lezing onzeker is.</p><div class="tegels">${rijen.map(([t, wie]) => `<section class="tegel"><h2>${esc(hoofd(t))}</h2>${GLOSS[t] ? `<p class="klein">${esc(GLOSS[t])}</p>` : ""}${wie.sort((a, b) => opJaar(a.p, b.p)).map(({ p, misschien }) => `<p>${mens(p)} <small>${jaren(p)}${misschien ? ", mogelijk" : ""}</small></p>`).join("")}</section>`).join("")}</div>`);
  },

  vragen(_, nummer) {
    const [onzeker, misschien] = ["o", "w"].map((c) => doden.filter((p) => p.zeker === c));
    const namen = (wie) => `<div class="plaatsen">${wie.map((p) => `<a class="lnk naam" href="#/${kant.id}/kaart/${esc(p.id)}">${esc(p.naam)}</a>`).join("")}</div>`;
    return {
      ...gewoon(`<h1 tabindex="-1">Open vragen</h1><p>Wat we nog niet weten. Weet jij meer, of heb je een foto, bidprentje of akte? Mail de samensteller: <a class="lnk" href="mailto:${MAIL}">${MAIL}</a>.</p>
<div class="lijst">${QUESTIONS.map((v, i) => `<article class="vraag" id="vraag${i + 1}"><h2>${esc(v.q)}</h2>${v.ok ? '<p class="zeker">Beantwoord</p>' : ""}<p class="tekst">${esc(v.t)}</p>
${v.z ? `<details><summary class="lnk">Waar we al zochten</summary><dl class="gezocht">${v.z.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join("")}</dl>${v.n ? `<p><b>Nog niet bekeken:</b> ${esc(v.n)}</p>` : ""}</details>` : ""}<div class="mini">${v.ids.map((id) => op.get(id)).filter((p) => p && !p.levend).map((p) => `<a class="lnk naam" href="#/${kant.id}/kaart/${esc(p.id)}">${esc(p.naam)}</a>`).join("")}</div></article>`).join("")}</div>
<h2>Nog te bewijzen</h2><p>Hoort deze persoon echt in de stamboom? Elke akte die we vinden, kan het zeker maken.</p>
${onzeker.length ? `<h3 class="akte">Onzeker <small>${onzeker.length} voorouders</small></h3>${namen(onzeker)}` : ""}${misschien.length ? `<h3 class="akte">Waarschijnlijk <small>${misschien.length} voorouders</small></h3>${namen(misschien)}` : ""}`),
      na: () => nummer && zoek(`#vraag${Number(nummer)}`)?.scrollIntoView({ block: "start" }),
    };
  },

  feiten() {
    const tel = { z: 0, w: 0, o: 0 };
    for (const p of doden) for (const c of Object.values(p.zk)) tel[c]++;
    const oud = doden.map((p) => {
      const [g, o] = [datum(p.geboren), datum(p.overleden)];
      if (g?.dag && o?.dag && !g.twijfel && !o.twijfel) return { p, n: Math.floor((getal(o.dag) - getal(g.dag)) / 10000), precies: !g.wat && !o.wat };
      return p.geboortejaar && p.sterfjaar && !/–/.test(`${p.geboren}${p.overleden}`) ? { p, n: p.sterfjaar - p.geboortejaar } : null;
    }).filter((x) => x && x.n >= 0).sort((a, b) => b.n - a.n);
    const voornamen = new Map();
    for (const p of doden) { const v = p.naam.split(/[ (]/)[0]; voornamen.set(v, (voornamen.get(v) ?? 0) + 1); }
    const jaartallen = doden.flatMap((p) => [p.geboortejaar, p.sterfjaar]).filter(Boolean);
    const vak = (b, t) => `<div><b>${b}</b><small>${t}</small></div>`;
    return gewoon(`<h1 tabindex="-1">Feiten en cijfers</h1><div class="cijfers">${vak(doden.length, "voorouders")}${vak(generaties().length, "generaties")}${vak(`${Math.min(...jaartallen)}–${Math.max(...jaartallen)}`, "oudste en jongste jaartal")}${vak(plaatsen().size, "plaatsen")}${vak(new Set(kant.bronnen.map((b) => b.scan).filter(Boolean)).size, "scans van aktes")}${vak(tel.z, "gegevens zeker")}${vak(tel.w, "gegevens waarschijnlijk")}${vak(tel.o, "gegevens onzeker")}</div>
<div class="tweeluik"><section><h2>Hoe oud werden ze?</h2><p>Gemiddeld ${Math.round(oud.reduce((s, x) => s + x.n, 0) / oud.length)} jaar, over ${oud.length} voorouders van wie het geboorte- en sterfjaar bekend is.</p><div class="lijst">${oud.slice(0, 5).map((x) => regel(kant, x.p, `${x.precies ? "" : "ongeveer "}${x.n} jaar`)).join("")}</div></section>
<section><h2>Voornamen die terugkomen</h2><ol class="tl">${[...voornamen].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([v, n]) => `<li><b>${n}×</b><div>${esc(v)}</div></li>`).join("")}</ol></section></div>
<p class="klein">Met gegevens bedoelen we: geboorte of doop, overlijden, vader en moeder van elke voorouder. Alles op deze pagina wordt berekend uit de stamboom.</p>`);
  },

  instellingen: () => ({
    ...smal(`<h1 tabindex="-1">Instellingen</h1><label class="vink"><input type="checkbox" id="groot"> Grotere letters op dit apparaat</label><fieldset><legend>Kleuren op dit apparaat</legend>${[["", "Zoals het apparaat"], ["licht", "Licht"], ["donker", "Donker"]].map(([w, tekst]) => `<label class="vink"><input type="radio" name="kleur" value="${w}"> ${tekst}</label>`).join("")}</fieldset>`),
    na() {
      const vink = zoek("#groot");
      vink.checked = localStorage.getItem("groot") === "ja";
      vink.addEventListener("change", () => { localStorage.setItem("groot", vink.checked ? "ja" : "nee"); letters(); });
      for (const keuze of document.querySelectorAll('[name="kleur"]')) {
        keuze.checked = keuze.value === (localStorage.getItem("kleur") ?? "");
        keuze.addEventListener("change", () => { localStorage.setItem("kleur", keuze.value); letters(); });
      }
    },
  }),
};
const kies = (_, id) => op.get(id ?? stand.laatst[kant.id]) ?? (id ? null : kant.begin);

// ---- het raamwerk

function balk(scherm) {
  const actief = HOOFD[scherm] ?? "meer";
  zoek("#top").innerHTML = `<p class="fam">Familie ${esc(kant.familie)}</p><nav aria-label="Hoofdmenu">${[["start", "Start"], ["kaart", "Boom"], ["verhalen", "Verhalen"], ["zoeken", "Zoeken"], ["meer", "Meer"]]
    .map(([pad, tekst]) => `<a href="#/${kant.id}/${pad}"${pad === actief ? ' aria-current="page"' : ""}>${tekst}</a>`).join("")}</nav>`;
}

/** Oude adressen, zoals #stamboom/G66 of #bronnen, blijven werken. */
const OUD = { stamboom: "kaart", verhalen: "verhalen", kaart: "landkaart", tijdlijn: "tijdlijn", beroepen: "beroepen", vragen: "vragen", feiten: "feiten", bronnen: "aktes", zoeken: "zoeken", start: "start" };
function oudAdres() {
  const m = /^#([a-z]+)(?:\/(\w+))?$/.exec(location.hash);
  if (m && Object.hasOwn(OUD, m[1])) history.replaceState(null, "", `#/${kant.id}/${OUD[m[1]]}${m[2] ? `/${m[2]}` : ""}`);
}

function toon({ html, na }) {
  const blad = zoek("#blad");
  blad.innerHTML = html;
  stijlen(blad);
  document.body.classList.toggle("opbeeld", Boolean(blad.querySelector(".held"))); // dan ligt het menu over het beeld
  const kop = blad.querySelector("h1");
  document.title = kop.textContent.startsWith("Familie ") ? kop.textContent : `${kop.textContent} | Familie ${kant.familie}`;
  kop.focus({ preventScroll: true });
  scrollTo(0, 0);
  na?.();
}

/** Mensen die leven hebben geen kaart: hun naam is gewone tekst. */
function levendenZonderLink() {
  for (const p of kant.mensen) if (p.levend) {
    for (const a of document.querySelectorAll(`#blad a[href$="/${CSS.escape(p.id)}"]`)) {
      if (a.closest("svg")) { a.removeAttribute("href"); continue; }
      const naam = document.createElement("span");
      naam.className = `${a.className} levend`.replace("lnk", "").trim();
      naam.append(...a.childNodes);
      a.replaceWith(naam);
    }
  }
}

function teken() {
  oudAdres();
  const adres = location.hash;
  const terug = spoor.at(-2)?.adres === adres;
  if (spoor.length && !terug && spoor.at(-1).adres !== adres) spoor.at(-1).hoogte = scrollY;
  const [, , scherm = "start", id] = decodeURIComponent(adres).split("/");
  const naam = Object.hasOwn(schermen, scherm) ? scherm : "weg";
  balk(naam);
  toon(schermen[naam](kant, id));
  if (terug) spoor.pop();
  else if (spoor.at(-1)?.adres !== adres) spoor.push({ adres, hoogte: 0 });
  spoor.at(-1).titel = naam === "start" ? "Start" : naam === "lijnen" ? "Levenslijnen" : zoek("#blad h1").textContent;
  terugknop(kant, naam);
  if (terug) scrollTo(0, spoor.at(-1).hoogte);
}

history.scrollRestoration = "manual";
new MutationObserver(levendenZonderLink).observe(zoek("#blad"), { childList: true, subtree: true });
zoek("#voet").innerHTML = `<p>${"Kerkboekscans uit Diestedde en Sünninghausen: Matricula, Bistum Münster, licentie CC BY-NC-ND 2.0, niet-commercieel. "}Akten uit Nederlandse archieven met bronvermelding en link naar het archief. Mensen die leven staan er alleen met hun naam. Voorlezen gaat met computerstemmen.</p><p>Fout gezien of een aanvulling? <a class="lnk" href="mailto:${MAIL}">${MAIL}</a></p>`;
letters();
addEventListener("hashchange", teken);
teken();
