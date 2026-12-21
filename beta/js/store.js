/* Minhas Finanças (versão Beta) © 2026 Maicon (github.com/maicon-ls). Todos os direitos reservados. Cópia para teste interno; não redistribuir nem modificar sem autorização do autor. */
/*
 * Camada de dados.
 * Hoje tudo fica no localStorage do aparelho. A interface é assíncrona de propósito:
 * para adicionar login/cadastro no futuro, basta criar outro "adapter" (ex.: Supabase,
 * Firebase ou uma API própria) com os mesmos métodos e trocar em Store.use(...).
 */
(function () {
  const KEY = 'meusgastos.beta.v1'; // separado do app oficial

  const DEFAULT_TAGS = [
    { id: 'mercado', name: 'Mercado', type: 'despesa', color: '#E0A526' },
    { id: 'farmacia', name: 'Farmácia', type: 'despesa', color: '#D9566B' },
    { id: 'educacao', name: 'Educação', type: 'despesa', color: '#3F7CC4' },
    { id: 'terceiros', name: 'Terceiros', type: 'despesa', color: '#8A6FD1' },
    { id: 'contas', name: 'Contas da casa', type: 'despesa', color: '#2BA8A0' },
    { id: 'moradia', name: 'Moradia', type: 'despesa', color: '#235347' },
    { id: 'transporte', name: 'Transporte', type: 'despesa', color: '#F08A3C' },
    { id: 'beleza', name: 'Beleza', type: 'despesa', color: '#E57BB0' },
    { id: 'lazer', name: 'Lazer', type: 'despesa', color: '#8EB69B' },
    { id: 'outros', name: 'Outros', type: 'despesa', color: '#9AA5A0' },
    { id: 'salario', name: 'Salário', type: 'receita', color: '#235347' },
    { id: 'extra', name: 'Renda extra', type: 'receita', color: '#8EB69B' },
    { id: 'reembolso', name: 'Reembolso', type: 'receita', color: '#2BA8A0' },
    { id: 'terceiros-in', name: 'Devolução de terceiros', type: 'receita', color: '#8A6FD1' },
    { id: 'investimento', name: 'Investimentos', type: 'investimento', color: '#2F6F5E' },
    { id: 'reserva', name: 'Reserva de emergência', type: 'investimento', color: '#4C9A7A' },
    { id: 'previdencia', name: 'Previdência', type: 'investimento', color: '#7A9A3A' },
  ];


  // Validação de dados vindos de backup (arquivo pode ter sido alterado)
  const TYPES = ['despesa', 'receita', 'investimento'];
  const isColor = (c) => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c);
  const str = (v, n) => String(v == null ? '' : v).slice(0, n || 200);
  function cleanTag(t) {
    if (!t || typeof t !== 'object' || !t.id) return null;
    return { id: str(t.id, 60), name: str(t.name, 60) || 'Sem nome', type: TYPES.includes(t.type) ? t.type : 'despesa', color: isColor(t.color) ? t.color : '#9AA5A0' };
  }
  function cleanTx(t) {
    if (!t || typeof t !== 'object' || !t.id || !TYPES.includes(t.type)) return null;
    if (typeof t.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(t.date)) return null;
    if (!Number.isFinite(t.amount) || t.amount < 0 || t.amount > 1e12) return null;
    const o = {};
    Object.keys(t).forEach((k) => {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') return;
      const v = t[k];
      if (typeof v === 'string') o[k] = v.slice(0, 300);
      else if (typeof v === 'boolean' || v === null) o[k] = v;
      else if (typeof v === 'number' && Number.isFinite(v)) o[k] = v;
      else if (k === 'inst' && v && Number.isFinite(v.n) && Number.isFinite(v.of)) o[k] = { n: v.n, of: v.of };
    });
    o.id = str(t.id, 60); o.type = t.type; o.date = t.date; o.amount = Math.round(t.amount);
    return o;
  }

  function cleanBackup(data) {
    if (!data || typeof data !== 'object' || !Array.isArray(data.transactions) || data.transactions.length > 200000) throw new Error('Arquivo inválido');
    if (data.tags != null && !Array.isArray(data.tags)) throw new Error('Arquivo inválido');
    const transactions = data.transactions.map(cleanTx);
    if (transactions.some((t) => !t)) throw new Error('Arquivo inválido');
    return { version: 1, transactions, tags: (data.tags || []).map(cleanTag).filter(Boolean) };
  }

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
      if (Array.isArray(this._db.tags)) this._db.tags = this._db.tags.map(cleanTag).filter(Boolean);
      if (!this._db.tags || !this._db.tags.length) this._db.tags = DEFAULT_TAGS.slice();
      this._db.settings = this._db.settings || {};
      // V2: cores novas para as tags padrão que ainda estão com a cor antiga
      const OLD = {"mercado": "#f59e0b", "farmacia": "#ef4444", "educacao": "#3b82f6", "terceiros": "#a855f7", "contas": "#06b6d4", "moradia": "#64748b", "transporte": "#10b981", "beleza": "#ec4899", "lazer": "#84cc16", "outros": "#9ca3af", "salario": "#16a34a", "extra": "#22c55e", "reembolso": "#4ade80"};
      this._db.tags.forEach((t) => { const d = DEFAULT_TAGS.find((x) => x.id === t.id); if (d && OLD[t.id] === t.color) t.color = d.color; });
      DEFAULT_TAGS.forEach((d) => { if (!this._db.tags.some((t) => t.id === d.id)) this._db.tags.push(Object.assign({}, d)); });
      try { this._save(); } catch (e) {}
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
    async checkBackup(data) { return cleanBackup(data); },
    async importAll(data) {
      data = cleanBackup(data);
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
