/*
 * Camada de dados.
 * Hoje tudo fica no localStorage do aparelho. A interface é assíncrona de propósito:
 * para adicionar login/cadastro no futuro, basta criar outro "adapter" (ex.: Supabase,
 * Firebase ou uma API própria) com os mesmos métodos e trocar em Store.use(...).
 */
(function () {
  const KEY = 'meusgastos.v1';

  const DEFAULT_TAGS = [
    { id: 'mercado', name: 'Mercado', type: 'despesa', color: '#f59e0b' },
    { id: 'farmacia', name: 'Farmácia', type: 'despesa', color: '#ef4444' },
    { id: 'educacao', name: 'Educação', type: 'despesa', color: '#3b82f6' },
    { id: 'terceiros', name: 'Terceiros', type: 'despesa', color: '#a855f7' },
    { id: 'contas', name: 'Contas da casa', type: 'despesa', color: '#06b6d4' },
    { id: 'moradia', name: 'Moradia', type: 'despesa', color: '#64748b' },
    { id: 'transporte', name: 'Transporte', type: 'despesa', color: '#10b981' },
    { id: 'beleza', name: 'Beleza', type: 'despesa', color: '#ec4899' },
    { id: 'lazer', name: 'Lazer', type: 'despesa', color: '#84cc16' },
    { id: 'outros', name: 'Outros', type: 'despesa', color: '#9ca3af' },
    { id: 'salario', name: 'Salário', type: 'receita', color: '#16a34a' },
    { id: 'extra', name: 'Renda extra', type: 'receita', color: '#22c55e' },
    { id: 'reembolso', name: 'Reembolso', type: 'receita', color: '#4ade80' },
  ];

  function emptyDb() {
    return { version: 1, transactions: [], tags: DEFAULT_TAGS.slice(), settings: {} };
  }

  const LocalAdapter = {
    _db: null,
    _load() {
      if (this._db) return this._db;
      try {
        const raw = localStorage.getItem(KEY);
        this._db = raw ? JSON.parse(raw) : emptyDb();
      } catch (e) {
        this._db = emptyDb();
      }
      if (!this._db.tags || !this._db.tags.length) this._db.tags = DEFAULT_TAGS.slice();
      this._db.settings = this._db.settings || {};
      return this._db;
    },
    _save() { localStorage.setItem(KEY, JSON.stringify(this._db)); },

    async listTransactions() { return this._load().transactions.slice(); },
    async saveTransaction(tx) {
      const db = this._load();
      const i = db.transactions.findIndex(t => t.id === tx.id);
      tx.updatedAt = new Date().toISOString();
      if (i >= 0) db.transactions[i] = tx; else db.transactions.push(tx);
      this._save();
      return tx;
    },
    async saveMany(list) {
      const db = this._load();
      list.forEach(t => { t.updatedAt = new Date().toISOString(); db.transactions.push(t); });
      this._save();
    },
    async deleteTransaction(id) {
      const db = this._load();
      db.transactions = db.transactions.filter(t => t.id !== id);
      this._save();
    },
    async listTags() { return this._load().tags.slice(); },
    async saveTags(tags) { this._load().tags = tags; this._save(); },
    async getSettings() { return Object.assign({}, this._load().settings); },
    async saveSettings(s) { this._load().settings = s; this._save(); },
    async exportAll() { return JSON.parse(JSON.stringify(this._load())); },
    async importAll(data) {
      if (!data || !Array.isArray(data.transactions)) throw new Error('Arquivo inválido');
      const settings = this._load().settings; // mantém o PIN atual
      this._db = Object.assign(emptyDb(), data, { settings });
      this._save();
    },
    async wipe() { const s = this._load().settings; this._db = emptyDb(); this._db.settings = s; this._save(); },
  };

  let adapter = LocalAdapter;

  window.Store = new Proxy({}, {
    get(_, prop) {
      if (prop === 'use') return (a) => { adapter = a; };
      if (prop === 'uid') return () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      const fn = adapter[prop];
      return typeof fn === 'function' ? fn.bind(adapter) : fn;
    },
  });
})();
