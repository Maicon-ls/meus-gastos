/* Gastário (versão Beta) © 2026 Maicon (github.com/maicon-ls). Todos os direitos reservados. Cópia para teste interno; não redistribuir nem modificar sem autorização do autor. */
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
  const money = (cents) => BRL.format((cents || 0) / 100);
  const PAY = { cartao: 'Cartão', fatura: 'Fatura', pix: 'Pix/Débito', dinheiro: 'Dinheiro' };
  // ícone Lucide de cada tag padrão (tags criadas pela pessoa usam a inicial)
  const TAG_ICON = { mercado: 'shopping-cart', farmacia: 'pill', educacao: 'graduation-cap', terceiros: 'users', contas: 'zap', moradia: 'house',
    transporte: 'car', beleza: 'sparkles', lazer: 'ticket', outros: 'tag', salario: 'wallet', investimento: 'piggy-bank', reserva: 'shield', previdencia: 'sprout', extra: 'trending-up', reembolso: 'rotate-ccw', 'terceiros-in': 'hand-coins' };
  const tint = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const state = {
    month: monthKey(new Date()),
    view: 'home',
    tx: [],
    tags: [],
    settings: {},
    filter: { kind: '', tag: '', q: '' },
    form: null,
  };

  function monthKey(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
  function todayStr() { const d = new Date(); return monthKey(d) + '-' + String(d.getDate()).padStart(2, '0'); }
  function shiftMonth(key, delta) { const [y, m] = key.split('-').map(Number); return monthKey(new Date(y, m - 1 + delta, 1)); }
  function monthLabel(key) { const [y, m] = key.split('-').map(Number); const s = new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }); return s.charAt(0).toUpperCase() + s.slice(1); }
  const isThirdIn = (t) => t.type === 'receita' && (t.tag === 'terceiros-in' || t.tag === 'reembolso');
  function isPaid(t) { return t.type !== 'despesa' || (t.paid !== undefined ? !!t.paid : !(t.payment === 'fatura' || t.fixed)); }
  function tagById(id) { return state.tags.find((t) => t.id === id) || { id, name: id || 'Sem tag', color: '#9ca3af', type: 'despesa' }; }
  function monthTx() { return state.tx.filter((t) => t.date.slice(0, 7) === state.month); }

  function buzz() { try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {} }
  function toast(msg) {
    const el = $('#toast'); el.textContent = msg; el.classList.remove('hidden');
    clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.add('hidden'), 2200);
  }

  async function reload() {
    state.all = await Store.listTransactions();
    state.tags = await Store.listTags();
    state.settings = await Store.getSettings();
    if (await ensureRecurring()) state.all = await Store.listTransactions();
    state.tx = state.all.filter((t) => !t.skipped);
    render();
  }

  /* ---------------- Render ---------------- */
  function render() {
    $('#monthLabel').textContent = monthLabel(state.month);
    renderHome();
    renderList();
    renderSettings();
    renderCharts();
  }

  function sum(list) { return list.reduce((a, t) => a + t.amount, 0); }

  // animação discreta ao atualizar valores
  function countTo(el, cents) {
    const from = el._v == null ? cents : el._v; el._v = cents;
    if (from === cents || matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = money(cents); return; }
    const t0 = performance.now(), dur = 450;
    const step = (t) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = money(Math.round(from + (cents - from) * e)); if (k < 1 && el._v === cents) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  function renderHello() {
    const h = new Date().getHours(), part = h < 12 ? 'bom dia' : h < 18 ? 'boa tarde' : 'boa noite';
    const name = (state.settings.name || '').trim();
    $('#hello').textContent = name ? `Olá, ${name}` : `Olá, ${part}!`;
  }

  // Desenha a rosca com elementos SVG de verdade (createElementNS) e o giro de -90° como
  // atributo do SVG. No Safari do iPhone, o SVG montado por innerHTML com giro em CSS às vezes
  // não era pintado ao abrir o app (só aparecia ao atualizar a página).
  const SVGNS = 'http://www.w3.org/2000/svg';
  function drawDonut(rows, tOut) {
    const svg = $('#donut');
    const R = 15.915; // circunferência = 100
    const g = document.createElementNS(SVGNS, 'g');
    g.setAttribute('transform', 'rotate(-90 21 21)');
    const ring = (color, dash, offset) => {
      const c = document.createElementNS(SVGNS, 'circle');
      c.setAttribute('cx', '21'); c.setAttribute('cy', '21'); c.setAttribute('r', String(R));
      c.setAttribute('fill', 'none'); c.setAttribute('stroke', color); c.setAttribute('stroke-width', '6');
      if (dash) { c.setAttribute('stroke-dasharray', dash); c.setAttribute('stroke-dashoffset', String(offset)); }
      g.appendChild(c);
    };
    ring('#E6ECE8');
    let acc = 0;
    rows.forEach((r) => {
      const p = (r.v / tOut) * 100;
      const gap = rows.length > 1 ? 0.6 : 0;
      const d = Math.max(p - gap, 0.1);
      ring(r.tag.color, `${d} ${100 - d}`, -acc);
      acc += p;
    });
    svg.replaceChildren(g);
    // força o navegador a pintar de novo no próximo quadro
    svg.style.visibility = 'hidden'; void svg.getBoundingClientRect();
    requestAnimationFrame(() => { svg.style.visibility = ''; });
  }

  function renderHome() {
    const list = monthTx();
    const ins = list.filter((t) => t.type === 'receita');
    const outs = list.filter((t) => t.type === 'despesa');
    const tIn = sum(ins), tOut = sum(outs), tInv = sum(list.filter((t) => t.type === 'investimento')), saldo = tIn - tOut - tInv;
    countTo($('#sumIn'), tIn); countTo($('#sumOut'), tOut); countTo($('#sumSaldo'), saldo);
    $('#invRow').classList.toggle('hidden', !tInv); $('#sumInv').textContent = money(tInv);
    renderHello();
    const used = tOut + tInv;
    const pct = tIn ? Math.min(100, Math.round((used / tIn) * 100)) : (used ? 100 : 0);
    $('#usedBar').style.width = pct + '%';
    $('#usedHint').textContent = tIn ? `Você já usou ${Math.round((used / tIn) * 100)}% das entradas do mês` : (used ? 'Nenhuma entrada lançada neste mês' : 'Toque no + para fazer o primeiro lançamento');
    const cOpen = cardOpen();
    $('#cardPayHome').classList.toggle('hidden', !cOpen.length);
    $('#cardPayHomeVal').textContent = money(sum(cOpen));
    $('#cardPayHomeN').textContent = `${cOpen.length} compra${cOpen.length > 1 ? 's' : ''} a pagar`;
    $('#sumBills').textContent = money(sum(outs.filter((t) => t.payment === 'fatura')));
    $('#sumOther').textContent = money(sum(outs.filter((t) => t.payment === 'pix' || t.payment === 'dinheiro')));
    $('#sumFixed').textContent = money(sum(outs.filter((t) => t.fixed)));
    // receitas de devolução de terceiros ou reembolso (continuam somando nas entradas)
    $('#sumThird').textContent = money(sum(ins.filter(isThirdIn)));

    // Rosca por tag
    const byTag = {};
    outs.forEach((t) => { byTag[t.tag] = (byTag[t.tag] || 0) + t.amount; });
    const rows = Object.entries(byTag).map(([id, v]) => ({ tag: tagById(id), v })).sort((a, b) => b.v - a.v);
    drawDonut(rows, tOut);
    $('#donutTotal').textContent = money(tOut);
    const legendRows = state.catSort === 'az' ? rows.slice().sort((a, b) => a.tag.name.localeCompare(b.tag.name, 'pt-BR')) : rows;
    $$('#catSort button').forEach((b) => b.classList.toggle('active', b.dataset.sort === (state.catSort || 'valor')));
    $('#legend').innerHTML = legendRows.length
      ? legendRows.map((r) => `<li data-tag="${esc(r.tag.id)}" tabindex="0" role="button"><span class="dot" style="background:${r.tag.color}"></span><span class="name">${esc(r.tag.name)}</span><span class="pct">${Math.round((r.v / tOut) * 100)}%</span><span class="val">${money(r.v)}</span></li>`).join('')
      : '<li class="empty">Nenhuma despesa neste mês</li>';

    const due = outs.filter((t) => !isPaid(t)).sort((a, b) => b.amount - a.amount || a.date.localeCompare(b.date));
    $('#dueTotal').textContent = due.length ? money(sum(due)) : '';
    const dueShown = state.expandDue ? due : due.slice(0, 4);
    $('#dueList').innerHTML = due.length ? dueShown.map(txHtml).join('') : '<li class="empty">Tudo pago neste mês</li>';
    $('#dueMore').classList.toggle('hidden', due.length <= 4);
    $('#dueMore').textContent = state.expandDue ? 'Mostrar menos' : `Ver todas (${due.length})`;
    $('#dueActions').classList.toggle('hidden', !due.length);
    renderDesk(tIn, tOut, tInv);

  }

  /* ---------------- Início no computador (tela larga) ---------------- */
  // Limite mensal: 80% das entradas do mês. A barra mostra quanto das saídas já foi gasto desse limite.
  const LIMIT_PCT = 0.8;
  function renderDesk(tIn, tOut, tInv) {
    const limit = Math.round(tIn * LIMIT_PCT);
    const pct = limit ? Math.round((tOut / limit) * 100) : 0;
    const lc = $('#limitCard');
    lc.classList.toggle('over', !!limit && pct >= 100);
    lc.classList.toggle('warn', !!limit && pct >= 80 && pct < 100);
    $('#limSpent').textContent = money(tOut);
    $('#limOf').textContent = 'de ' + money(limit);
    $('#limPct').textContent = limit ? pct + '%' : '';
    $('#limBar').style.width = Math.min(100, pct) + '%';
    $('#limMsg').textContent = !limit ? 'Lance suas entradas do mês para calcular o limite (80% do salário).'
      : pct >= 100 ? `Limite atingido: as saídas passaram de 80% das entradas${tOut > limit ? ` (${money(tOut - limit)} acima)` : ''}.`
      : pct >= 80 ? `Quase no limite: faltam ${money(limit - tOut)} para os 80% das entradas.`
      : `Ainda dá para gastar ${money(limit - tOut)} dentro dos 80% das entradas.`;

    // Mês a mês: receita para cima, despesa para baixo
    const year = Number(state.month.slice(0, 4));
    const ms = MES_CURTO.map((_, i) => {
      const l = state.tx.filter((t) => t.date.slice(0, 7) === year + '-' + String(i + 1).padStart(2, '0'));
      return { i, inc: sum(l.filter((t) => t.type === 'receita')), out: sum(l.filter((t) => t.type === 'despesa')), inv: sum(l.filter((t) => t.type === 'investimento')) };
    });
    const mx = Math.max(1, ...ms.map((m) => m.inc)), mn = Math.max(1, ...ms.map((m) => m.out));
    const base = (mx / (mx + mn)) * 100, sel = Number(state.month.slice(5)) - 1;
    $('#cashBal').textContent = money(ms.reduce((a, m) => a + m.inc - m.out - m.inv, 0));
    $('#cashSub').textContent = 'Saldo restante em ' + year;
    $('#cashBars').innerHTML = ms.map((m) => {
      const hi = (m.inc / (mx + mn)) * 100, ho = (m.out / (mx + mn)) * 100;
      return `<button type="button" class="col ${m.i === sel ? 'sel' : ''}" data-m="${m.i}" aria-label="${MES_CURTO[m.i]}: receita ${money(m.inc)}, despesa ${money(m.out)}">
        <span class="area"><span class="z" style="top:${base}%"></span>
        <span class="b in" style="top:${base - hi}%;height:${hi}%"></span><span class="b out" style="top:${base}%;height:${ho}%"></span></span>
        <span class="m">${MES_CURTO[m.i]}</span></button>`;
    }).join('');
    $('#cashBars')._ms = ms; $('#cashBars')._year = year;

    // Transações recentes
    const rec = monthTx().slice().sort(sortTx).slice(0, 6);
    $('#recentList').innerHTML = rec.length ? rec.map(txHtml).join('') : '<li class="empty">Nenhum lançamento neste mês</li>';
  }
  // em tela bem larga, "Contas a pagar" sobe para a coluna da esquerda (no celular fica depois da rosca)
  (function () {
    const mq = matchMedia('(min-width: 1500px)'), due = $('#dueCard');
    const place = () => { if (mq.matches) document.querySelector('.hcol.c1').appendChild(due); else document.querySelector('.hcol.c3').appendChild(due); };
    place(); (mq.addEventListener ? mq.addEventListener('change', place) : mq.addListener(place));
  })();
  const MES_CURTO = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  (function () {
    const bars = $('#cashBars'), tip = $('#cashTip');
    bars.addEventListener('mouseover', (e) => {
      const c = e.target.closest('.col'); if (!c || !bars._ms) return;
      const m = bars._ms[Number(c.dataset.m)];
      tip.innerHTML = `<b>${MES_CURTO[m.i]} de ${bars._year}</b><div><span>Receita</span><span>${money(m.inc)}</span></div><div><span>Despesa</span><span>${money(m.out)}</span></div>`;
      const half = tip.offsetWidth / 2, x = c.offsetLeft + c.offsetWidth / 2;
      tip.style.left = Math.max(half, Math.min(bars.offsetWidth - half, x)) + 'px';
      tip.classList.add('on');
    });
    bars.addEventListener('mouseleave', () => tip.classList.remove('on'));
    bars.addEventListener('click', (e) => {
      const c = e.target.closest('.col'); if (!c) return;
      state.month = bars._year + '-' + String(Number(c.dataset.m) + 1).padStart(2, '0'); reload();
    });
  })();

  function sortTx(a, b) { return b.date.localeCompare(a.date) || (b.createdAt || '').localeCompare(a.createdAt || ''); }

  // ícone da marca (Netflix, iFood, Uber…) quando a descrição ou a empresa citam uma
  const norm = (s) => ' ' + String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ') + ' ';
  function brandOf(t) {
    const text = norm(t.description + ' ' + t.company);
    return (window.BRANDS || []).find((b) => b.kw.some((k) => text.includes(' ' + k + ' '))) || null;
  }
  function lightColor(hex) { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 200; }
  function icoHtml(t, tag) {
    const b = brandOf(t);
    if (b) return `<div class="ico brand" style="background:${b.hex}" title="${esc(b.title)}"><svg viewBox="0 0 24 24"><path fill="${lightColor(b.hex) ? '#051F20' : '#fff'}" d="${b.d}"/></svg></div>`;
    const ic = TAG_ICON[tag.id];
    return `<div class="ico soft" style="background:${tint(tag.color, .14)};color:${tag.color}">${ic ? icon(ic) : esc(tag.name.charAt(0).toUpperCase())}</div>`;
  }

  function txHtml(t) {
    const tag = tagById(t.tag);
    const sub = [tag.name, t.type === 'despesa' ? PAY[t.payment] : null, t.company, t.third ? 'Usado por ' + t.third : null].filter(Boolean).map(esc).join(' · ');
    const title = esc(t.description || t.company || tag.name);
    return `<li class="tx" data-id="${t.id}" tabindex="0" role="button">
      ${icoHtml(t, tag)}
      <div class="info"><div class="t1">${title}${t.inst ? `<span class="badge">${t.inst.n}/${t.inst.of}</span>` : ''}${t.fixed ? '<span class="badge">FIXA</span>' : ''}</div><div class="t2">${sub}</div></div>
      <div class="right"><div class="v ${t.type === 'receita' ? 'in' : t.type === 'investimento' ? 'inv' : 'out'}">${t.type === 'receita' ? '+' : '−'} ${money(t.amount)}</div>${t.type === 'despesa' ? `<button type="button" class="paybtn ${isPaid(t) ? 'yes' : 'no'}" data-pay="${t.id}">${isPaid(t) ? icon('check') + ' Pago' : 'A pagar'}</button>` : ''}</div>
    </li>`;
  }

  function filteredList() {
    const f = state.filter, q = f.q.trim().toLowerCase();
    return monthTx().filter((t) => {
      if (f.kind === 'receita' || f.kind === 'despesa' || f.kind === 'investimento') { if (t.type !== f.kind) return false; }
      else if (f.kind === 'cartao' || f.kind === 'fatura') { if (t.type !== 'despesa' || t.payment !== f.kind) return false; }
      else if (f.kind === 'fixa') { if (!t.fixed || t.type === 'investimento') return false; }
      else if (f.kind === 'apagar') { if (isPaid(t)) return false; }
      else if (f.kind === 'pixdin') { if (t.type !== 'despesa' || !(t.payment === 'pix' || t.payment === 'dinheiro')) return false; }
      else if (f.kind === 'terceiros') { if (!isThirdIn(t)) return false; }
      if (f.tag && t.tag !== f.tag) return false;
      if (q && !((t.description || '') + ' ' + (t.company || '') + ' ' + (t.third || '')).toLowerCase().includes(q)) return false;
      return true;
    }).sort(sortTx);
  }

  // Cartão: marca todas as compras do mês no cartão como pagas de uma vez
  function cardOpen() { return monthTx().filter((t) => t.type === 'despesa' && t.payment === 'cartao' && !isPaid(t)); }
  function renderCardPay() {
    const box = $('#cardPay'), open = state.filter.kind === 'cartao' ? cardOpen() : [];
    box.classList.toggle('hidden', !open.length);
    if (!open.length) return;
    $('#cardPayTxt').innerHTML = `${open.length} compra${open.length > 1 ? 's' : ''} no cartão a pagar: <b>${money(sum(open))}</b>`;
  }
  $$('[data-cardpay]').forEach((b) => { b.onclick = async () => {
    const open = cardOpen(); if (!open.length) return;
    if (!confirm(`Marcar ${open.length} compra${open.length > 1 ? 's' : ''} do cartão em ${monthLabel(state.month)} como paga${open.length > 1 ? 's' : ''} (${money(sum(open))})?`)) return;
    const now = new Date().toISOString();
    for (const t of open) await Store.saveTransaction(Object.assign({}, t, { paid: true, paidAt: now }));
    buzz(); await reload(); toast('Cartão marcado como pago');
  }; });

  // Lançamentos em formato de fluxo de caixa: Entradas em cima, Saídas embaixo, saldo no fim
  function sortForList(list) {
    const by = state.listSort || 'data', dir = state.listDir || 1;
    const cmp = {
      data: (a, b) => a.date.localeCompare(b.date) || (a.createdAt || '').localeCompare(b.createdAt || ''),
      valor: (a, b) => a.amount - b.amount,
      az: (a, b) => (a.description || a.company || '').localeCompare(b.description || b.company || '', 'pt-BR', { sensitivity: 'base' }),
    }[by];
    return list.slice().sort((a, b) => cmp(a, b) * dir);
  }
  function renderList() {
    const sel = $('#filterTag'), cur = state.filter.tag;
    sel.innerHTML = '<option value="">Todas as tags</option>' + state.tags.map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('');
    sel.value = cur;
    const by = state.listSort || 'data', dir = state.listDir || 1;
    $$('#listSort button').forEach((b) => {
      const on = b.dataset.sort === by;
      b.classList.toggle('active', on);
      const base = { data: 'Data', valor: 'Valor', az: 'A–Z' }[b.dataset.sort];
      b.textContent = !on ? base : by === 'az' ? (dir === 1 ? 'A–Z' : 'Z–A') : base + (dir === 1 ? ' ↑' : ' ↓');
    });
    const list = filteredList();
    const ins = sortForList(list.filter((t) => t.type === 'receita')), outs = sortForList(list.filter((t) => t.type === 'despesa'));
    const invs = sortForList(list.filter((t) => t.type === 'investimento'));
    const tin = sum(ins), tout = sum(outs), tinv = sum(invs);
    $('#listTotal').textContent = `${list.length} ${list.length === 1 ? 'lançamento' : 'lançamentos'} em ${monthLabel(state.month)}`;
    renderCardPay();
    const dd = (t) => t.date.slice(8, 10) + '/' + t.date.slice(5, 7);
    const row = (t) => txHtml(t).replace(/(<li class="tx"[^>]*>)/, `$1<div class="when">${dd(t)}</div>`);
    let html = '';
    if (ins.length) html += `<li class="flow-head in"><span>Entradas</span><span>${money(tin)}</span></li>` + ins.map(row).join('');
    if (outs.length) html += `<li class="flow-head out"><span>Saídas</span><span>− ${money(tout)}</span></li>` + outs.map(row).join('');
    if (invs.length) html += `<li class="flow-head inv"><span>Investimentos</span><span>− ${money(tinv)}</span></li>` + invs.map(row).join('');
    if (ins.length || outs.length || invs.length) html += `<li class="flow-total ${tin - tout - tinv < 0 ? 'neg' : ''}"><span>Saldo do mês</span><span>${money(tin - tout - tinv)}</span></li>`;
    $('#fullList').innerHTML = html || '<li class="empty">Nada encontrado</li>';
  }
  $('#listSort').onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if ((state.listSort || 'data') === b.dataset.sort) state.listDir = -(state.listDir || 1);
    else { state.listSort = b.dataset.sort; state.listDir = b.dataset.sort === 'valor' ? -1 : 1; }
    renderList();
  };

  function renderSettings() {
    ['despesa', 'receita', 'investimento'].forEach((type) => {
      const el = type === 'despesa' ? $('#tagsDespesa') : type === 'receita' ? $('#tagsReceita') : $('#tagsInvest');
      el.innerHTML = state.tags.filter((t) => t.type === type).map((t) =>
        `<li data-id="${esc(t.id)}"><input type="color" value="${t.color}" aria-label="Cor"><button class="nm">${esc(t.name)}</button><button class="rm" aria-label="Excluir">×</button></li>`).join('');
    });
    if (document.activeElement !== $('#userName')) $('#userName').value = state.settings.name || '';
    renderBackup();
    const hasPin = !!state.settings.pinHash;
    $('#pinBtn').textContent = hasPin ? 'Trocar PIN' : 'Definir PIN';
    $('#pinRemove').classList.toggle('hidden', !hasPin);
    $('#lockNow').classList.toggle('hidden', !hasPin);
    $('#recBtn').classList.toggle('hidden', !hasPin);
    $('#recBtn').textContent = state.settings.recHash ? 'Trocar palavra de segurança' : 'Definir palavra de segurança';
    $('#recInfo').classList.toggle('hidden', !hasPin);
    $('#recInfo').textContent = state.settings.recHash ? 'Palavra de segurança cadastrada. Se esquecer o PIN, toque em "Esqueci o PIN" na tela de bloqueio.' : 'Sem palavra de segurança: se esquecer o PIN, não será possível recuperá-lo.';
  }

  /* ---------------- Navegação ---------------- */
  function go(view) {
    if (view !== state.view) Stats.ev('tela_aberta', { tela: { home: 'inicio', list: 'extrato', charts: 'graficos', help: 'ajuda', settings: 'ajustes' }[view] || 'outra' });
    state.view = view;
    document.body.dataset.view = view;
    $$('.view').forEach((v) => { const on = v.id === 'view-' + view; v.classList.toggle('active', on); if (on) { v.classList.remove('enter'); void v.offsetWidth; v.classList.add('enter'); } });
    $$('.tabbar button').forEach((b) => b.classList.toggle('active', b.dataset.go === view));
    $('#fab').classList.toggle('hidden', view === 'settings' || view === 'charts');
    $('#fab').classList.toggle('hidden', view === 'settings' || view === 'charts' || view === 'help');
    // Olá só no Início; nas outras abas, o nome da aba
    const title = { list: 'Extrato', charts: 'Gráficos', help: 'Ajuda' }[view];
    $('#hello').classList.toggle('hidden', !!title); $('#appName').classList.toggle('hidden', !!title);
    $('#viewTitle').classList.toggle('hidden', !title); $('#viewTitle').textContent = title || '';
    window.scrollTo(0, 0);
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go);
  });
  $('#prevMonth').onclick = () => { state.month = shiftMonth(state.month, -1); reload(); };
  $('#nextMonth').onclick = () => { state.month = shiftMonth(state.month, 1); reload(); };

  // deslizar para trocar de mês
  let tsx = null;
  $('main').addEventListener('touchstart', (e) => { tsx = e.touches[0].clientX; }, { passive: true });
  $('main').addEventListener('touchend', (e) => {
    if (tsx == null || state.view === 'settings') return;
    const dx = e.changedTouches[0].clientX - tsx; tsx = null;
    if (Math.abs(dx) > 80 && !e.target.closest('.chips')) { state.month = shiftMonth(state.month, dx < 0 ? 1 : -1); reload(); }
  });

  /* ---------------- Formulário ---------------- */
  function parseAmount(str) { const digits = String(str).replace(/\D/g, ''); return digits ? parseInt(digits, 10) : 0; }
  function fmtAmount(cents) { return (cents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

  // V27: o campo do valor cresce com o número, então "R$ 0,00" fica centralizado, sem sobra de espaço
  let amountCtx = null;
  function sizeAmount() {
    const el = $('#fAmount');
    amountCtx = amountCtx || document.createElement('canvas').getContext('2d');
    const cs = getComputedStyle(el);
    amountCtx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const w = amountCtx.measureText(el.value || el.placeholder || '0,00').width;
    el.style.width = Math.min(Math.ceil(w) + 6, 260) + 'px';
  }
  $('#fAmount').addEventListener('input', (e) => {
    const c = parseAmount(e.target.value);
    e.target.value = c ? fmtAmount(c) : '';
    sizeAmount();
  });
  if (document.fonts) document.fonts.ready.then(sizeAmount);

  function openForm(tx) {
    const defDate = state.month === monthKey(new Date()) ? todayStr() : state.month + '-01';
    // rascunho: se um lançamento novo foi fechado sem salvar, ele volta preenchido
    const draft = !tx && state.draft && Date.now() - state.draft.at < 30 * 60 * 1000 ? state.draft : null;
    state.form = tx ? Object.assign({}, tx) : (draft ? Object.assign({}, draft.form) : { id: null, type: 'despesa', amount: 0, description: '', tag: '', payment: 'cartao', company: '', third: '', date: defDate, fixed: false });
    const f = state.form;
    $('#fAmount').value = f.amount ? fmtAmount(f.amount) : '';
    sizeAmount();
    $('#fDesc').value = f.description || '';
    $('#fCompany').value = f.company || '';
    $('#fThird').value = f.third || '';
    $('#fDate').value = f.date;
    $('#fFixed').checked = !!f.fixed;
    $('#fPaid').checked = tx ? isPaid(tx) : (draft ? draft.paid : false);
    state.paidTouched = !!tx || !!draft;
    $('#newTagBox').classList.add('hidden');
    $('#fDelete').classList.toggle('hidden', !f.id);
    $('#sheetTitle').textContent = f.id ? 'Editar lançamento' : 'Novo lançamento';
    $('#fInst').value = draft ? draft.inst : 1;
    $('#companies').innerHTML = Array.from(new Set(state.tx.map((t) => t.company).filter(Boolean))).sort().map((c) => `<option value="${esc(c)}">`).join('');
    syncForm();
    $('#sheetBg').classList.remove('hidden'); $('#sheet').classList.remove('hidden');
    if (!f.id) setTimeout(() => $('#fAmount').focus(), 250);
  }
  function readForm() {
    const f = state.form; if (!f) return;
    f.amount = parseAmount($('#fAmount').value);
    f.description = $('#fDesc').value; f.company = $('#fCompany').value; f.third = $('#fThird').value;
    f.date = $('#fDate').value || f.date; f.fixed = $('#fFixed').checked;
  }
  function closeForm(saved) {
    if (saved !== true && state.form && !state.form.id) {
      readForm();
      state.draft = (state.form.amount || state.form.description) ? { at: Date.now(), form: Object.assign({}, state.form), paid: $('#fPaid').checked, inst: $('#fInst').value } : null;
    } else if (saved === true) state.draft = null;
    $('#sheetBg').classList.add('hidden'); $('#sheet').classList.add('hidden'); state.form = null;
  }

  function syncForm() {
    const f = state.form;
    $$('#segType button').forEach((b) => b.classList.toggle('active', b.dataset.v === f.type));
    const tags = state.tags.filter((t) => t.type === f.type);
    if (!tags.find((t) => t.id === f.tag)) f.tag = tags[0] ? tags[0].id : '';
    $('#fTag').innerHTML = tags.map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('') + '<option value="__new">＋ Nova tag…</option>';
    $('#fTag').value = f.tag;
    $('#fTagDot').style.background = tagById(f.tag).color;
    $('#payBox').classList.toggle('hidden', f.type !== 'despesa');
    $('#paidBox').classList.toggle('hidden', f.type !== 'despesa');
    $('#fPay').value = f.payment || 'cartao';
    if (!state.paidTouched) $('#fPaid').checked = false; // a pessoa marca se já pagou
    $('#fThird').classList.toggle('hidden', !(f.tag === 'terceiros' || f.tag === 'terceiros-in'));
    $('#fThird').placeholder = f.tag === 'terceiros-in' ? 'Quem devolveu? (opcional)' : 'Quem usou o cartão? (opcional)';
    $('#instBox').classList.toggle('hidden', !(f.type === 'despesa' && !f.id));
    updInstHint();
    $('#fixedLabel').textContent = f.type === 'despesa' ? 'Despesa fixa (repete todo mês)' : f.type === 'investimento' ? 'Investimento fixo (repete todo mês)' : 'Entrada fixa (repete todo mês)';
    $('#fDesc').placeholder = f.type === 'despesa' ? 'Descrição (ex.: Remédio)' : f.type === 'investimento' ? 'Descrição (ex.: Tesouro)' : 'Descrição (ex.: Salário)';
  }

  const FIELDS = ['amount', 'description', 'tag', 'payment', 'company', 'third', 'type'];
  const pick = (f) => FIELDS.reduce((o, k) => (o[k] = f[k], o), {});
  function askScope(text, nLater, nEarlier, unit) {
    const u = unit === 'parcela' ? ['parcela', 'parcelas'] : ['mês', 'meses'];
    const opts = [{ v: 'one', label: unit === 'parcela' ? 'Só esta parcela' : 'Só este mês' }];
    if (nLater) opts.push({ v: 'next', label: `Esta e as próximas (${nLater + 1} ${u[1]})`.replace('Esta e as próximas', unit === 'parcela' ? 'Esta e as próximas' : 'Este e os próximos') });
    if (nEarlier) opts.push({ v: 'all', label: `Todos (${nLater + nEarlier + 1} ${u[1]}, inclusive os anteriores)`.replace('Todos', unit === 'parcela' ? 'Todas' : 'Todos').replace('os anteriores', unit === 'parcela' ? 'as anteriores' : 'os anteriores') });
    return ask(text + ' Onde aplicar a alteração?', opts);
  }

  function instCount() { const v = parseInt($('#fInst').value, 10); return Math.max(1, Math.min(48, isNaN(v) ? 1 : v)); }
  function splitCents(total, n) { const base = Math.floor(total / n), r = total - base * n; return Array.from({ length: n }, (_, i) => base + (i === 0 ? r : 0)); }
  function addMonths(date, k) {
    const [y, m, d] = date.split('-').map(Number);
    const last = new Date(y, m - 1 + k + 1, 0).getDate();
    return monthKey(new Date(y, m - 1 + k, 1)) + '-' + String(Math.min(d, last)).padStart(2, '0');
  }
  function updInstHint() {
    const n = instCount(), total = parseAmount($('#fAmount').value);
    $('#instHint').textContent = n === 1 ? 'À vista' : (total ? `${n}x de ${money(splitCents(total, n)[n - 1])}` : `${n}x · informe o valor total`);
  }
  $('#instMinus').onclick = () => { $('#fInst').value = Math.max(1, instCount() - 1); updInstHint(); };
  $('#instPlus').onclick = () => { $('#fInst').value = Math.min(48, instCount() + 1); updInstHint(); };
  $('#fInst').addEventListener('input', updInstHint);
  $('#fAmount').addEventListener('input', updInstHint);

  // pequeno diálogo de escolha (substitui o confirm quando há mais de uma opção)
  function ask(text, options) {
    return new Promise((resolve) => {
      const el = document.createElement('div');
      el.className = 'modal';
      el.innerHTML = `<div class="modal-box"><p>${esc(text)}</p>${options.map((o, i) => `<button type="button" class="btn ${o.danger ? 'danger' : (options.length > 1 && i === options.length - 1 && !o.danger ? '' : 'ghost')}" data-v="${o.v}">${esc(o.label)}</button>`).join('')}<button type="button" class="btn ghost" data-v="">Cancelar</button></div>`;
      el.onclick = (e) => { const b = e.target.closest('button'); if (!b && e.target !== el) return; el.remove(); resolve(b ? b.dataset.v : ''); };
      document.body.appendChild(el);
    });
  }

  $('#segType').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; readForm(); state.form.type = b.dataset.v; syncForm(); };
  $('#fTag').onchange = (e) => {
    if (e.target.value === '__new') {
      e.target.value = state.form.tag;
      $('#newTagBox').classList.remove('hidden'); $('#fNewTag').value = ''; $('#fNewTag').focus();
      return;
    }
    state.form.tag = e.target.value;
    if (state.form.tag === 'contas' && state.form.payment === 'cartao') state.form.payment = 'fatura';
    syncForm();
  };
  $('#fNewTagCancel').onclick = () => $('#newTagBox').classList.add('hidden');
  $('#fNewTagOk').onclick = async () => {
    const name = $('#fNewTag').value.trim(); if (!name) { $('#fNewTag').focus(); return; }
    const t = makeTag(name, state.form.type);
    await Store.saveTags(state.tags);
    state.form.tag = t.id; $('#newTagBox').classList.add('hidden'); syncForm(); renderSettings(); renderList();
    toast('Tag "' + t.name + '" criada');
  };
  $('#fNewTag').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('#fNewTagOk').click(); } });
  $('#fPay').onchange = (e) => { state.form.payment = e.target.value; syncForm(); };
  $('#fPaid').onchange = () => { state.paidTouched = true; };
  $('#fFixed').addEventListener('change', () => { if (state.form) syncForm(); });
  $('#fab').onclick = () => openForm(null);
  // tocar fora do formulário não fecha mais (no iPhone, o toque ao escolher uma opção da lista vazava e fechava o formulário)
  $('#fClose').onclick = () => closeForm();
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && state.form) closeForm(); });
  document.addEventListener('keydown', (e) => { const el = e.target; if ((e.key === 'Enter' || e.key === ' ') && el.matches && el.matches('li.tx, #legend li[data-tag]')) { e.preventDefault(); el.click(); } });

  $('#sheet').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = state.form;
    f.amount = parseAmount($('#fAmount').value);
    if (!f.amount) { toast('Informe o valor'); $('#fAmount').focus(); return; }
    f.description = $('#fDesc').value.trim();
    f.company = $('#fCompany').value.trim();
    f.third = (f.tag === 'terceiros' || f.tag === 'terceiros-in') ? $('#fThird').value.trim() : '';
    f.date = $('#fDate').value || todayStr();
    f.fixed = $('#fFixed').checked;
    f.paid = f.type === 'despesa' ? $('#fPaid').checked : true;
    if (f.type !== 'despesa') f.payment = '';
    else if (!f.payment) f.payment = 'cartao';
    const isNew = !f.id;
    const n = instCount();
    const primeiro = isNew && !state.all.length;
    const contar = () => { if (!isNew) return; if (primeiro) Stats.ev('primeiro_lancamento'); Stats.ev('lancamento_criado'); };
    if (isNew && f.type === 'despesa' && n > 1) {
      f.fixed = false;
      const group = Store.uid(), now = new Date().toISOString();
      const parts = splitCents(f.amount, n);
      const list = parts.map((cents, i) => Object.assign({}, f, {
        id: Store.uid(), createdAt: now, amount: cents, date: addMonths(f.date, i),
        inst: { n: i + 1, of: n, group: group, total: f.amount },
      }));
      await Store.saveMany(list);
      contar();
      closeForm(true); state.month = f.date.slice(0, 7); await reload();
      toast(n + ' parcelas lançadas');
      return;
    }
    if (isNew) { f.id = Store.uid(); f.createdAt = new Date().toISOString(); }
    const orig = isNew ? null : state.all.find((t) => t.id === f.id);
    // parcelas: mesma escolha de alcance
    if (orig && orig.inst && FIELDS.some((k) => (orig[k] || '') !== (f[k] || ''))) {
      const sib = state.all.filter((t) => t.inst && t.inst.group === orig.inst.group && t.id !== orig.id);
      const later = sib.filter((t) => t.inst.n > orig.inst.n), earlier = sib.filter((t) => t.inst.n < orig.inst.n);
      if (sib.length) {
        const choice = await askScope(`Esta é a parcela ${orig.inst.n} de ${orig.inst.of}.`, later.length, earlier.length, 'parcela');
        if (!choice) return;
        const targets = choice === 'next' ? later : choice === 'all' ? sib : [];
        for (const t of targets) await Store.saveTransaction(Object.assign({}, t, pick(f)));
      }
    }
    if (f.fixed && !f.rec) { f.rec = f.id; f.recDay = Number(f.date.slice(8)); delete f.recEnd; }
    if (orig && orig.rec) {
      const later = state.all.filter((t) => t.rec === orig.rec && t.date > orig.date);
      if (!f.fixed) {
        // deixou de ser fixa: remove os meses seguintes e para de repetir
        f.recEnd = true;
        for (const t of later) await Store.deleteTransaction(t.id);
      } else {
        f.recDay = Number(f.date.slice(8));
        const changed = FIELDS.some((k) => (orig[k] || '') !== (f[k] || ''));
        const earlier = state.all.filter((t) => t.rec === orig.rec && t.date < orig.date);
        if (changed && (later.length || earlier.length)) {
          const choice = await askScope('Este lançamento é fixo e se repete todo mês.', later.length, earlier.length);
          if (!choice) return;
          const targets = choice === 'next' ? later : choice === 'all' ? later.concat(earlier) : [];
          for (const t of targets) {
            await Store.saveTransaction(Object.assign({}, t, pick(f), { recDay: f.recDay, date: t.date.slice(0, 8) + String(Math.min(f.recDay, lastDayOf(t.date.slice(0, 7)))).padStart(2, '0') }));
          }
        }
      }
    }
    await Store.saveTransaction(f);
    contar();
    closeForm(true);
    state.month = f.date.slice(0, 7);
    await reload();
    toast(isNew ? 'Lançamento salvo' : 'Lançamento atualizado'); buzz();
  });

  $('#fDelete').onclick = async () => {
    const f = state.form;
    if (!f || !f.id) return;
    if (f.inst) {
      const rest = state.tx.filter((t) => t.inst && t.inst.group === f.inst.group && t.inst.n >= f.inst.n);
      const choice = await ask(`Esta é a parcela ${f.inst.n} de ${f.inst.of}.`, [
        { v: 'one', label: 'Excluir só esta parcela' },
        { v: 'rest', label: `Excluir esta e as próximas (${rest.length})`, danger: true },
      ]);
      if (!choice) return;
      const ids = choice === 'one' ? [f.id] : rest.map((t) => t.id);
      for (const id of ids) await Store.deleteTransaction(id);
      closeForm(); await reload(); toast(ids.length > 1 ? ids.length + ' parcelas excluídas' : 'Parcela excluída');
      return;
    }
    if (f.rec) {
      const later = state.all.filter((t) => t.rec === f.rec && t.date > f.date);
      const choice = await ask('Este lançamento é fixo e se repete todo mês.', [
        { v: 'one', label: 'Excluir só neste mês' },
        { v: 'rest', label: 'Excluir este e os próximos (parar de repetir)', danger: true },
      ]);
      if (!choice) return;
      if (choice === 'one') {
        await Store.saveTransaction(Object.assign({}, state.all.find((t) => t.id === f.id), { skipped: true }));
      } else {
        for (const t of later.concat([f])) await Store.deleteTransaction(t.id);
        const prev = state.all.filter((t) => t.rec === f.rec && t.date < f.date).sort((a, b) => b.date.localeCompare(a.date))[0];
        if (prev) await Store.saveTransaction(Object.assign({}, prev, { recEnd: true }));
      }
      closeForm(); await reload(); toast(choice === 'one' ? 'Removido deste mês' : 'Lançamento fixo encerrado');
      return;
    }
    if (!confirm('Excluir este lançamento?')) return;
    await Store.deleteTransaction(f.id);
    closeForm(); await reload(); toast('Lançamento excluído');
  };

  document.addEventListener('click', (e) => {
    const pb = e.target.closest('[data-pay]');
    if (pb) {
      const t = state.all.find((x) => x.id === pb.dataset.pay);
      if (t) { const paid = !isPaid(t); Store.saveTransaction(Object.assign({}, t, { paid, paidAt: paid ? new Date().toISOString() : null })).then(reload); toast(paid ? 'Marcado como pago' : 'Marcado como a pagar'); }
      return;
    }
    const li = e.target.closest('.tx[data-id]');
    if (li) { const t = state.tx.find((x) => x.id === li.dataset.id); if (t) openForm(t); }
    const lg = e.target.closest('#legend li[data-tag]');
    if (lg) { state.filter.tag = lg.dataset.tag; state.filter.kind = ''; $$('#filterType .chip').forEach((c) => c.classList.toggle('active', c.dataset.v === '')); renderList(); go('list'); }
  });

  /* Gráficos e Planejamento: removidos na versão Beta */
  function renderCharts() {}
  $('#catSort').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; state.catSort = b.dataset.sort; renderHome(); };

  /* ---------------- Nome ---------------- */
  $('#saveName').onclick = async () => {
    state.settings.name = $('#userName').value.trim().slice(0, 30);
    await Store.saveSettings(state.settings); renderHello(); toast('Nome salvo'); buzz();
  };

  /* ---------------- Atalhos e expandir ---------------- */
  $('#dueMore').onclick = () => { state.expandDue = !state.expandDue; renderHome(); };
  $$('[data-filter]').forEach((b) => { b.onkeydown = (e) => { if (e.target === b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); b.click(); } }; b.onclick = (e) => {
    if (e && e.target.closest && e.target.closest('[data-cardpay]')) return;
    state.filter.kind = b.dataset.filter; state.filter.tag = '';
    $$('#filterType .chip').forEach((c) => c.classList.toggle('active', c.dataset.v === state.filter.kind));
    renderList(); go('list');
  }; });

  /* ---------------- Filtros ---------------- */
  $('#filterType').onclick = (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    state.filter.kind = b.dataset.v;
    $$('#filterType .chip').forEach((c) => c.classList.toggle('active', c === b));
    renderList();
  };
  $('#filterTag').onchange = (e) => { state.filter.tag = e.target.value; renderList(); };
  let buscaT; $('#search').oninput = (e) => { state.filter.q = e.target.value; clearTimeout(buscaT); buscaT = setTimeout(renderList, 150); };

  /* ---------------- Tags ---------------- */
  // cores bem diferentes entre si para o gráfico
  const PALETTE = ['#E0A526', '#3F7CC4', '#D9566B', '#8A6FD1', '#2BA8A0', '#F08A3C', '#E57BB0', '#235347', '#8EB69B', '#6B7C93', '#B5651D', '#1F9BD1'];
  $('#view-settings').addEventListener('change', async (e) => {
    if (e.target.type !== 'color') return;
    const id = e.target.closest('li').dataset.id;
    const t = state.tags.find((x) => x.id === id); t.color = e.target.value;
    await Store.saveTags(state.tags); render();
  });
  $('#view-settings').addEventListener('click', async (e) => {
    const li = e.target.closest('.tag-edit li'); if (!li) return;
    const t = state.tags.find((x) => x.id === li.dataset.id); if (!t) return;
    if (e.target.classList.contains('nm')) {
      const n = prompt('Novo nome da tag:', t.name);
      if (n && n.trim()) { t.name = n.trim().slice(0, 24); await Store.saveTags(state.tags); render(); }
    } else if (e.target.classList.contains('rm')) {
      const used = state.tx.filter((x) => x.tag === t.id).length;
      if (state.tags.filter((x) => x.type === t.type).length <= 1) { toast('Mantenha ao menos uma tag'); return; }
      if (!confirm(used ? `A tag "${t.name}" está em ${used} ${used === 1 ? 'lançamento' : 'lançamentos'}. Excluir mesmo assim? Eles ficarão como "${t.name}" no histórico.` : `Excluir a tag "${t.name}"?`)) return;
      state.tags = state.tags.filter((x) => x.id !== t.id);
      // mantém o nome/cor no histórico guardando a tag como "arquivada"
      if (used) state.tags.push(Object.assign({}, t, { archived: true, type: t.type + '-arquivada' }));
      await Store.saveTags(state.tags); render();
    }
  });
  function makeTag(name, type) {
    const id = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-') + '-' + Math.random().toString(36).slice(2, 5);
    const t = { id, name: name.slice(0, 24), type, color: PALETTE[state.tags.length % PALETTE.length] };
    state.tags.push(t); return t;
  }
  $('#addTag').onclick = async () => {
    const name = $('#newTagName').value.trim(); if (!name) { toast('Digite o nome da tag'); return; }
    makeTag(name, $('#newTagType').value);
    await Store.saveTags(state.tags); $('#newTagName').value = ''; render(); toast('Tag criada');
  };

  /* ---------------- Fixas ---------------- */
  function lastDayOf(mk) { const [y, m] = mk.split('-').map(Number); return new Date(y, m, 0).getDate(); }
  // Gera automaticamente os lançamentos fixos até o mês exibido (ou o mês atual, o que for maior).
  async function ensureRecurring(until) {
    const all = state.all;
    let changed = false;
    // migração: fixas antigas sem grupo
    const loose = all.filter((t) => t.fixed && !t.rec);
    if (loose.length) {
      const byKey = {};
      loose.forEach((t) => { const k = [t.type, t.description, t.tag].join('|'); (byKey[k] = byKey[k] || []).push(t); });
      for (const list of Object.values(byKey)) {
        const g = list[0].id;
        for (const t of list) { t.rec = g; t.recDay = Number(t.date.slice(8)); await Store.saveTransaction(t); }
      }
      changed = true;
    }
    let upTo = state.month > monthKey(new Date()) ? state.month : monthKey(new Date());
    if (until && until > upTo) upTo = until;
    const groups = {};
    all.forEach((t) => { if (t.rec) (groups[t.rec] = groups[t.rec] || []).push(t); });
    const add = [];
    Object.values(groups).forEach((list) => {
      const last = list.slice().sort((a, b) => b.date.localeCompare(a.date))[0];
      if (last.recEnd || !last.fixed) return;
      let mk = shiftMonth(last.date.slice(0, 7), 1);
      while (mk <= upTo) {
        const day = Math.min(last.recDay || Number(last.date.slice(8)), lastDayOf(mk));
        const c = Object.assign({}, last, { id: Store.uid(), createdAt: new Date().toISOString(), date: mk + '-' + String(day).padStart(2, '0') });
        delete c.skipped; delete c.inst; c.paid = false;
        add.push(c);
        mk = shiftMonth(mk, 1);
      }
    });
    if (add.length) { await Store.saveMany(add); changed = true; }
    return changed;
  }


  /* ---------------- Lembretes ---------------- */
  function dueItems() { return monthTx().filter((t) => t.type === 'despesa' && !isPaid(t)).sort((a, b) => a.date.localeCompare(b.date)); }
  function brDate(d) { return d.slice(8, 10) + '/' + d.slice(5, 7); }
  function itemName(t) { return t.description || t.company || tagById(t.tag).name; }
  $('#remindCal').onclick = () => {
    const items = dueItems(); if (!items.length) return;
    const icsEsc = (s) => String(s).replace(/[\\;,]/g, (c) => '\\' + c).replace(/\n/g, '\\n');
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const ev = items.map((t) => {
      const d = t.date.replace(/-/g, '');
      return ['BEGIN:VEVENT', 'UID:' + t.id + '@meusgastos', 'DTSTAMP:' + stamp, 'DTSTART:' + d + 'T090000', 'DTEND:' + d + 'T093000',
        'SUMMARY:' + icsEsc('Pagar: ' + itemName(t) + ' (' + money(t.amount) + ')'),
        'DESCRIPTION:' + icsEsc('Lembrete do app Meus Gastos. Depois de pagar, marque como pago no app.'),
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc('Vence amanhã: ' + itemName(t)), 'TRIGGER:-P1D', 'END:VALARM',
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc('Vence hoje: ' + itemName(t)), 'TRIGGER:PT0M', 'END:VALARM',
        'END:VEVENT'].join('\r\n');
    });
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Meus Gastos//PT-BR', 'CALSCALE:GREGORIAN'].concat(ev, ['END:VCALENDAR']).join('\r\n');
    const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (iOS) location.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
    else download('contas-' + state.month + '.ics', ics, 'text/calendar;charset=utf-8');
    toast('Abra o arquivo para adicionar ' + (items.length === 1 ? '1 lembrete' : items.length + ' lembretes') + ' à agenda');
  };
  $('#remindWa').onclick = () => {
    const items = dueItems(); if (!items.length) return;
    const text = '*Contas a pagar · ' + monthLabel(state.month) + '*\n' +
      items.map((t) => '• ' + brDate(t.date) + ' – ' + itemName(t) + ': ' + money(t.amount)).join('\n') +
      '\n\n*Total: ' + money(sum(items)) + '*';
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
  };

  /* ---------------- Excel / backup ---------------- */
  function download(name, content, type) {
    const blob = new Blob([content], { type });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function csv(list) {
    const cell = (v, num) => { let s = String(v == null ? '' : v); if (!num && /^[=+\-@\t\r]/.test(s)) s = "'" + s; /* evita fórmulas no Excel/Planilhas */ return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const head = ['Data', 'Tipo', 'Descrição', 'Tag', 'Pagamento', 'Empresa', 'Terceiro', 'Fixa', 'Parcela', 'Situação', 'Valor'];
    const rows = list.slice().sort((a, b) => a.date.localeCompare(b.date)).map((t) => {
      const [y, m, d] = t.date.split('-');
      return [`${d}/${m}/${y}`, t.type === 'receita' ? 'Receita' : t.type === 'investimento' ? 'Investimento' : 'Despesa', t.description, tagById(t.tag).name,
        t.type === 'despesa' ? (PAY[t.payment] || '') : '', t.company, t.third, t.fixed ? 'Sim' : 'Não', t.inst ? t.inst.n + '/' + t.inst.of : '', t.type === 'despesa' ? (isPaid(t) ? 'Pago' : 'A pagar') : '',
        ((t.type === 'receita' ? 1 : -1) * t.amount / 100).toFixed(2).replace('.', ',')];
    });
    return '﻿' + [head].concat(rows).map((r) => r.map((v, i) => cell(v, i === 10)).join(';')).join('\r\n');
  }
  $('#exportCsv').onclick = () => { if (!state.tx.length) return toast('Nada para exportar'); download('meus-gastos.csv', csv(state.tx), 'text/csv;charset=utf-8'); Stats.ev('planilha_exportada'); };
  $('#exportCsvMonth').onclick = () => { const l = monthTx(); if (!l.length) return toast('Nada neste mês'); download('meus-gastos-' + state.month + '.csv', csv(l), 'text/csv;charset=utf-8'); Stats.ev('planilha_exportada'); };

  /* ---------------- Backup automático ---------------- */
  const BK_DAYS = { diario: 1, semanal: 7, mensal: 30 };
  const BK_NAME = { diario: 'diário', semanal: 'semanal', mensal: 'mensal' };
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  async function doBackup(silent) {
    const data = await Store.exportAll(); delete data.settings;
    download('backup-meus-gastos-' + todayStr() + '.json', JSON.stringify(data, null, 1), 'application/json');
    state.settings.backupLast = todayStr(); await Store.saveSettings(state.settings); renderBackup();
    Stats.ev('backup_salvo', { automatico: !!silent });
    if (!silent) toast('Backup salvo');
  }
  const fmtD = (iso) => iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : '';
  function bkDue() {
    const f = state.settings.backupFreq;
    if (!BK_DAYS[f] || !state.all.length) return false;
    const last = state.settings.backupLast;
    if (!last) return true;
    return (new Date(todayStr() + 'T12:00') - new Date(last + 'T12:00')) / 86400000 >= BK_DAYS[f];
  }
  function renderBackup() {
    const f = state.settings.backupFreq || 'nunca', m = state.settings.backupMode || 'auto';
    $('#bkFreq').value = f; $('#bkMode').value = m; $('#bkMode').closest('.bk-row').classList.toggle('hidden', f === 'nunca');
    const last = state.settings.backupLast ? `Último backup: ${fmtD(state.settings.backupLast)}.` : 'Nenhum backup feito ainda.';
    $('#bkInfo').textContent = f === 'nunca' ? last : `${last} ${m === 'auto' ? 'O app salva automaticamente' : 'O app lembra você'} ${f === 'diario' ? 'todo dia' : f === 'semanal' ? 'toda semana' : 'todo mês'}, quando for aberto.`;
  }
  $('#bkFreq').onchange = async (e) => { state.settings.backupFreq = e.target.value; state.settings.backupAsked = true; await Store.saveSettings(state.settings); renderBackup(); };
  $('#bkMode').onchange = async (e) => { state.settings.backupMode = e.target.value; await Store.saveSettings(state.settings); renderBackup(); };
  function backupSetup() {
    return new Promise((resolve) => {
      const el = document.createElement('div');
      el.className = 'modal';
      el.innerHTML = `<div class="modal-box bk-box">
        <div class="bk-ico">${icon('shield')}</div>
        <p class="bk-t">Backup automático</p>
        <div class="hint">Seus lançamentos ficam só neste celular. Um backup guarda uma cópia, para você não perder nada se trocar de celular ou apagar o app.</div>
        <div class="bk-q">Com que frequência?</div>
        <div class="seg seg3 bk-seg" data-k="f"><button type="button" data-v="diario">Diário</button><button type="button" data-v="semanal" class="active">Semanal</button><button type="button" data-v="mensal">Mensal</button></div>
        <div class="bk-q">Como você prefere?</div>
        <div class="seg bk-seg" data-k="m"><button type="button" data-v="auto" class="active">Automático</button><button type="button" data-v="lembrar">Só me lembrar</button></div>
        <div class="hint bk-note">${isIOS ? 'No iPhone, o app prepara o arquivo e você só toca em Salvar.' : 'O arquivo vai para a pasta de downloads.'} Você pode mudar isso depois em Ajustes.</div>
        <button type="button" class="btn" data-ok>Salvar escolha</button>
        <button type="button" class="btn ghost" data-no>Agora não</button></div>`;
      const pick = { f: 'semanal', m: 'auto' };
      el.querySelectorAll('.bk-seg').forEach((s) => { s.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; pick[s.dataset.k] = b.dataset.v; s.querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b)); }; });
      el.querySelector('[data-ok]').onclick = () => { el.remove(); resolve(pick); };
      el.querySelector('[data-no]').onclick = () => { el.remove(); resolve(null); };
      document.body.appendChild(el);
    });
  }
  /* ---------------- Aviso de contas vencidas ---------------- */
  function overdueItems() {
    const today = todayStr();
    const from = addMonths(today, -2); // olha até 2 meses para trás
    return state.tx.filter((t) => t.type === 'despesa' && !isPaid(t) && t.date <= today && t.date >= from)
      .sort((a, b) => a.date.localeCompare(b.date));
  }
  function dueLabel(t) {
    const days = Math.round((new Date(todayStr() + 'T12:00') - new Date(t.date + 'T12:00')) / 86400000);
    if (days === 0) return { txt: 'Vence hoje', cls: 'today' };
    return { txt: days === 1 ? 'Venceu ontem' : `Venceu há ${days} dias`, cls: 'late' };
  }
  const dueKey = (t) => t.id + (t.date === todayStr() ? ':hoje' : ':vencida');
  let dueTimer = null;
  function renderSnooze() {
    const s = state.settings.dueSnooze ? new Date(state.settings.dueSnooze) : null, pill = $('#snoozePill');
    if (!s || s <= new Date()) { pill.classList.add('hidden'); return; }
    const pad = (n) => String(n).padStart(2, '0'), hm = `${pad(s.getHours())}:${pad(s.getMinutes())}`;
    $('#snoozeTxt').textContent = s.toDateString() === new Date().toDateString() ? `Lembrete às ${hm}` : `Lembrete amanhã às ${hm}`;
    pill.classList.remove('hidden');
  }
  $('#snoozePill').onclick = () => { delete state.settings.dueSnooze; Store.saveSettings(state.settings); clearTimeout(dueTimer); renderSnooze(); dueCheck(true); };
  function dueCheck(force) {
    renderSnooze();
    const snooze = state.settings.dueSnooze ? new Date(state.settings.dueSnooze) : null;
    if (snooze && snooze > new Date()) { // lembrar mais tarde: espera o horário escolhido
      clearTimeout(dueTimer);
      const ms = snooze - new Date();
      if (ms < 864e5) dueTimer = setTimeout(() => dueCheck(true), ms); // se o app ainda estiver aberto
      return;
    }
    if (snooze) { delete state.settings.dueSnooze; Store.saveSettings(state.settings); renderSnooze(); force = true; }
    if (!force && sessionStorage.getItem('mgb.dueShown')) return;
    const items = overdueItems(); if (!items.length) return;
    // "Ok, entendi" guarda as contas vistas: o aviso só volta se surgir conta nova ou se uma que vencia hoje passar a vencida
    const seen = state.settings.dueSeen || [];
    if (!force && items.every((t) => seen.includes(dueKey(t)))) return;
    sessionStorage.setItem('mgb.dueShown', '1');
    const el = document.createElement('div');
    el.className = 'modal';
    const row = (t) => { const d = dueLabel(t); return `<li class="due-it" data-id="${t.id}">${icoHtml(t, tagById(t.tag))}
      <div class="due-info"><div class="due-n">${esc(itemName(t))}</div><div class="due-d ${d.cls}">${d.txt} · ${fmtD(t.date).slice(0, 5)}</div></div>
      <div class="due-r"><div class="due-v">${money(t.amount)}</div><button type="button" class="due-pay" data-due="${t.id}">Marcar paga</button></div></li>`; };
    const total = () => items.filter((t) => !isPaid(t)).reduce((a, t) => a + t.amount, 0);
    const subTxt = () => { const open = items.filter((t) => !isPaid(t)); const nToday = open.filter((t) => t.date === todayStr()).length, nLate = open.length - nToday;
      return [nToday ? `${nToday} vence${nToday > 1 ? 'm' : ''} hoje` : '', nLate ? `${nLate} já venc${nLate > 1 ? 'eram' : 'eu'}` : ''].filter(Boolean).join(' e ') + `. Total: <b class="due-tot">${money(total())}</b>`; };
    el.innerHTML = `<div class="modal-box bk-box due-box">
      <div class="bk-ico due-ico">${icon('calendar')}</div>
      <p class="bk-t">Contas a pagar</p>
      <div class="hint due-sub">${subTxt()}</div>
      <ul class="due-list">${items.map(row).join('')}</ul>
      <button type="button" class="btn" data-ok>Ok, entendi</button>
      <button type="button" class="btn ghost" data-later>Lembrar mais tarde</button></div>`;
    el.querySelectorAll("[data-due]").forEach((b) => { b.onclick = async () => {
      const t = items.find((x) => x.id === b.dataset.due); if (!t) return;
      buzz(); t.paid = true; t.paidAt = new Date().toISOString();
      await Store.saveTransaction(Object.assign({}, t));
      b.closest('.due-it').classList.add('done'); b.innerHTML = icon('check') + ' Paga'; b.disabled = true;
      el.querySelector('.due-sub').innerHTML = items.some((x) => !isPaid(x)) ? subTxt() : 'Tudo pago por enquanto.';
    }; });
    const close = () => { el.remove(); reload(); };
    el.querySelector('[data-ok]').onclick = () => {
      state.settings.dueSeen = items.filter((t) => !isPaid(t)).map(dueKey); Store.saveSettings(state.settings); close();
    };
    el.querySelector('[data-later]').onclick = () => laterPicker(el.querySelector('.due-box'), close);
    document.body.appendChild(el);
  }

  function laterPicker(box, close) {
    const now = new Date(), pad = (n) => String(n).padStart(2, '0');
    const at = (h, m, addDay) => { const d = new Date(); if (addDay) d.setDate(d.getDate() + 1); d.setHours(h, m, 0, 0); return d; };
    const opts = [{ label: 'Daqui a 1 hora', d: new Date(now.getTime() + 36e5) }];
    [12, 18, 20].forEach((h) => { if (at(h, 0) - now > 30 * 6e4) opts.push({ label: `Hoje às ${h}:00`, d: at(h, 0) }); });
    opts.push({ label: 'Amanhã às 9:00', d: at(9, 0, true) });
    box.innerHTML = `<div class="bk-ico">${icon('calendar')}</div>
      <p class="bk-t">Lembrar mais tarde</p>
      <div class="hint">Escolha quando o app deve mostrar estas contas de novo.</div>
      <div class="later-opts">${opts.map((o, i) => `<button type="button" data-i="${i}" class="${i === 0 ? 'active' : ''}">${o.label}</button>`).join('')}</div>
      <label class="later-own"><span>Outro horário</span><input type="time" id="laterTime" value="${pad(opts[0].d.getHours())}:${pad(opts[0].d.getMinutes())}"></label>
      <div class="hint later-info"></div>
      <button type="button" class="btn" data-save>Lembrar</button>
      <button type="button" class="btn ghost" data-back>Voltar</button>`;
    let pick = opts[0].d;
    const info = () => { const today = pick.toDateString() === new Date().toDateString();
      box.querySelector('.later-info').textContent = `Você vai ver o aviso ${today ? 'hoje' : 'amanhã'} às ${pad(pick.getHours())}:${pad(pick.getMinutes())}, se o app estiver aberto. Se estiver fechado, ele aparece na próxima vez que você abrir.`; };
    info();
    box.querySelectorAll('.later-opts button').forEach((b) => { b.onclick = () => {
      pick = opts[+b.dataset.i].d; box.querySelector('#laterTime').value = pad(pick.getHours()) + ':' + pad(pick.getMinutes()); box.querySelectorAll('.later-opts button').forEach((x) => x.classList.toggle('active', x === b)); info(); }; });
    box.querySelector('#laterTime').oninput = (e) => {
      const [h, m] = e.target.value.split(':').map(Number); if (isNaN(h)) return;
      pick = at(h, m); if (pick <= new Date()) pick = at(h, m, true);
      box.querySelectorAll('.later-opts button').forEach((x) => x.classList.remove('active')); info(); };
    box.querySelector('[data-save]').onclick = async () => {
      state.settings.dueSnooze = pick.toISOString(); await Store.saveSettings(state.settings);
      close(); dueCheck();
    };
    box.querySelector('[data-back]').onclick = () => { close(); sessionStorage.removeItem('mgb.dueShown'); dueCheck(true); };
  }
  async function backupCheck() {
    if (!state.settings.backupAsked) {
      const r = await backupSetup();
      state.settings.backupAsked = true;
      state.settings.backupFreq = r ? r.f : 'nunca';
      state.settings.backupMode = r ? r.m : 'auto';
      await Store.saveSettings(state.settings); renderBackup();
      if (r) {
        if (state.all.length) await doBackup(false); // primeiro backup já com o toque da pessoa
        else toast('Backup ' + BK_NAME[r.f] + ' ativado');
      }
      return;
    }
    if (!bkDue()) return;
    const f = state.settings.backupFreq;
    if (state.settings.backupMode === 'auto' && !isIOS) { await doBackup(true); toast('Backup ' + BK_NAME[f] + ' salvo nos downloads'); return; }
    const msg = state.settings.backupMode === 'auto'
      ? `Seu backup ${BK_NAME[f]} está pronto. Toque em Salvar e escolha onde guardar (por exemplo, Arquivos).`
      : `Está na hora do seu backup ${BK_NAME[f]}. Último: ${state.settings.backupLast ? fmtD(state.settings.backupLast) : 'nenhum'}.`;
    const v = await ask(msg, [{ v: 'save', label: 'Salvar backup agora' }]);
    if (v === 'save') await doBackup(false);
  }
  $('#backup').onclick = async () => {
    await doBackup(false);
  };
  $('#restore').onchange = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    try {
      if (file.size > 20e6) throw new Error('grande');
      const data = JSON.parse(await file.text());
      await Store.checkBackup(data);
      if (!confirm(`Restaurar ${data.transactions.length} ${data.transactions.length === 1 ? 'lançamento' : 'lançamentos'}? Os dados atuais serão substituídos.`)) return;
      await Store.importAll(data); await reload(); toast('Backup restaurado'); Stats.ev('backup_restaurado');
    } catch (err) { toast('Arquivo de backup inválido'); }
    e.target.value = '';
  };
  $$('[data-clear]').forEach((b) => { b.onclick = async () => {
    const kind = b.dataset.clear;
    const all = await Store.listTransactions();
    const list = kind === 'tudo' ? all : all.filter((t) => t.type === kind);
    const what = kind === 'despesa' ? 'despesas' : kind === 'receita' ? 'receitas' : 'lançamentos (despesas, receitas e investimentos)';
    if (!list.length) { toast('Não há ' + (kind === 'tudo' ? 'lançamentos' : what) + ' para limpar'); return; }
    const ok = await ask(`Tem certeza? Isso vai excluir ${list.length} ${list.length === 1 ? 'lançamento' : what} de todos os meses. Não dá para desfazer.`, [
      { v: 'yes', label: 'Sim, limpar', danger: true },
    ]);
    if (ok !== 'yes') return;
    for (const t of list) await Store.deleteTransaction(t.id);
    state.draft = null; await reload(); toast(list.length === 1 ? '1 lançamento apagado' : list.length + ' lançamentos apagados');
  }; });

  /* ---------------- PIN ---------------- */
  async function hash(pin, salt) {
    const data = new TextEncoder().encode(salt + ':' + pin);
    if (crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    let h = 0; for (const b of data) h = (h * 31 + b) | 0; return 'x' + h; // fallback (http local)
  }

  let pinBuf = '', pinMode = null, pinFirst = '';
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'cancel', '0', 'del'];
  const LETTERS = { 2: 'ABC', 3: 'DEF', 4: 'GHI', 5: 'JKL', 6: 'MNO', 7: 'PQRS', 8: 'TUV', 9: 'WXYZ' };
  $('#keypad').innerHTML = keys.map((k) => k === 'del' ? `<button type="button" data-k="del" class="ghost" aria-label="Apagar">${icon('delete')}</button>`
    : k === 'cancel' ? '<button type="button" data-k="cancel" class="ghost">Cancelar</button>'
    : `<button type="button" data-k="${k}"><span class="d">${k}</span><span class="l">${LETTERS[k] || (k === '0' ? '+' : '&nbsp;')}</span></button>`).join('');
  function dots() { $$('#pinDots span').forEach((s, i) => s.classList.toggle('on', i < pinBuf.length)); }
  function showLock(mode) {
    pinMode = mode; pinBuf = ''; pinFirst = ''; dots(); clearPinError();
    $('#lockMsg').textContent = mode === 'unlock' ? 'Digite seu PIN' : 'Crie um PIN de 4 dígitos';
    $('[data-k=cancel]').style.visibility = mode === 'unlock' ? 'hidden' : 'visible';
    $('#forgotPin').classList.toggle('hidden', mode !== 'unlock');
    $('#lock').classList.remove('hidden');
  }
  function shake(msg) {
    $('#pinErrorText').textContent = msg; const err = $('#pinError'); err.classList.remove('hidden', 'pop'); void err.offsetWidth; err.classList.add('pop');
    const d = $('#pinDots'); d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake', 'bad'); pinBuf = ''; dots();
    try { if (navigator.vibrate) navigator.vibrate([60, 40, 60]); } catch (e) {}
  }
  function clearPinError() { $('#pinError').classList.add('hidden'); $('#pinDots').classList.remove('bad'); }
  $('#keypad').onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const k = b.dataset.k;
    if (k === 'del') { pinBuf = pinBuf.slice(0, -1); dots(); return; }
    if (k === 'cancel') { $('#lock').classList.add('hidden'); return; }
    if (pinBuf.length >= 4) return;
    if (!pinBuf.length) clearPinError();
    pinBuf += k; dots();
    if (pinBuf.length < 4) return;
    await new Promise((r) => setTimeout(r, 120));
    if (pinMode === 'unlock') {
      if (await hash(pinBuf, state.settings.pinSalt) === state.settings.pinHash) {
        $('#lock').classList.add('hidden'); sessionStorage.setItem('mgb.unlocked', '1'); maybeWelcome();
        if (!state.settings.recHash && !sessionStorage.getItem('mgb.recAsked')) { sessionStorage.setItem('mgb.recAsked', '1'); setTimeout(() => setRecovery(true), 300); }
      }
      else { state.pinFails = (state.pinFails || 0) + 1; shake(`PIN incorreto. Tente de novo${state.pinFails >= 3 ? ' ou toque em "Esqueci o PIN"' : ''}.`); }
    } else if (!pinFirst) { pinFirst = pinBuf; pinBuf = ''; dots(); $('#lockMsg').textContent = 'Confirme o PIN'; }
    else if (pinFirst !== pinBuf) { pinFirst = ''; shake('Os PINs não conferem. Crie novamente'); }
    else {
      const salt = Store.uid();
      state.settings.pinSalt = salt; state.settings.pinHash = await hash(pinBuf, salt);
      await Store.saveSettings(state.settings); sessionStorage.setItem('mgb.unlocked', '1');
      $('#lock').classList.add('hidden'); renderSettings(); toast('PIN definido'); maybeWelcome();
      if (!state.settings.recHash) await setRecovery(true);
    }
  };

  /* ---- palavra de segurança (recuperar o PIN) ---- */
  const normWord = (w) => String(w || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');
  // formulário simples em pop-up: resolve com os valores ou null se cancelar
  function askForm(title, text, fields, okLabel, cancelLabel) {
    return new Promise((resolve) => {
      const el = document.createElement('div');
      el.className = 'modal';
      el.innerHTML = `<form class="modal-box" novalidate><p>${esc(title)}</p>${text ? `<div class="hint">${text}</div>` : ''}
        ${fields.map((f) => `<input name="${f.name}" type="${f.type || 'text'}" placeholder="${esc(f.placeholder || '')}" maxlength="${f.max || 40}" autocomplete="off" ${f.value ? `value="${esc(f.value)}"` : ''}>`).join('')}
        <div class="auth-err hidden"></div>
        <button type="submit" class="btn">${esc(okLabel || 'Salvar')}</button>
        <button type="button" class="btn ghost" data-cancel>${esc(cancelLabel || 'Cancelar')}</button></form>`;
      const form = el.querySelector('form');
      const done = (v) => { el.remove(); resolve(v); };
      form.querySelector('[data-cancel]').onclick = () => done(null);
      form.onsubmit = (e) => {
        e.preventDefault();
        const vals = {}; fields.forEach((f) => { vals[f.name] = form.elements[f.name].value; });
        const err = fields.map((f) => f.check && f.check(vals[f.name], vals)).find(Boolean);
        if (err) { const box = form.querySelector('.auth-err'); box.textContent = err; box.classList.remove('hidden'); return; }
        done(vals);
      };
      document.body.appendChild(el);
      setTimeout(() => { const i = form.querySelector('input'); if (i) i.focus(); }, 50);
    });
  }
  async function setRecovery(afterPin) {
    const v = await askForm(
      afterPin ? 'Agora crie uma palavra de segurança' : 'Palavra de segurança',
      'Se você esquecer o PIN, é com ela que você cria um novo. Escolha algo que só você sabe e não esquece, como o nome do seu primeiro animal de estimação. Maiúsculas e acentos não fazem diferença.',
      [
        { name: 'w', placeholder: 'Palavra de segurança', check: (x) => normWord(x).length < 3 ? 'Use pelo menos 3 letras.' : '' },
        { name: 'w2', placeholder: 'Repita a palavra', check: (x, all) => normWord(x) !== normWord(all.w) ? 'As palavras não conferem.' : '' },
        { name: 'hint', placeholder: 'Dica para lembrar (opcional)', max: 60 },
      ],
      'Salvar palavra', afterPin ? 'Fazer depois' : 'Cancelar');
    if (!v) { if (afterPin) toast('Você pode criar a palavra depois em Ajustes'); return false; }
    const salt = Store.uid();
    state.settings.recSalt = salt; state.settings.recHash = await hash(normWord(v.w), salt);
    state.settings.recHint = v.hint.trim().slice(0, 60);
    await Store.saveSettings(state.settings); renderSettings(); toast('Palavra de segurança salva'); buzz();
    return true;
  }
  let recFails = 0, recBlockUntil = 0;
  $('#forgotPin').onclick = async () => {
    if (!state.settings.recHash) {
      const c = await ask('Não há palavra de segurança cadastrada, então não dá para recuperar o PIN. A única saída é excluir o PIN junto com todos os lançamentos deste celular. Se você tiver um backup, pode restaurá-lo depois.', [
        { v: 'wipe', label: 'Excluir PIN e lançamentos', danger: true },
      ]);
      if (c !== 'wipe') return;
      const c2 = await ask('Tem certeza? Todos os lançamentos deste celular serão excluídos. Não dá para desfazer.', [{ v: 'yes', label: 'Sim, excluir tudo', danger: true }]);
      if (c2 !== 'yes') return;
      for (const t of await Store.listTransactions()) await Store.deleteTransaction(t.id);
      ['pinHash', 'pinSalt', 'recHash', 'recSalt', 'recHint'].forEach((k) => delete state.settings[k]);
      await Store.saveSettings(state.settings); $('#lock').classList.add('hidden'); await reload(); toast('PIN e lançamentos excluídos');
      return;
    }
    if (Date.now() < recBlockUntil) { toast(`Muitas tentativas. Aguarde ${Math.ceil((recBlockUntil - Date.now()) / 1000)} s`); return; }
    const hint = state.settings.recHint ? `Dica: ${esc(state.settings.recHint)}` : '';
    const v = await askForm('Recuperar PIN', `Digite sua palavra de segurança para criar um novo PIN.${hint ? '<br>' + hint : ''}`,
      [{ name: 'w', placeholder: 'Palavra de segurança' }], 'Continuar');
    if (!v) return;
    if (await hash(normWord(v.w), state.settings.recSalt) !== state.settings.recHash) {
      recFails++;
      if (recFails >= 5) { recBlockUntil = Date.now() + 60 * 1000; recFails = 0; toast('Palavra incorreta. Aguarde 1 minuto para tentar de novo'); }
      else toast('Palavra incorreta, tente de novo');
      return;
    }
    recFails = 0; sessionStorage.setItem('mgb.unlocked', '1');
    showLock('set'); $('#lockMsg').textContent = 'Palavra correta! Crie um novo PIN';
  };
  $('#recBtn').onclick = () => setRecovery(false);
  $('#pinBtn').onclick = () => showLock('set');
  $('#pinRemove').onclick = async () => {
    if (!confirm('Desativar o PIN? O app vai abrir sem pedir senha.')) return;
    ['pinHash', 'pinSalt', 'recHash', 'recSalt', 'recHint'].forEach((k) => delete state.settings[k]); await Store.saveSettings(state.settings); renderSettings(); toast('PIN desativado');
  };
  $('#lockNow').onclick = () => { sessionStorage.removeItem('mgb.unlocked'); showLock('unlock'); };
  // bloqueia de novo depois de 5 min em segundo plano
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (state.settings.pinHash && hiddenAt && Date.now() - hiddenAt > 5 * 60 * 1000) { sessionStorage.removeItem('mgb.unlocked'); showLock('unlock'); }
  });

  // ao voltar para o app (ou reabrir pelo ícone), redesenha o Início para a rosca não ficar em branco
  document.addEventListener('visibilitychange', () => { if (!document.hidden && state.settings) renderHome(); });
  window.addEventListener('pageshow', (e) => { if (e.persisted && state.settings) renderHome(); });
  /* ---------------- Início ---------------- */
  /* ---------------- Boas-vindas ---------------- */
  function showWelcome() {
    const first = !state.settings.onboarded;
    const name = (state.settings.name || '').trim();
    $('#wTitle').textContent = (!first && name) ? `Olá, ${name}` : (first ? 'Boas-vindas' : 'Que bom ter você de volta');
    $('#wNameBox').classList.toggle('hidden', !first);
    if (first) $('#wName').value = name;
    $('#wAcceptBox').classList.toggle('hidden', Stats.aceito()); $('#wAccept').required = !Stats.aceito(); $('#wAccept').checked = false;
    $('#welcome').classList.remove('hidden');
  }
  $('#welcomeForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    Stats.aceitar();
    if (!state.settings.onboarded) {
      const n = $('#wName').value.trim().slice(0, 30);
      if (n) state.settings.name = n;
      state.settings.onboarded = true;
      Stats.ev('boas_vindas_concluidas');
      await Store.saveSettings(state.settings); renderHello(); renderSettings();
    }
    sessionStorage.setItem('mgb.welcomed', '1');
    $('#welcome').classList.add('hidden');
    renderHome();
    setTimeout(async () => { await backupCheck(); dueCheck(); }, 400);
  });
  function maybeWelcome() { if (!sessionStorage.getItem('mgb.welcomed')) showWelcome(); }
  $('#helpMore').onclick = () => {
    const g = $('#guide'), open = g.classList.toggle('hidden') === false;
    $('#helpMore').innerHTML = open ? icon('chevron-down') + ' Mostrar menos' : icon('book-open') + ' Saiba mais';
    if (open) g.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  reload().then(() => {
    if (state.settings.pinHash && !sessionStorage.getItem('mgb.unlocked')) showLock('unlock');
    else maybeWelcome();
    renderSnooze();
    if (sessionStorage.getItem('mgb.welcomed')) dueCheck(); // reabriu na mesma sessão: mantém o lembrete marcado
  });
  /* ---------------- Privacidade ---------------- */
  $('#statsOn').checked = Stats.ligado();
  $('#statsOn').onchange = (e) => { Stats.ligar(e.target.checked); toast(e.target.checked ? 'Estatísticas ligadas' : 'Estatísticas desligadas'); };
  $$('a.btn').forEach((a) => { if (a.protocol === 'mailto:') a.addEventListener('click', () => Stats.ev('feedback_aberto')); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').then((r) => r.update()).catch(() => {});
})();
