import { RES, GOODS, BUILDINGS, RAISE, CHAPTERS, EVENTS, LEVELS, FINAL_DAY, DIFFICULTY, STORM_PEAK, VALLE } from './data.js';
import * as S from './sim.js';
import { icon } from './render.js';

export const $ = (id) => document.getElementById(id);
const n0 = (v) => Math.floor(v).toLocaleString('it-IT');
const n1 = (v) => v.toLocaleString('it-IT', { maximumFractionDigits: 1 });
const sign = (v) => (Math.abs(v) < 0.05 ? '±0' : (v > 0 ? '+' : '−') + n1(Math.abs(v)));
const costText = (c) => Object.entries(c).map(([r, n]) => `${n} ${RES[r].name.toLowerCase()}`).join(', ');
const effects = (e) => Object.entries(e).map(([r, n]) => `${n > 0 ? '+' : '−'}${Math.abs(n)} ${r === 'pop' ? 'abitanti' : r === 'mood' ? 'morale' : RES[r].name.toLowerCase()}`).join(', ');

// Riscrive un nodo solo se il contenuto è cambiato: niente focus persi né lavoro inutile.
const last = new WeakMap();
function html(el, text) { if (last.get(el) !== text) { el.innerHTML = text; last.set(el, text); } }

export function toast(text, bad = false) {
  const p = document.createElement('p');
  p.textContent = text; if (bad) p.className = 'male';
  $('messaggi').append(p);
  while ($('messaggi').children.length > 3) $('messaggi').firstChild.remove();
  setTimeout(() => p.remove(), 4200);
}

/* ---------- pannelli fissi ---------- */

// Il merletto compare solo quando si può produrre.
const shown = (s, r) => r !== 'merletto' || s.chapter >= 4 || s.res.merletto > 0;

export function hud(s, ui) {
  const net = S.dailyNet(s), cap = S.capacity(s);
  const cell = (name, color, v, sub, bad, title) => `<div class="ris num" title="${title}"><span>${color ? `<i style="background:${color}"></i>` : ''}${name}</span><b>${v}</b><small class="${bad ? 'male' : 'piano'}">${sub}</small></div>`;
  html($('risorse'), Object.entries(RES).filter(([r]) => shown(s, r)).map(([r, d]) => cell(d.name, d.color, n0(s.res[r]), sign(net[r]), net[r] < -0.05, `${d.name}: variazione prevista all’alba${r === 'ducati' ? '' : `, capienza ${cap}`}`)).join('')
    + cell('Gente', '', s.pop, `su ${S.housing(s)}`, s.pop > S.housing(s), 'Abitanti e posti nelle case')
    + cell('Morale', '', Math.round(s.morale), S.moraleFactors(s).target >= s.morale - 1 ? 'stabile' : 'in calo', S.moraleFactors(s).target < s.morale - 1, 'Il morale cambia resa, tasse e nuovi arrivi'));

  const c = CHAPTERS[s.chapter];
  $('capitolo').hidden = !c;
  const goals = c ? S.goals(s) : [], next = goals.find((g) => !g.done);
  if (c) html($('capitolo'), `<summary>${c.title}${next ? `<small>${next.text} <b class="num">${next.now}/${next.of}</b></small>` : ''}</summary><p>${c.text}</p><ul>${goals.map((g) => `<li class="${g.done ? 'fatto' : ''}"><span>${g.text}</span><span class="num">${g.now}/${g.of}</span></li>`).join('')}</ul>`);

  const o = s.order, left = o ? o.due - s.day : 0;
  $('ordine').hidden = !o;
  if (o) html($('ordine'), `<p><b>Ordine da Venezia</b><span class="${left <= 1 ? 'male' : 'piano'}">${left > 1 ? `restano ${left} giorni` : left === 1 ? 'entro domani' : 'entro oggi'}</span></p><p class="num"><span>${n0(Math.min(o.n, s.res[o.r]))}/${o.n} ${RES[o.r].name.toLowerCase()} · ${o.pay} ducati</span><button data-act="deliver" ${s.res[o.r] >= o.n ? '' : 'disabled'}>Consegna</button></p>`);

  tideChart(s);
  document.querySelectorAll('#tempo button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.act === `speed:${ui.speed}`));
  document.querySelectorAll('#cantiere button').forEach((b) => {
    const t = b.dataset.act.slice(5), cost = BUILDINGS[t] && S.costOf(s, t);
    if (cost) { const l = price(cost); if (b.lastChild.textContent !== l) { b.lastChild.textContent = l; b.title = `${BUILDINGS[t].name}: ${costText(cost)}`; } }
    b.classList.toggle('caro', !!cost && !S.affordable(s, cost));
    b.setAttribute('aria-pressed', ui.tool === t);
  });
  sheet(s, ui);
}

function tideChart(s) {
  const W = 300, H = 118, G = 66, C = W - G, days = 5, dw = C / days, lo = -30, hi = Math.max(160, ...s.forecast.map((_, k) => S.forecastAt(s, k).peak + 25));
  const y = (cm) => 20 + (1 - (cm - lo) / (hi - lo)) * (H - 40);
  const f = Array.from({ length: days }, (_, k) => S.forecastAt(s, k));
  const path = (off) => { let d = ''; for (let k = 0; k < days; k++) for (let j = 0; j < 16; j++) d += `${d ? 'L' : 'M'}${((k + j / 16) * dw).toFixed(1)} ${y(S.levelFor(f[k].peak + off * f[k].band, j / 16)).toFixed(1)}`; return d; };
  const back = (off) => path(off).slice(1).split('L').reverse().join('L');
  const now = S.tideNow(s), x = s.t * dw;
  let floor = H;                       // le etichette vicine si spostano in su
  const line = (cm, c, name) => `<line x1="0" x2="${C}" y1="${y(cm)}" y2="${y(cm)}" stroke="${c}" stroke-dasharray="3 3"/><text x="${C + 5}" y="${floor = Math.min(y(cm) + 4, floor - 11)}">${name}</text>`;
  html($('marea'), `<header class="num"><span>${S.dateLabel(s.day)}</span><b>${Math.round(now)} cm</b></header>
  <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Colmi previsti: ${f.map((d) => `giorno ${d.day}, ${d.peak} centimetri`).join('; ')}">
  <path d="${path(1)}L${back(-1)}Z" fill="#a62464" opacity=".16"/>
  <path d="${path(0)}L${C} ${H - 14}L0 ${H - 14}Z" fill="#8fbfc4" opacity=".55"/><path d="${path(0)}" fill="none" stroke="#16323b" stroke-width="1.6"/>
  ${line(40, '#7d8f4f', 'barene')}${line(100, '#b07a2e', 'terra bassa')}${line(140, '#b3392b', 'dossi')}
  ${f.map((d, k) => `<text class="picco ${d.peak > 100 ? 'alto' : ''}" x="${Math.min(C - 12, Math.max(14, (k + 0.6) * dw))}" y="${Math.max(11, y(d.peak) - 5)}" text-anchor="middle">${d.peak}${d.band ? '?' : ''}</text><text x="${(k + 0.5) * dw}" y="${H - 3}" text-anchor="middle">${k === 0 ? 'oggi' : k === 1 ? 'domani' : `+${k}`}</text>`).join('')}
  <line x1="${x}" x2="${x}" y1="14" y2="${H - 14}" stroke="#a62464" stroke-width="1.5"/><circle cx="${x}" cy="${y(now)}" r="4" fill="#a62464"/></svg>`);
}

const price = (c) => `${c.ducati} d${c.legna ? ` · ${c.legna} l` : ''}${c.vetro ? ` · ${c.vetro} v` : ''}`;
export function buildBar(s) {
  const list = Object.keys(BUILDINGS).filter((t) => BUILDINGS[t].chapter <= s.chapter);
  if (s.chapter >= 1) list.push('rialza');
  list.push('demolisci');
  const label = { rialza: ['Rialza', `da ${RAISE[0].ducati} d`], demolisci: ['Demolisci', 'recuperi 1/3'] };
  $('cantiere').replaceChildren(...list.map((t) => {
    const b = document.createElement('button'), c = document.createElement('canvas'), d = BUILDINGS[t];
    b.dataset.act = `tool:${t}`; c.setAttribute('aria-hidden', 'true'); icon(c, t);
    const small = document.createElement('small');
    small.textContent = d ? price(S.costOf(s, t)) : label[t][1];
    b.append(c, d?.name ?? label[t][0], small);
    b.title = d ? `${d.name}: ${costText(S.costOf(s, t))}` : label[t][0];
    return b;
  }));
}

export function hint(s, ui, i) {
  const el = $('avviso');
  if (!ui.tool) { el.hidden = true; return; }
  const d = BUILDINGS[ui.tool];
  let text = d ? `${d.desc} Va su: ${d.on.map((l) => LEVELS[l].name.toLowerCase()).join(', ')}.`
    : ui.tool === 'rialza' ? 'Alza una casella di un livello, anche sotto una casa.' : 'Tocca un edificio per demolirlo.';
  if (i >= 0) {
    const c = S.check(s, ui.tool, i);
    if (!c.ok) text = `${LEVELS[s.tiles[i].h].name}. ${c.reason}`;
    else if (ui.tool === 'rialza') text = `Da ${LEVELS[s.tiles[i].h].name.toLowerCase()} a ${LEVELS[s.tiles[i].h + 1].name.toLowerCase()} (asciutto fino a ${LEVELS[s.tiles[i].h + 1].floods} cm): ${costText(c.cost)}.`;
    else if (d) {
      const b = S.placeBonus(s, ui.tool, i), near = d.radius ? S.around(i, d.radius).filter((j) => BUILDINGS[s.tiles[j].b?.type]?.homes).length : 0;
      const parts = [LEVELS[s.tiles[i].h].name];
      if (!d.immune) parts.push(`si allaga oltre ${S.limitOf(s, i, ui.tool)} cm`);
      if (d.shelter) parts.push(`edifici protetti: ${S.sides(i).filter((j) => s.tiles[j].b && !BUILDINGS[s.tiles[j].b.type].immune).length}`);
      if (b) parts.push(`resa +${Math.round(b * 100)}%`);
      if (ui.tool === 'idrovora') parts.push(`edifici protetti: ${S.around(i, 2).filter((j) => s.tiles[j].b && !BUILDINGS[s.tiles[j].b.type].immune).length}`);
      else if (d.radius) parts.push(ui.tool === 'fornace' ? `case disturbate: ${near}` : `case servite: ${near}`);
      if (d.homes && S.around(i, 1).some((j) => s.tiles[j].b?.type === 'fornace')) parts.push('fumo della fornace');
      text = `${parts.join(' · ')}.`;
    }
  }
  el.hidden = false; html(el, text);
}

function sheet(s, ui) {
  const el = $('scheda'), i = ui.selected;
  el.hidden = i < 0;
  if (i < 0) return;
  const t = s.tiles[i], lv = LEVELS[t.h];
  const top = (h) => `<div class="testa"><h3>${h}</h3><button class="chiudi" data-act="close" aria-label="Chiudi scheda">×</button></div>`;
  const ground = t.h ? `${lv.name}: va sott’acqua oltre ${lv.floods} cm.` : 'Canale: sempre acqua.';
  const btn = (tool, label) => { const c = S.check(s, tool, i); return `<button data-act="do:${tool}" ${c.ok ? '' : 'disabled'}>${label}${c.cost && Object.keys(c.cost).length ? ` (${costText(c.cost)})` : ''}</button>`; };
  let body = '';
  if (!t.b) body = `${top(lv.name)}<p>${ground}</p>${s.chapter >= 1 && t.h < 4 ? `<div class="riga">${btn('rialza', 'Rialza')}</div>` : ''}`;
  else {
    const d = BUILDINGS[t.b.type], w = S.staffing(s).at[i] ?? 0, y = S.yieldOf(s, i, w);
    body = `${top(t.b.ruin ? `${d.name} in rovina` : d.name)}<p>${d.desc}</p>`;
    if (!d.immune) body += `<p>${t.b.ruin ? ground : `Resta all’asciutto fino a ${S.limitOf(s, i)} cm.`}</p>`;
    if (t.b.dmg && !t.b.ruin) body += `<p class="male">Danni: ${Math.round(t.b.dmg)}%. Si ripara da solo usando 1 legna al giorno.</p>`;
    if (t.b.type === 'valle') body += `<p class="num">Nella valle: <b>${Math.floor(t.b.stock)}</b> di pesce${w && t.b.stock < VALLE.max ? `, +${n1(Math.min(VALLE.max - t.b.stock, 3 + t.b.stock * 0.14))} all’alba` : ''}.</p>`;
    if (t.b.type === 'pozzo' && !t.b.ruin) body += `<p class="${t.b.dmg ? 'male' : 'num'}">${t.b.dmg ? 'Salato: per ora non serve nessuno.' : `Acqua dolce sull’isola: per ${S.water(s)} abitanti su ${s.pop}.`}</p>`;
    if (d.workers) body += `<p class="num">Al lavoro: ${w} su ${d.workers}</p>`;
    if (y) body += y.why ? `<p class="nota">${y.why}</p>` : `<p class="num">All’alba: ${Object.entries(y.out).map(([r, n]) => `+${n1(n)} ${RES[r].name.toLowerCase()}`).join(', ')}${Object.keys(y.use).length ? `, usando ${Object.entries(y.use).map(([r, n]) => `${n1(n)} ${RES[r].name.toLowerCase()}`).join(' e ')}` : ''}</p>`;
    body += '<div class="riga">';
    if (t.b.type === 'approdo') body += '<button class="pieno" data-act="market">Apri il mercato</button>';
    else {
      if (t.b.type === 'valle') body += btn('raccogli', 'Raccogli');
      if (t.b.dmg) body += btn('ripara', t.b.ruin ? 'Ricostruisci' : 'Ripara subito');
      if (d.workers && !t.b.ruin) body += `<button data-act="toggle">${t.b.off ? 'Riapri' : 'Ferma il lavoro'}</button>`;
      if (s.chapter >= 1 && !t.b.ruin && d.on.includes(t.h + 1)) body += btn('rialza', 'Rialza');
      body += btn('demolisci', t.b.ruin ? 'Sgombera' : 'Demolisci');
    }
    body += '</div>';
  }
  html(el, body);
}

/* ---------- finestre ---------- */

export function dialog(content, closable = true, view = '') {
  const d = $('finestra');
  d.dataset.view = view;
  d.dataset.closable = closable;
  d.innerHTML = content;
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}
const closeBtn = '<div class="scelte"><button class="pieno" data-act="dismiss">Torna all’isola</button></div>';

export function welcome() {
  dialog(`<h2>La marea comanda</h2>
  <p>Ogni pomeriggio l’acqua sale. Guarda il <b>bollettino</b> in alto a destra: dice quanto salirà nei prossimi giorni.</p>
  <p>Peschiere e saline stanno sulla <b>barena</b> e lavorano solo se la marea la copre. Case e botteghe vogliono terra più alta: se si allagano si rovinano.</p>
  <p>Tutto si raccoglie all’alba. Comincia da due peschiere, scegli l’edificio in basso e tocca la mappa.</p>
  <p class="piano">Trascina per spostarti, rotella o due dita per lo zoom, spazio per la pausa.</p>
  <div class="scelte"><button class="pieno" data-act="dismiss">Comincia</button></div>`);
}

export function market(s) {
  dialog(`<h2>Mercato</h2><p class="num">Hai ${n0(s.res.ducati)} ducati. Vendere tanto di una merce ne abbassa il prezzo per qualche giorno.</p>
  <table><thead><tr><th>Merce</th><th>Prezzo</th><th>Vendi</th><th>Compra</th><th>Vendi da sola</th></tr></thead><tbody class="num">
  ${GOODS.filter((r) => shown(s, r)).map((r) => { const have = Math.floor(s.res[r]), p = s.prices[r], full = s.res[r] + 1 > S.capacity(s);
    return `<tr><th scope="row"><b>${RES[r].name}</b><br>${have} di ${S.capacity(s)}</th><td>${n1(S.priceOf(s, r))} d<br><span class="${p < 0.9 ? 'male' : 'piano'}">${p < 0.9 ? 'basso' : p > 1.08 ? 'alto' : 'normale'}</span></td>
    <td><button data-act="sell:${r}:5" ${have < 1 ? 'disabled' : ''}>5</button><button data-act="sell:${r}:999" ${have < 1 ? 'disabled' : ''}>Tutto</button></td>
    <td><button data-act="buy:${r}:5" ${full || s.res.ducati < S.buyPrice(s, r) ? 'disabled' : ''} title="${n1(S.buyPrice(s, r))} ducati l’uno">5</button></td>
    <td><select data-keep="${r}" aria-label="Vendita automatica di ${RES[r].name.toLowerCase()}">${[[null, 'mai'], [0, 'tutto'], [10, 'oltre 10'], [20, 'oltre 20'], [40, 'oltre 40'], [60, 'oltre 60']].map(([v, l]) => `<option value="${v ?? ''}" ${s.keep[r] === v ? 'selected' : ''}>${l}</option>`).join('')}</select></td></tr>`; }).join('')}
  </tbody></table>${closeBtn}`);
}

export function people(s) {
  const m = S.moraleFactors(s), { free } = S.staffing(s);
  dialog(`<h2>Morale ${Math.round(s.morale)}</h2><p>Si sposta ogni giorno verso ${Math.round(m.target)}. Con il morale alto si lavora meglio, si pagano più tasse e arriva più gente.</p>
  <table class="num"><tbody>${m.list.map(([k, v]) => `<tr><td>${k}</td><td class="${v < 0 ? 'male' : ''}" style="text-align:right">${v > 0 ? '+' : '−'}${Math.abs(v)}</td></tr>`).join('')}</tbody></table>
  <p class="num">${s.pop} abitanti, ${free} senza lavoro. Tasse: ${n1(S.taxes(s))} ducati al giorno. Spese: ${n1(S.upkeep(s))}.</p>${closeBtn}`);
}

export function event(s) {
  const e = EVENTS[s.pending];
  dialog(`<h2>${e.title}</h2><p>${e.text}</p><div class="scelte">${e.choices.map((c, k) => `<button data-act="choose:${k}" ${S.choiceOk(s, c) ? '' : 'disabled'}><span>${c[0]}</span><small class="num">${effects(c[1])}</small></button>`).join('')}</div>`, false);
}

export function chapterDone(s, k) {
  const c = CHAPTERS[k], next = CHAPTERS[k + 1];
  dialog(`<h2>${c.title}: fatto</h2>${Object.keys(c.reward).length ? `<p>Da Venezia arriva un aiuto: <b>${costText(c.reward)}</b>.</p>` : ''}
  ${c.unlocks ? `<p>Ora puoi costruire: <b>${c.unlocks}</b>${k === 0 ? '. Puoi anche rialzare il terreno' : ''}.</p>` : ''}
  ${next ? `<h3>${next.title}</h3><p>${next.text}</p>${k === 1 ? '<p class="nota">D’ora in poi Venezia manda ordini a scadenza. Pagano una volta e mezza il mercato, ma chi li manca paga una penale.</p>' : ''}${k === 6 ? `<p class="nota">L’ultima marea arriva il giorno ${s.storm}, a ${STORM_PEAK} cm. Le fondamenta si allagano a 200 e due paratoie ne tolgono 60: per le case che contano servono i murazzi.</p>` : ''}${k === 2 ? `<p class="nota">L’Acqua Granda arriva alla fine del secondo autunno, il giorno ${FINAL_DAY}, a 194 cm. I dossi si allagano a 140.</p>` : ''}` : ''}${closeBtn}`);
}

const RANKS = [
  ['Serenissima', 'L’acqua è arrivata, ha guardato, è tornata indietro. A Venezia parlano della vostra isola come di un esempio.'],
  ['Gente di laguna', 'Avete perso qualcosa e salvato molto. Domattina si ricomincia, come sempre.'],
  ['Superstiti', 'Il fango è alto nelle cucine, ma i lumi sono di nuovo accesi.'],
  ['Sommersi', 'L’acqua si è presa quasi tutto. Chi è rimasto conta i pali che spuntano dal canale.'],
];
export function finale(s, last) {
  const f = last ? s.epilogo : s.finale, [name, text] = RANKS[f.rank];
  dialog(`<p class="nota">${last ? 'Dopo l’ultima marea' : 'Dopo l’Acqua Granda'} · ${S.hard(s).name}</p><div class="voto">${name}</div><p>${text}</p>
  <table class="num"><tbody><tr><td>Colmo della marea</td><td>${f.peak} cm</td></tr><tr><td>Edifici allagati</td><td>${f.hit} su ${f.all}</td></tr><tr><td>Edifici perduti</td><td>${f.lost}</td></tr><tr><td>Abitanti</td><td>${f.pop}</td></tr><tr><td>Ordini consegnati</td><td>${f.orders}</td></tr><tr><td>Cassa</td><td>${n0(f.ducati)} ducati</td></tr></tbody></table>
  ${last ? '' : `<p>Non è finita: il mare continua a salire. Il giorno ${s.storm} arriverà una marea ancora più alta.</p>`}
  <div class="scelte"><button class="pieno" data-act="dismiss">Continua a vivere sull’isola</button><button data-act="restart">Nuova isola</button></div>`);
}

export function menu(s, sound, cloud) {
  dialog(`<h2>Menu</h2><p>La partita si salva da sola a ogni alba${cloud.user ? ', anche online' : ', su questo dispositivo'}.</p><div class="scelte">
  <button class="pieno" data-act="dismiss">Torna all’isola</button><button data-act="sound">Suono: ${sound ? 'acceso' : 'spento'}</button><button data-act="level"><span>Difficoltà: ${S.hard(s).name}</span><small>tocca per cambiarla</small></button><button data-act="help">Come si gioca</button>
  ${cloud.on ? `<button data-act="online">${cloud.user ? 'Salvataggio online' : 'Accedi con Google'}</button>` : ''}<button data-act="export">Esporta il salvataggio</button><button data-act="import">Importa un salvataggio</button><button data-act="restart">Nuova partita</button></div>`);
}
export function newIsland(saved, online) {
  dialog(`<h2>Nuova isola</h2><p>Con quale mare vuoi giocare? Puoi cambiare difficoltà anche dopo, dal menu.</p>${saved ? `<p class="male">L’isola attuale verrà cancellata. Se vuoi tenerla, prima esporta il salvataggio dal menu.${online ? ' Verrà sostituita anche la partita online.' : ''}</p>` : ''}
  <div class="scelte">${DIFFICULTY.map((d, k) => `<button data-act="fresh:${k}"><span>${d.name}</span><small>${d.text}</small></button>`).join('')}<button class="pieno" data-act="dismiss">${saved ? 'Tieni questa isola' : 'Annulla'}</button></div>`);
}

/* ---------- salvataggio online ---------- */

const privacy = '<p><a href="privacy.html" target="_blank" rel="noopener">Informativa sulla privacy</a></p>';
const time = (ms) => new Date(ms).toLocaleTimeString('it-IT', { timeStyle: 'short' });
const STATUS = {
  off: () => 'Non hai fatto accesso.', wait: () => 'Collegamento in corso.',
  ok: (c) => `Salvata online alle ${time(c.savedAt)}.`, empty: () => 'Non c’è ancora nessuna partita da salvare.',
  error: () => 'Nessun collegamento. La partita resta salva in questo browser.', ask: () => 'Scegli quale partita tenere.',
  newer: () => 'La partita online viene da una versione più nuova del gioco. Ricarica la pagina.',
};
const who = (u) => u.email || u.displayName || 'account Google';

export function cover(cloud) {
  const p = $('accesso');
  p.hidden = !cloud.on;
  if (p.hidden) return;
  if (cloud.user) { p.innerHTML = '<span></span> <button data-act="online">Gestisci</button>'; p.firstChild.textContent = `Accesso fatto: ${who(cloud.user)}.`; }
  else p.innerHTML = cloud.status === 'wait' ? 'Collegamento in corso.' : 'Hai già una partita online? <button data-act="online">Accedi con Google</button>';
}
export function online(cloud) {
  if (!cloud.user) {
    dialog(`<h2>Accedi con Google</h2><p>Facoltativo: serve a ritrovare la tua isola su ogni dispositivo.</p>
    <p>Il gioco conserva online la tua partita. Google Firebase conserva anche nome, email e foto del tuo account. Puoi cancellare tutto da questa finestra.</p>${privacy}
    <p id="esito" class="nota" role="status"></p><div class="scelte"><button class="pieno" id="google" data-act="login" disabled>Continua con Google</button><button data-act="dismiss">Non ora</button></div>`, true, 'login');
    return;
  }
  dialog(`<h2>Salvataggio online</h2><p><b id="chi"></b><br><span role="status">${(STATUS[cloud.status] ?? STATUS.wait)(cloud)}</span></p>${privacy}
  <div class="scelte"><button class="pieno" data-act="dismiss">Chiudi</button><button data-act="cloudsave">Salva online ora</button><button data-act="logout">Esci</button><button data-act="erase">Cancella i dati online</button></div>`, true, 'online');
  $('chi').textContent = who(cloud.user);
}
export function erase() {
  dialog(`<h2>Cancellare i dati online?</h2><p>Cancelliamo la partita online e il tuo accesso. La partita in questo browser resta. Google può chiederti di accedere di nuovo.</p>
  <p id="esito" class="nota" role="status"></p><div class="scelte"><button data-act="eraseyes" id="google">Sì, cancella</button><button class="pieno" data-act="dismiss">Annulla</button></div>`, true, 'erase');
}
export function outcome(text, ready = true) {
  if ($('esito')) $('esito').textContent = text;
  if ($('google')) $('google').disabled = !ready;
}
export function which(here, there) {
  const card = (s, title, v) => `<button data-act="keep:${v}"><b>${title}</b><span>${S.dateLabel(s.day)}</span><span>${s.pop} abitanti, ${n0(s.res.ducati)} ducati</span><span>${s.last ? `Ultimo gioco: ${new Date(s.last).toLocaleString('it-IT', { dateStyle: 'medium', timeStyle: 'short' })}` : ''}</span></button>`;
  dialog(`<h2>Quale isola tieni?</h2><p>Le due partite sono diverse. Quella che non scegli viene sostituita.</p><div class="copie">${card(here, 'In questo browser', 'local')}${card(there, 'Online', 'online')}</div>`, false, 'which');
}
export function elsewhere() {
  dialog('<h2>Barena è aperta in un’altra scheda</h2><p>Per non perdere nulla si gioca in una scheda alla volta.</p><div class="scelte"><button class="pieno" data-act="reload">Gioca qui</button></div>', false, 'elsewhere');
}
