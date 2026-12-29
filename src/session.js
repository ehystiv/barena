// Salvataggio nel browser: è sempre la prima copia della partita. Quella online (cloud.js) la segue.

export class LocalStore {
  constructor(userId) { this.key = `barena:salvataggio:${userId}`; }
  async load() {
    try { return JSON.parse(localStorage.getItem(this.key)); } catch { return null; }
  }
  async save(state) {
    try { localStorage.setItem(this.key, JSON.stringify(state)); return true; } catch { return false; }
  }
  async clear() { try { localStorage.removeItem(this.key); } catch { /* archivio non disponibile */ } }
}

export const store = new LocalStore('ospite');

// Una sola scheda alla volta: due partite aperte si sovrascriverebbero a vicenda.
export function onOtherTab(f) {
  const TAB = 'barena:scheda', id = Math.random().toString(36).slice(2);
  try { localStorage.setItem(TAB, id); } catch { return; }
  addEventListener('storage', (e) => { if (e.key === TAB && e.newValue && e.newValue !== id) f(); });
}

export const prefs = {
  get sound() { try { return localStorage.getItem('barena:suono') !== 'no'; } catch { return true; } },
  set sound(v) { try { localStorage.setItem('barena:suono', v ? 'si' : 'no'); } catch { /* ignora */ } },
};
