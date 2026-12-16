// Comando de voz: transforma uma frase falada em campos do formulário.
// Ex.: "gastei 45 reais no mercado ontem no Pix" -> despesa, R$ 45,00, tag Mercado, data de ontem, Pix.
(function () {
  const strip = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  // números por extenso (o reconhecimento às vezes devolve "cinquenta" em vez de "50")
  const UNI = { zero: 0, um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100, cento: 100, duzentos: 200, duzentas: 200, trezentos: 300, trezentas: 300, quatrocentos: 400, quatrocentas: 400, quinhentos: 500, quinhentas: 500, seiscentos: 600, seiscentas: 600, setecentos: 700, setecentas: 700, oitocentos: 800, oitocentas: 800, novecentos: 900, novecentas: 900 };
  const NUMW = Object.keys(UNI).concat(['mil', 'e']).join('|');
  function wordsToNum(str) {
    let total = 0, cur = 0, any = false;
    str.split(/\s+/).forEach((w) => {
      if (w === 'e' || !w) return;
      if (w === 'mil') { total += (cur || 1) * 1000; cur = 0; any = true; return; }
      if (w in UNI) { cur += UNI[w]; any = true; }
    });
    return any ? total + cur : null;
  }
  function spelledToDigits(t) {
    const re = new RegExp('\\b(?:' + NUMW + ')(?:\\s+(?:' + NUMW + '))*\\b', 'g');
    return t.replace(re, (m) => {
      const words = m.trim().split(/\s+/);
      // "e" sozinho ou nas pontas não é número
      while (words[0] === 'e') words.shift();
      while (words.length && words[words.length - 1] === 'e') words.pop();
      if (!words.length) return m;
      if (words.length === 1 && (words[0] === 'um' || words[0] === 'uma')) return m; // "um remédio"
      const n = wordsToNum(words.join(' '));
      return n == null ? m : ' ' + n + ' ';
    });
  }
  const num = (s) => parseFloat(String(s).replace(/\./g, '').replace(',', '.'));

  const MONTHS = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());

  // palavras que indicam a tag (id da tag padrão -> palavras)
  const TAG_WORDS = {
    mercado: ['mercado', 'supermercado', 'feira', 'padaria', 'acougue', 'hortifruti', 'sacolao', 'atacadao', 'assai', 'carrefour'],
    farmacia: ['farmacia', 'remedio', 'remedios', 'drogaria', 'medicamento'],
    educacao: ['escola', 'faculdade', 'curso', 'mensalidade escolar', 'livro', 'material escolar', 'colegio'],
    contas: ['luz', 'energia', 'agua', 'internet', 'gas', 'telefone', 'celular', 'conta de'],
    moradia: ['aluguel', 'condominio', 'iptu', 'reforma'],
    transporte: ['uber', '99', 'onibus', 'gasolina', 'combustivel', 'estacionamento', 'metro', 'pedagio', 'oficina', 'taxi'],
    beleza: ['cabelo', 'salao', 'manicure', 'unha', 'maquiagem', 'barbeiro', 'estetica'],
    lazer: ['cinema', 'restaurante', 'bar', 'lanche', 'pizza', 'show', 'viagem', 'passeio', 'ifood', 'netflix', 'spotify'],
    terceiros: ['terceiros', 'para minha mae', 'para meu pai', 'emprestei'],
    salario: ['salario', 'pagamento do trabalho'],
    extra: ['freela', 'freelance', 'renda extra', 'bico', 'venda', 'vendi'],
    reembolso: ['reembolso'],
    'terceiros-in': ['devolveu', 'devolucao', 'me pagou', 'me devolveu'],
    investimento: ['tesouro', 'cdb', 'acoes', 'investimento', 'lci', 'lca', 'fundo'],
    reserva: ['reserva', 'emergencia', 'caixinha'],
    previdencia: ['previdencia', 'aposentadoria'],
  };
  const has = (t, w) => new RegExp('(^|\\s)' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(\\s|$)').test(t);

  // remove trechos da frase para sobrar a descrição
  function cut(t, re) { return t.replace(re, ' '); }

  window.parseVoice = function (raw, tags, today) {
    const out = {};
    today = today || new Date();
    let t = ' ' + strip(raw).replace(/r\$\s*/g, ' rs ').replace(/[^a-z0-9,.$%\s]/g, ' ').replace(/\s+/g, ' ') + ' ';
    t = spelledToDigits(t).replace(/\s+/g, ' ');
    let rest = t;

    // tipo
    if (/\b(recebi|ganhei|entrou|caiu|recebimento|receita|me pagaram|me pagou|me devolveu|devolveu|vendi)\b/.test(t)) out.type = 'receita';
    else if (/\b(investi|apliquei|guardei|investimento|aplicacao|depositei na reserva|poupei)\b/.test(t)) out.type = 'investimento';
    else out.type = 'despesa';
    rest = cut(rest, /\b(eu|gastei|paguei|comprei|recebi|ganhei|entrou|caiu|investi|apliquei|guardei|poupei|foi|foram|deu|de gasto|uma despesa|despesa|receita|um investimento|investimento de)\b/g);

    // parcelas: "em 3 vezes", "3x", "parcelado em 3"
    let m = t.match(/\b(?:em\s+)?(\d{1,2})\s*(?:x|vezes|parcelas)\b/) || t.match(/\bparcelad[oa] em (\d{1,2})\b/);
    if (m) { const n = parseInt(m[1], 10); if (n > 1 && n <= 48) out.inst = n; rest = cut(rest, new RegExp('\\b(parcelad[oa] )?(em\\s+)?' + m[1] + '\\s*(x|vezes|parcelas)?\\b')); }
    rest = cut(rest, /\b(parcelad[oa]|a vista)\b/g);

    // valor: "R$ 45,90", "45 reais e 90 centavos", "45,90", "1.200"
    let cents = null;
    m = t.match(/\b(\d[\d.]*(?:,\d{1,2})?)\s*reais?(?:\s+e\s+(\d{1,2})\s*centavos?)?/);
    if (m) { cents = Math.round(num(m[1]) * 100) + (m[2] ? parseInt(m[2], 10) : 0); rest = cut(rest, m[0]); }
    if (cents == null) { m = t.match(/\brs\s*(\d[\d.]*(?:,\d{1,2})?)/); if (m) { cents = Math.round(num(m[1]) * 100); rest = cut(rest, m[0]); } }
    if (cents == null) { m = t.match(/\b(\d{1,3})\s+e\s+(\d{1,2})\s*centavos?\b/); if (m) { cents = parseInt(m[1], 10) * 100 + parseInt(m[2], 10); rest = cut(rest, m[0]); } }
    if (cents == null) { m = t.match(/\b(\d{1,2})\s*centavos?\b/); if (m) { cents = parseInt(m[1], 10); rest = cut(rest, m[0]); } }
    if (cents == null) {
      // primeiro número que não seja dia ("dia 5") nem parcela
      const re = /(^|\s)(?!dia\s)(\d[\d.]*(?:,\d{1,2})?)(?=\s)/g; let k;
      while ((k = re.exec(t))) {
        const before = t.slice(Math.max(0, k.index - 5), k.index + 1);
        if (/dia\s?$/.test(before) || (out.inst && k[2] === String(out.inst))) continue;
        cents = Math.round(num(k[2]) * 100); rest = cut(rest, new RegExp('(^|\\s)' + k[2].replace(/\./g, '\\.') + '(?=\\s)')); break;
      }
    }
    if (cents) out.amount = cents;
    rest = cut(rest, /\b(reais|real|centavos?|rs)\b/g);

    // data
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    if (/\banteontem\b/.test(t)) { d.setDate(d.getDate() - 2); out.date = ymd(d); }
    else if (/\bontem\b/.test(t)) { d.setDate(d.getDate() - 1); out.date = ymd(d); }
    else if (/\bamanha\b/.test(t)) { d.setDate(d.getDate() + 1); out.date = ymd(d); }
    else if (/\bhoje\b/.test(t)) out.date = ymd(d);
    m = t.match(new RegExp('\\bdia (\\d{1,2})(?: de (' + MONTHS.join('|') + '))?\\b'));
    if (m) {
      const day = parseInt(m[1], 10), mon = m[2] ? MONTHS.indexOf(m[2]) : today.getMonth();
      let y = today.getFullYear();
      if (m[2] && mon > today.getMonth() + 1) y -= 1; // "dia 20 de dezembro" falado em janeiro = ano passado
      const last = new Date(y, mon + 1, 0).getDate();
      if (day >= 1 && day <= 31) out.date = y + '-' + pad(mon + 1) + '-' + pad(Math.min(day, last));
      rest = cut(rest, m[0]);
    }
    rest = cut(rest, /\b(anteontem|ontem|hoje|amanha|agora|agora pouco)\b/g);

    // pagamento
    if (/\b(pix|debito)\b/.test(t)) out.payment = 'pix';
    else if (/\b(dinheiro|especie)\b/.test(t)) out.payment = 'dinheiro';
    else if (/\b(boleto|fatura)\b/.test(t)) out.payment = 'fatura';
    else if (/\b(cartao|credito)\b/.test(t)) out.payment = 'cartao';
    rest = cut(rest, /\b(n[oa]|pelo|pela|com|em|via)?\s*(pix|cartao de credito|cartao de debito|cartao|credito|debito|dinheiro|especie|boleto)\b/g);

    // fixo / pago
    if (/\b(fix[oa]|todo mes|todos os meses|mensal)\b/.test(t)) out.fixed = true;
    rest = cut(rest, /\b(fix[oa]|todo mes|todos os meses|mensal)\b/g);
    if (/\b(paguei|ja pag[oa]|ja paguei|esta pag[oa]|quitei)\b/.test(t)) out.paid = true;
    rest = cut(rest, /\b(ja|esta pag[oa]|pag[oa])\b/g);

    // tag: primeiro o nome das tags da pessoa, depois as palavras-chave
    const ofType = (tags || []).filter((g) => g.type === out.type);
    let tag = ofType.slice().sort((a, b) => b.name.length - a.name.length).find((g) => has(t, strip(g.name).replace(/[^a-z0-9 ]/g, ' ').trim()));
    if (!tag) {
      for (const id in TAG_WORDS) {
        const g = ofType.find((x) => x.id === id);
        if (g && TAG_WORDS[id].some((w) => has(t, w))) { tag = g; break; }
      }
    }
    if (tag) out.tag = tag.id;
    if (out.type === 'despesa' && tag && tag.id === 'contas' && !out.payment) out.payment = 'fatura';

    // descrição = o que sobrou, sem preposições soltas nas pontas
    const STOP = /^(no|na|nos|nas|de|do|da|dos|das|em|com|pra|para|o|a|os|as|um|uma|e|que|por|pelo|pela|reais)$/;
    let words = rest.replace(/[.,]/g, ' ').trim().split(/\s+/).filter(Boolean);
    while (words.length && STOP.test(words[0])) words.shift();
    while (words.length && STOP.test(words[words.length - 1])) words.pop();
    // devolve os acentos usando as palavras originais
    const orig = String(raw).replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean);
    words = words.map((w) => orig.find((o) => strip(o) === w) || w);
    let desc = words.join(' ').slice(0, 60);
    if (!desc && tag) desc = tag.name;
    if (desc) out.description = desc.charAt(0).toUpperCase() + desc.slice(1);
    return out;
  };
})();
