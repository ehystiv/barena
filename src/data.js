// Tutti i numeri e i testi del gioco: per ribilanciare basta toccare questo file.

export const N = 13;                    // lato della griglia
export const DAY_SECONDS = 24;          // durata di un giorno a velocità 1×
export const PEAK_AT = 0.6;             // momento del giorno in cui la marea è al colmo
export const FINAL_DAY = 49;            // giorno dell'Acqua Granda
export const FINAL_PEAK = 194;          // la quota vera del 4 novembre 1966
export const STORM_DAY = 105;           // seconda prova: fine del quarto autunno
export const STORM_PEAK = 270;          // con due paratoie resta a 210: le fondamenta da sole non bastano
export const RISE = 8;                  // dal terzo anno il mare guadagna questi cm all'anno

// tide: cm in più ogni giorno; harm: danni da acqua; food: cibo a testa; price: prezzi di vendita; crowd: morale perso per ogni abitante oltre i 14;
// grow: rincaro per ogni edificio uguale già costruito; wear: ducati al giorno per ogni edificio oltre i 12; market: quanto in fretta risalgono i prezzi.
export const DIFFICULTY = [
  { name: 'Bonaccia', text: 'Per imparare le maree', tide: 0, harm: 1, food: 1, price: 1, crowd: 0.3, grow: 0.04, wear: 0.5, market: 0.12, ducati: 130 },
  { name: 'Marea viva', text: 'La partita consigliata', tide: 6, harm: 1.25, food: 1.2, price: 0.85, crowd: 0.6, grow: 0.08, wear: 1.2, market: 0.08, ducati: 110 },
  { name: 'Acqua grossa', text: 'Ogni errore si paga', tide: 12, harm: 1.4, food: 1.35, price: 0.75, crowd: 0.9, grow: 0.12, wear: 1.8, market: 0.06, ducati: 95 },
];

export const SEASONS = ['Primavera', 'Estate', 'Autunno', 'Inverno'];
export const SEASON_DAYS = 7;

// Quota (cm) oltre la quale ogni livello di terreno va sott'acqua.
export const LEVELS = [
  { name: 'Canale', floods: -Infinity },
  { name: 'Barena', floods: 40 },
  { name: 'Terra bassa', floods: 100 },
  { name: 'Dosso', floods: 140 },
  { name: 'Fondamenta', floods: 200 },
];

export const RES = {
  ducati: { name: 'Ducati', color: '#c99a2e' },
  legna: { name: 'Legna', color: '#8a5a35', price: 4 },
  pesce: { name: 'Cibo', color: '#4a8f9b', price: 3 },
  sale: { name: 'Sale', color: '#f7f8f4', price: 7 },
  vetro: { name: 'Vetro', color: '#b03a63', price: 20 },
  merletto: { name: 'Merletto', color: '#cfc3e6', price: 32 },
};
export const GOODS = ['legna', 'pesce', 'sale', 'vetro', 'merletto'];

export const RAIN = 12;                 // abitanti che bastano a sé stessi con l'acqua piovana
export const VALLE = { max: 90, escape: 110 }; // pesce massimo in una valle, e marea che lo libera

export const BUILDINGS = {
  casone: {
    name: 'Casone', cost: { ducati: 25, legna: 8 }, on: [2, 3, 4], homes: 4, chapter: 0,
    desc: 'Casa di canna e mattoni per 4 abitanti. Teme l’acqua.',
  },
  peschiera: {
    name: 'Peschiera', cost: { ducati: 20, legna: 6 }, on: [1], workers: 2, chapter: 0,
    out: { pesce: 6 }, needsTide: true, immune: true, season: [1, 1, 1.1, 0.8],
    desc: 'Lavora solo se la marea copre la barena. +15% per ogni canale accanto.',
  },
  orto: {
    name: 'Orto', cost: { ducati: 15, legna: 3 }, on: [2, 3, 4], workers: 1, chapter: 0,
    out: { pesce: 4 }, season: [1.1, 1.3, 0.9, 0.3],
    desc: 'Carciofi e verdure. +25% per ogni casa accanto. D’inverno rende poco.',
  },
  tamerici: {
    name: 'Tamerici', cost: { ducati: 15 }, on: [1, 2, 3], workers: 1, chapter: 0,
    out: { legna: 3.5 }, immune: true,
    desc: 'Danno legna. Crescono anche nell’acqua salata.',
  },
  salina: {
    name: 'Salina', cost: { ducati: 35, legna: 5 }, on: [1], workers: 2, chapter: 1,
    out: { sale: 3 }, needsTide: true, immune: true, season: [1, 1.7, 0.8, 0.4],
    desc: 'La marea la riempie, il sole la asciuga. +20% per ogni salina accanto.',
  },
  osteria: {
    name: 'Osteria', cost: { ducati: 50, legna: 15 }, on: [2, 3, 4], workers: 1, upkeep: 2, chapter: 1, radius: 2,
    desc: 'Alza il morale delle case entro 2 caselle.',
  },
  pozzo: {
    name: 'Pozzo', cost: { ducati: 45, legna: 6 }, on: [2, 3, 4], water: 12, chapter: 1,
    desc: 'Acqua dolce per 12 abitanti. Se si allaga diventa salato finché non è riparato.',
  },
  magazzino: {
    name: 'Magazzino', cost: { ducati: 40, legna: 15 }, on: [2, 3, 4], storage: 60, chapter: 1,
    desc: '+60 di spazio per ogni merce.',
  },
  fornace: {
    name: 'Fornace', cost: { ducati: 90, legna: 20 }, on: [2, 3, 4], workers: 2, upkeep: 3, chapter: 2,
    use: { legna: 3, sale: 2 }, out: { vetro: 2 }, radius: 1,
    desc: 'Fonde legna e sale in vetro. Il fumo infastidisce le case accanto.',
  },
  valle: {
    name: 'Valle da pesca', cost: { ducati: 70, legna: 18 }, on: [1], workers: 1, immune: true, chapter: 2,
    desc: 'Il pesce cresce ogni giorno, sempre più in fretta: raccoglilo quando vuoi. Una marea oltre i 110 cm lo libera tutto.',
  },
  mareografo: {
    name: 'Mareografo', cost: { ducati: 130, legna: 12, vetro: 4 }, on: [0, 1], workers: 1, immune: true, max: 1, chapter: 2,
    desc: 'Finché qualcuno ci lavora, le previsioni del bollettino sono esatte.',
  },
  palafitta: {
    name: 'Palafitta', cost: { ducati: 45, legna: 18 }, on: [0, 1], homes: 3, stands: 180, chapter: 2,
    desc: 'Casa per 3 sull’acqua. Regge fino a 180 cm.',
  },
  mulino: {
    name: 'Mulino di marea', cost: { ducati: 110, legna: 30 }, on: [0, 1], workers: 1, stands: 125, chapter: 3,
    out: { pesce: 7 }, needsTide: true,
    desc: 'Macina con la corrente: più alta è la marea, più farina fa. Oltre i 125 cm si rompe.',
  },
  paratoia: {
    name: 'Paratoia', cost: { ducati: 480, legna: 60, vetro: 20 }, on: [0], upkeep: 3, immune: true, max: 2, chapter: 3,
    desc: 'Toglie 30 cm alle maree sopra i 100. Se ne possono costruire 2.',
  },
  campanile: {
    name: 'Campanile', cost: { ducati: 320, legna: 50, vetro: 25 }, on: [2, 3, 4], immune: true, max: 1, chapter: 3,
    desc: 'La campana avvisa tutti: danni da acqua −40%, morale +10.',
  },
  merletti: {
    name: 'Merlettaie', cost: { ducati: 220, legna: 30, vetro: 8 }, on: [2, 3, 4], workers: 3, upkeep: 4, chapter: 4,
    out: { merletto: 1.5 },
    desc: 'Ago, filo e buona luce: +15% per ogni lato senza edifici.',
  },
  idrovora: {
    name: 'Idrovora', cost: { ducati: 260, legna: 40, vetro: 6 }, on: [2, 3, 4], upkeep: 5, immune: true, chapter: 4, radius: 2,
    desc: 'Entro 2 caselle dimezza i danni da acqua e all’alba asciuga tutto senza usare legna.',
  },
  squero: {
    name: 'Squero', cost: { ducati: 300, legna: 60 }, on: [1], workers: 2, upkeep: 3, immune: true, max: 1, chapter: 5,
    desc: 'Barche veloci: i nuovi ordini da Venezia durano 3 giorni in più e pagano il 20% in più.',
  },
  murazzo: {
    name: 'Murazzo', cost: { ducati: 170, legna: 15 }, on: [1, 2, 3], immune: true, chapter: 6, shelter: 25,
    desc: 'Muro di pietra d’Istria: gli edifici sui 4 lati reggono 25 cm in più.',
  },
  approdo: {
    name: 'Approdo', on: [], immune: true, chapter: 99,
    desc: 'Da qui partono e arrivano le merci. Tocca per aprire il mercato.',
  },
};

// Costo per alzare una casella dal livello indicato al successivo.
export const RAISE = [
  { ducati: 20, legna: 4 },
  { ducati: 26, legna: 5 },
  { ducati: 60, legna: 10 },
  { ducati: 130, legna: 18 },
];

const count = (s, type) => s.tiles.filter((t) => t.b?.type === type && !t.b.ruin).length;

export const CHAPTERS = [
  {
    title: 'La prima marea',
    text: 'Quattro persone, un casone, un approdo. Date all’isola di che mangiare.',
    goals: [
      ['Costruisci 2 peschiere', (s) => [count(s, 'peschiera'), 2]],
      ['Raccogli 35 di cibo', (s) => [Math.floor(s.stats.made.pesce), 35]],
      ['Pianta le tamerici', (s) => [count(s, 'tamerici'), 1]],
      ['Costruisci un altro casone', (s) => [count(s, 'casone'), 2]],
    ],
    reward: { ducati: 60, legna: 20 },
    unlocks: 'Salina, Osteria, Pozzo, Magazzino',
  },
  {
    title: 'Oro bianco',
    text: 'Venezia compra tutto il sale che trova. Le saline vicine tra loro rendono di più.',
    goals: [
      ['Arriva a 12 abitanti', (s) => [s.pop, 12]],
      ['Scava un pozzo', (s) => [count(s, 'pozzo'), 1]],
      ['Costruisci 2 saline', (s) => [count(s, 'salina'), 2]],
      ['Vendi 40 di sale', (s) => [Math.floor(s.stats.sold.sale), 40]],
    ],
    reward: { ducati: 90, legna: 25 },
    unlocks: 'Fornace, Palafitta, Valle da pesca, Mareografo',
  },
  {
    title: 'Sabbia e fuoco',
    text: 'Un maestro vetraio lascia Murano per l’isola. Tenete la fornace lontana dalle case.',
    goals: [
      ['Costruisci una fornace', (s) => [count(s, 'fornace'), 1]],
      ['Produci 20 di vetro', (s) => [Math.floor(s.stats.made.vetro), 20]],
      ['Arriva a 20 abitanti', (s) => [s.pop, 20]],
    ],
    reward: { ducati: 150, legna: 30 },
    unlocks: 'Paratoia, Campanile, Mulino di marea',
  },
  {
    title: 'L’Acqua Granda',
    text: 'I vecchi la sentono arrivare. Alzate le case, chiudete le bocche, suonate le campane.',
    goals: [
      ['Costruisci una paratoia o il campanile', (s) => [count(s, 'paratoia') + count(s, 'campanile'), 1]],
      ['Consegna 3 ordini a Venezia', (s) => [s.stats.orders, 3]],
      ['Supera l’Acqua Granda', (s) => [s.finale ? 1 : 0, 1]],
    ],
    reward: { ducati: 120, legna: 40 },
    unlocks: 'Merlettaie, Idrovora',
  },
  {
    title: 'Dopo il fango',
    text: 'L’acqua è scesa, ma il mare no: ogni anno le maree saranno più alte. Rimettete in piedi l’isola.',
    goals: [
      ['Edifici senza danni', (s) => { const all = s.tiles.filter((t) => t.b); return [all.filter((t) => !t.b.dmg && !t.b.ruin).length, all.length]; }],
      ['Produci 25 di merletto', (s) => [Math.floor(s.stats.made.merletto), 25]],
      ['Arriva a 28 abitanti', (s) => [s.pop, 28]],
    ],
    reward: { ducati: 200, legna: 40 },
    unlocks: 'Squero',
  },
  {
    title: 'Le barche lunghe',
    text: 'A Venezia il vostro nome gira. Chi consegna sempre in tempo diventa indispensabile.',
    goals: [
      ['Costruisci lo squero', (s) => [count(s, 'squero'), 1]],
      ['Consegna 10 ordini a Venezia', (s) => [s.stats.orders, 10]],
      ['Metti da parte 2000 ducati', (s) => [Math.floor(s.res.ducati), 2000]],
    ],
    reward: { legna: 60, vetro: 10 },
    unlocks: 'Murazzo',
  },
  {
    title: 'Pietra d’Istria',
    text: 'I dossi non bastano più. Servono muri, e gente che abbia voglia di restarci dietro.',
    goals: [
      ['Costruisci 4 murazzi', (s) => [count(s, 'murazzo'), 4]],
      ['Arriva a 34 abitanti', (s) => [s.pop, 34]],
      ['Porta il morale a 70', (s) => [Math.round(s.morale), 70]],
    ],
    reward: { ducati: 300, legna: 60 },
    unlocks: null,
  },
  {
    title: 'L’ultima marea',
    text: 'Più alta di quella che i vecchi raccontano. Nessuna isola l’ha mai vista passare.',
    goals: [['Supera l’ultima marea', (s) => [s.epilogo ? 1 : 0, 1]]],
    reward: {},
    unlocks: null,
  },
];

// Ogni scelta: [testo, effetti, esito]. Effetti: merci, pop, mood (morale temporaneo).
// `when` limita quando un evento può capitare.
export const EVENTS = {
  pittore: {
    title: 'Il pittore', text: 'Un forestiero col cavalletto chiede di restare qualche giorno. Dice che qui la luce arriva due volte: dal cielo e dall’acqua.',
    choices: [
      ['Ospitalo a tavola', { pesce: -8, mood: 14 }, 'Ha dipinto tutti. Nessuno si riconosce, tutti sono contenti.'],
      ['Fagli pagare l’alloggio', { ducati: 30, mood: -4 }, 'Ha pagato e ha dipinto solo le barche.'],
    ],
  },
  relitto: {
    title: 'Un relitto in secca', text: 'La bassa marea ha scoperto un vecchio trabaccolo. Il fasciame è ancora buono.',
    choices: [
      ['Smontalo per la legna', { legna: 24 }, 'Rovere di cent’anni. Profuma ancora di pece.'],
      ['Cerca nella stiva', { ducati: 45 }, 'Sotto la zavorra c’era un sacchetto di monete.'],
    ],
  },
  famiglia: {
    title: 'Una famiglia da Pellestrina', text: 'Tre persone, due sacchi e una gallina. La loro casa non c’è più.',
    choices: [
      ['Fate posto', { pop: 3, pesce: -6, mood: 5 }, 'La gallina ha già scelto dove dormire.'],
      ['Date loro provviste', { pesce: -10, mood: 3 }, 'Sono ripartiti all’alba, salutando.'],
    ],
  },
  gabelliere: {
    title: 'Il gabelliere', text: 'Un funzionario della Serenissima sfoglia i vostri registri e scuote la testa.',
    choices: [
      ['Paga la gabella', { ducati: -35 }, 'Ha contato le monete due volte.'],
      ['Offrigli un regalo di sale', { sale: -8, mood: 2 }, 'I registri, a guardarli meglio, erano in ordine.'],
      ['Nascondi i registri', { mood: -12 }, 'È andato via, ma tornerà. Lo sanno tutti.'],
    ],
  },
  anguille: {
    title: 'La fraima', text: 'Notte senza luna: le anguille scendono verso il mare tutte insieme.',
    choices: [
      ['Tutti alle reti', { pesce: 28, mood: -4 }, 'Braccia a pezzi, barili pieni.'],
      ['Lasciale passare', { mood: 8 }, 'Si sono fermati sull’argine a guardarle.'],
    ],
  },
  dogaressa: {
    title: 'Un ordine da Palazzo', text: 'Servono calici per una festa. Pagano bene, ma li vogliono subito.',
    choices: [
      ['Consegna 6 di vetro', { vetro: -6, ducati: 180 }, 'Si dice che ne abbiano già rotti due.'],
      ['Rifiuta con garbo', { mood: 2 }, 'Il messo ha accettato un bicchiere d’acqua.'],
    ],
  },
  nebbia: {
    title: 'Caligo', text: 'Tre giorni di nebbia fitta. Si sente una barca che chiama, ma non si vede.',
    choices: [
      ['Accendi i fuochi', { legna: -10, ducati: 35, mood: 5 }, 'Era un mercante. Ha lasciato una borsa sul molo.'],
      ['Aspetta che passi', { mood: -6 }, 'La voce ha smesso verso sera.'],
    ],
  },
  sagra: {
    title: 'La sagra', text: 'I ragazzi vogliono una festa con le barche illuminate, come quando c’erano i nonni.',
    choices: [
      ['Festa grande', { ducati: -30, pesce: -10, mood: 24 }, 'Le lanterne galleggiavano fino al mattino.'],
      ['Quest’anno no', { mood: -7 }, 'Qualcuno ha acceso una lanterna lo stesso.'],
    ],
  },
  squerarolo: {
    title: 'Lo squerarolo', text: 'Un maestro d’ascia ha troppo legname e troppo poco sale.',
    choices: [
      ['Scambia 10 di sale con 30 di legna', { sale: -10, legna: 30 }, 'Ha scaricato tutto da solo, fischiando.'],
      ['Compra 15 di legna a 40 ducati', { ducati: -40, legna: 15 }, 'Affare fatto con una stretta di mano.'],
      ['Non serve', {}, 'Ha ripreso il remo.'],
    ],
  },
  granchi: {
    title: 'Tempo di moeche', text: 'I granchi stanno cambiando il guscio. Per pochi giorni valgono oro.',
    choices: [
      ['Vendile al mercato', { ducati: 48 }, 'Finite prima di mezzogiorno.'],
      ['Friggile per tutti', { pesce: 8, mood: 12 }, 'L’odore è arrivato fino a Burano.'],
    ],
  },
  frodo: {
    title: 'Reti di frodo', text: 'Barche senza lume pescano di notte davanti alle vostre peschiere.', when: (s) => s.chapter >= 2,
    choices: [
      ['Paga due guardiani', { ducati: -70 }, 'Due notti di guardia e non si sono più visti.'],
      ['Lascia correre', { pesce: -24, mood: -4 }, 'Al mattino le reti erano vuote.'],
    ],
  },
  febbre: {
    title: 'Febbre di laguna', text: 'Mezza isola è a letto. Il medico di Chioggia può venire, ma non per niente.', when: (s) => s.chapter >= 3 && s.pop > 14,
    choices: [
      ['Chiama il medico', { ducati: -110, mood: 6 }, 'È rimasto tre giorni e ha dormito in barca.'],
      ['Brodo e pazienza', { pesce: -18, pop: -2, mood: -8 }, 'Due letti sono rimasti vuoti.'],
    ],
  },
  legname: {
    title: 'Teredini', text: 'I vermi del legno hanno bucato i pali dell’approdo. Bisogna cambiarli prima che cedano.', when: (s) => s.chapter >= 2,
    choices: [
      ['Cambia i pali', { legna: -26 }, 'I pali vecchi sembravano spugne.'],
      ['Fallo fare a Venezia', { ducati: -95 }, 'Sono arrivati in sei e hanno finito in un giorno.'],
    ],
  },
  contessa: {
    title: 'Il velo della contessa', text: 'Si sposa fra una settimana e ha visto i merletti dell’isola.', when: (s) => s.res.merletto >= 8,
    choices: [
      ['Consegna 8 di merletto', { merletto: -8, ducati: 420 }, 'Il velo era più lungo della gondola.'],
      ['Le merlettaie sono stanche', { mood: 8 }, 'Hanno chiuso le finestre e dormito fino a mezzogiorno.'],
    ],
  },
  ingegnere: {
    title: 'L’ingegnere', text: 'Misura l’acqua con un’asta dipinta e scrive numeri che non gli piacciono.', when: (s) => s.chapter >= 4,
    choices: [
      ['Finanzia le misure', { ducati: -150, mood: 12 }, 'Sapere quanto sale fa meno paura che non saperlo.'],
      ['Mandalo via', { mood: -8 }, 'Ha lasciato l’asta piantata nel fango.'],
    ],
  },
  partenze: {
    title: 'La fabbrica in terraferma', text: 'A Marghera cercano operai. Pagano ogni settimana, e lì non si allaga.', when: (s) => s.chapter >= 4 && s.pop > 20,
    choices: [
      ['Aumenta le paghe', { ducati: -200, mood: 6 }, 'Hanno disfatto le valigie.'],
      ['Chi vuole andare, vada', { pop: -3, mood: -4 }, 'Hanno salutato dalla barca senza voltarsi.'],
    ],
  },
};
