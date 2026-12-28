// Tutti i numeri e i testi del gioco: per ribilanciare basta toccare questo file.

export const N = 13;                    // lato della griglia
export const DAY_SECONDS = 24;          // durata di un giorno a velocità 1×
export const PEAK_AT = 0.6;             // momento del giorno in cui la marea è al colmo
export const FINAL_DAY = 49;            // giorno dell'Acqua Granda
export const FINAL_PEAK = 194;          // la quota vera del 4 novembre 1966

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
};
export const GOODS = ['legna', 'pesce', 'sale', 'vetro'];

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
  magazzino: {
    name: 'Magazzino', cost: { ducati: 40, legna: 15 }, on: [2, 3, 4], storage: 60, chapter: 1,
    desc: '+60 di spazio per ogni merce.',
  },
  fornace: {
    name: 'Fornace', cost: { ducati: 90, legna: 20 }, on: [2, 3, 4], workers: 2, upkeep: 3, chapter: 2,
    use: { legna: 3, sale: 2 }, out: { vetro: 2 }, radius: 1,
    desc: 'Fonde legna e sale in vetro. Il fumo infastidisce le case accanto.',
  },
  palafitta: {
    name: 'Palafitta', cost: { ducati: 45, legna: 18 }, on: [0, 1], homes: 3, stands: 180, chapter: 2,
    desc: 'Casa per 3 sull’acqua. Regge fino a 180 cm.',
  },
  paratoia: {
    name: 'Paratoia', cost: { ducati: 480, legna: 60, vetro: 20 }, on: [0], upkeep: 3, immune: true, max: 2, chapter: 3,
    desc: 'Toglie 30 cm alle maree sopra i 100. Se ne possono costruire 2.',
  },
  campanile: {
    name: 'Campanile', cost: { ducati: 320, legna: 50, vetro: 25 }, on: [2, 3, 4], immune: true, max: 1, chapter: 3,
    desc: 'La campana avvisa tutti: danni da acqua −40%, morale +10.',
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
  { ducati: 45, legna: 8 },
  { ducati: 75, legna: 12 },
];

const count = (s, type) => s.tiles.filter((t) => t.b?.type === type && !t.b.ruin).length;

export const CHAPTERS = [
  {
    title: 'La prima marea',
    text: 'Quattro persone, un casone, un approdo. Date all’isola di che mangiare.',
    goals: [
      ['Costruisci 2 peschiere', (s) => [count(s, 'peschiera'), 2]],
      ['Pianta le tamerici', (s) => [count(s, 'tamerici'), 1]],
      ['Costruisci un altro casone', (s) => [count(s, 'casone'), 2]],
    ],
    reward: { ducati: 60, legna: 20 },
    unlocks: 'Salina, Osteria, Magazzino',
  },
  {
    title: 'Oro bianco',
    text: 'Venezia compra tutto il sale che trova. Le saline vicine tra loro rendono di più.',
    goals: [
      ['Arriva a 10 abitanti', (s) => [s.pop, 10]],
      ['Costruisci 2 saline', (s) => [count(s, 'salina'), 2]],
      ['Vendi 15 di sale al mercato', (s) => [Math.floor(s.stats.sold.sale), 15]],
    ],
    reward: { ducati: 90, legna: 25 },
    unlocks: 'Fornace, Palafitta',
  },
  {
    title: 'Sabbia e fuoco',
    text: 'Un maestro vetraio lascia Murano per l’isola. Tenete la fornace lontana dalle case.',
    goals: [
      ['Costruisci una fornace', (s) => [count(s, 'fornace'), 1]],
      ['Produci 12 di vetro', (s) => [Math.floor(s.stats.made.vetro), 12]],
      ['Arriva a 16 abitanti', (s) => [s.pop, 16]],
    ],
    reward: { ducati: 150, legna: 30 },
    unlocks: 'Paratoia, Campanile',
  },
  {
    title: 'L’Acqua Granda',
    text: 'I vecchi la sentono arrivare. Alzate le case, chiudete le bocche, suonate le campane.',
    goals: [
      ['Costruisci una paratoia o il campanile', (s) => [count(s, 'paratoia') + count(s, 'campanile'), 1]],
      ['Supera l’Acqua Granda', (s) => [s.finale ? 1 : 0, 1]],
    ],
    reward: {},
    unlocks: null,
  },
];

// Ogni scelta: [testo, effetti, esito]. Effetti: merci, pop, mood (morale temporaneo).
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
};
