// Unico punto che sa CHI gioca e DOVE si salva. Il resto del gioco usa solo `session.store`.
// Per il login Google basta aggiungere qui un archivio con gli stessi tre metodi (vedi README).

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

export async function openSession() {
  const user = { id: 'ospite', name: 'Ospite' };
  return { user, store: new LocalStore(user.id) };
}

export const prefs = {
  get sound() { try { return localStorage.getItem('barena:suono') !== 'no'; } catch { return true; } },
  set sound(v) { try { localStorage.setItem('barena:suono', v ? 'si' : 'no'); } catch { /* ignora */ } },
};
