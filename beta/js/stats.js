/*
 * Estatísticas de uso anônimas (PostHog e GoatCounter).
 * Só saem os eventos chamados no app, com um código aleatório por aparelho.
 * Nunca envie valores, descrições, tags, nomes, PIN ou qualquer texto digitado.
 * Sem script de terceiros: nada de gravação de tela nem captura automática de cliques.
 * Quem quiser recusa em Ajustes > Privacidade.
 */
(function () {
  const P = 'mgb'; // prefixo das chaves no aparelho
  const KEY = 'phc_zL5Xra8GxAMdAdxK6BUg3zzSFHn3AsBNfvJUZo2GChPL'; // chave pública do projeto (só envia eventos)
  const URL_PH = 'https://us.i.posthog.com/i/v0/e/';
  const publicado = /github\.io$/.test(location.hostname); // só conta no site publicado
  const ls = {
    get: (k) => { try { return localStorage.getItem(P + '.' + k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(P + '.' + k, v); } catch (e) {} },
  };
  const aceito = () => !!ls.get('aceite'); // sem aceite dos termos, nada é enviado nem guardado
  const ligado = () => aceito() && ls.get('stats') !== 'off';
  const hoje = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  let faixa = 'primeiro-dia';
  function calcFaixa() {
    if (!ls.get('first')) ls.set('first', hoje());
    const dias = Math.round((new Date(hoje() + 'T12:00') - new Date(ls.get('first') + 'T12:00')) / 86400000);
    faixa = dias === 0 ? 'primeiro-dia' : dias <= 7 ? 'voltou-1a-semana' : dias <= 30 ? 'voltou-1o-mes' : dias <= 90 ? 'usando-1-a-3-meses' : 'usando-mais-de-3-meses';
  }

  // De onde a pessoa veio: só aceita os valores dos links de divulgação; vale o primeiro
  const ORIGENS = ['tiktok', 'linkedin'];
  const utm = (new URLSearchParams(location.search).get('utm_source') || '').toLowerCase();
  const origemLink = ORIGENS.includes(utm) ? utm : ''; // só vai para o aparelho depois do aceite
  const origem = () => (ORIGENS.includes(ls.get('origem')) ? ls.get('origem') : origemLink || 'sem-link');

  // Edição pela pasta do site (oficial, beta ou outra nova) e número da versão pelo rodapé:
  // versões novas entram no PostHog sem precisar editar este arquivo.
  const pasta = location.pathname.split('/')[2] || '';
  const edicao = pasta && !pasta.includes('.') ? pasta : 'oficial';
  const rodape = document.querySelector('.version');
  const versaoApp = ((rodape && rodape.textContent.match(/V\d+/)) || ['sem-versao'])[0];

  function codigo() {
    let id = ls.get('aid');
    if (!id) { id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join(''); ls.set('aid', id); }
    return id;
  }
  function aparelho() {
    const ua = navigator.userAgent;
    const os = /Android/.test(ua) ? 'Android' : /iPad|iPhone|iPod/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac OS X' : /Linux/.test(ua) ? 'Linux' : 'Outro';
    return { $os: os, $device_type: os === 'Android' || os === 'iOS' ? 'Mobile' : 'Desktop' };
  }

  function ev(nome, extra) {
    if (!publicado || !ligado()) return;
    const properties = Object.assign({
      $process_person_profile: false, // sem perfil de pessoa
      versao: edicao, versao_app: versaoApp, dias_de_uso: faixa, origem: origem(),
      instalado: !!(window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true,
    }, aparelho(), extra || {});
    try {
      fetch(URL_PH, { method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ api_key: KEY, event: nome, distinct_id: codigo(), properties }) }).catch(() => {});
    } catch (e) {}
  }

  // Contador simples (GoatCounter): imagem de 1 pixel
  function goat(path, title, event) {
    const q = 'p=' + encodeURIComponent(path) + '&t=' + encodeURIComponent(title) + (event ? '&e=true' : '') + '&rnd=' + Math.random().toString(36).slice(2, 8);
    new Image().src = 'https://minhasfinancas.goatcounter.com/count?' + q;
  }
  function abertura() {
    if (!ligado()) return;
    calcFaixa();
    if (origemLink && !ls.get('origem')) ls.set('origem', origemLink);
    if (!publicado) return;
    ev('app_aberto');
    const o = origem();
    if (o !== 'sem-link' && !ls.get('origemContada')) {
      goat('beta/origem/' + o, 'Beta: Aparelho que veio do ' + o, true);
      ls.set('origemContada', '1');
    }
    goat('beta/abertura', 'Beta: App aberto');
    if (ls.get('lastCount') !== hoje()) {
      goat('beta/uso-diario/' + faixa, 'Beta: Aparelho ativo hoje: ' + faixa.replace(/-/g, ' '), true);
      ls.set('lastCount', hoje());
    }
  }

  window.Stats = {
    ev,
    ligado,
    aceito,
    aceitar() { if (aceito()) return; ls.set('aceite', new Date().toISOString() + ' termos 30/12/2026'); abertura(); },
    ligar(on) { ls.set('stats', on ? 'on' : 'off'); },
  };
  abertura();
})();
