/* DUODÉCIMA · Ficha Oficial · Árvore de Habilidades (kits novos, H1–H10) · v6.1.0
   Mesmo sistema e mesmo formato da Ficha do Guia (Minhas Fichas: principia/ficha/arvore.js e dados.js), para a
   ficha passar de um lado para o outro sem perder nada:
   - state.arvore = { deus, ativas: { "1": id, …, "10": id }, passivas: [id…] }. No Legado composto (legado +
     legado), state.arvoreLegado guarda a segunda árvore; as duas vão só até o H5 e as passivas (4 + 3) seguem
     na escolha de Legado da ficha.
   - O kit de um deus com árvore é o que o personagem escolheu (mais as extras, que todo filho tem). Sem
     escolhas, o baralho começa vazio. Personagens antigos montam do zero; as artes das cartas antigas
     continuam em abilityVisuals.
   - Legado direto: o deus do legado oferece o kit inteiro para as trocas (a sua H5 por uma H3 do outro, por
     exemplo); a ativa que entra assume o espaço, o nível e o custo da que sai, como antes.
   Como entra: o bootstrap carrega este arquivo antes do app. Ele lê data/kits.json do Core e põe getters em
   DUODECIMA_ABILITIES, que respondem conforme o personagem salvo (lido de novo a cada gravação da ficha).
   Depois do app, mostra a barra da árvore em Poderes Divinos e o painel para montar; salvar grava a ficha e
   recarrega a página, para o app abrir já com as escolhas. Os espaços vazios aparecem como cartas nas grades de
   Ativas e Passivas (clicar abre o painel naquele espaço), e as cartas escolhidas ganham "Trocar". */
(() => {
  'use strict';

  const KEY = window.DUODECIMA_CHARACTER_STORAGE_KEY || 'duodecima_universal_stage4_v24';
  const AVISO = 'duodecima_arvore_salva';
  const CSS = 'kits-arvore-v600.css?v=6.1.0';
  let KITS = null;
  let atual = null; // resumo do personagem salvo
  const cache = new Map();

  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Os textos dos kits guardam as quebras de linha da Oficina (listas, subtítulos).
  const br = v => esc(v).replace(/\n/g, '<br>');
  const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const reduzido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ICO = {
    ok: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>',
    seta: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5L10.5 8 6 12.5"/></svg>',
    fechar: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>'
  };

  /* ---------------------------------------------------------------- dados */
  function local() {
    try { return /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('core') === 'local'; } catch (_) { return false; }
  }
  async function baixarKits() {
    const st = window.DUODECIMA_CORE_STATE || {};
    // Teste local: ?core=local lê o Core de localhost:5179 (só em localhost).
    const base = local() ? 'http://localhost:5179/' : String(st.base || 'https://stsedd.github.io/duodecima-core/').replace(/\/+$/, '') + '/';
    const arquivo = st.manifest?.files?.kits || (local() ? 'data/kits.json' : '');
    if (!arquivo) return null; // Core ainda sem kits novos: segue o kit antigo.
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 8000);
    try {
      const r = await fetch(`${base}${arquivo}?v=${encodeURIComponent(st.version || 'current')}`, { cache: local() ? 'no-store' : 'default', signal: ctl.signal });
      if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
      const j = await r.json();
      return Array.isArray(j?.deities) ? j : null;
    } finally { clearTimeout(t); }
  }
  function kitDe(id) {
    const ks = KITS?.deities || [];
    return ks.find(k => k.id === id) || ks.find(k => (k.aliases || []).some(a => norm(a) === norm(id))) || null;
  }
  const godDe = id => (window.DUODECIMA_GODS || []).find(g => g.id === id) || null;
  const nomeDeus = id => godDe(id)?.name || kitDe(id)?.name || id;
  const triunviro = id => godDe(id)?.group === 'Triunviro';
  const casa = h => (KITS?.progression || []).find(p => p.slot === Number(h)) || null;
  // Custo: o do espaço em que a habilidade entra; excepcionais (custo próprio acima do marco de origem) mantêm o delas.
  function custo(a, h) {
    const origem = casa(a.slot), aqui = casa(h);
    if (a.cost && origem && Number(a.cost) > Number(origem.cost)) return Number(a.cost);
    return Number(aqui?.cost ?? a.cost ?? 0);
  }
  // Mesmo formato do core-bridge (mapAbility), para o app tratar a carta como qualquer outra.
  function hab(k, godId, a, h) {
    const tres = a.mode === 'tres' && Array.isArray(a.stakes);
    const extra = [];
    if (!tres && a.effect) extra.push(a.effect);
    if (a.overcharge) extra.push(`Sobrecarga (+${a.overcharge.cost} de Energia): ${a.overcharge.effect || ''}${a.overcharge.condition ? ' Depois: ' + a.overcharge.condition : ''}`);
    const ativa = a.kind !== 'passive';
    const c = ativa && h ? casa(h) : null;
    return {
      id: a.id, name: a.name, type: ativa ? 'active' : 'passive',
      summary: a.summary || '', tiers: tres ? { low: a.stakes[0] || '', mid: a.stakes[1] || '', high: a.stakes[2] || '' } : null, extra: extra.join('\n\n'),
      level: c ? c.level : ativa ? 1 : null, slot: c ? c.slot : null,
      cost: ativa ? (h ? custo(a, h) : Number(a.cost || 0)) : null,
      isExtra: ativa && !a.slot, sourceGodId: godId,
      coreBlocks: [], coreTiers: [], coreCategory: ativa && !a.slot ? 'extra' : a.kind, choices: [], skillEffects: [],
      arvore: { dominio: a.domain, h: a.slot || null, minLevel: a.minLevel || null }
    };
  }
  // Trilha só da prole (domains[].noLegacy no Core, como Ambrosia e Néctar de Juventas): não vem por legado,
  // nem nas trocas do Legado direto nem em nenhum lado do Legado composto.
  const soDaProle = (k, a) => !!(k?.domains || []).find(t => t.id === a.domain)?.noLegacy;
  // composto: Legado composto. Só até o H5, sem extras, com todas as passivas (as 4 + 3 são escolhidas no Legado).
  function conjunto(godId, escolhas, composto) {
    const k = kitDe(godId);
    if (!k) return null;
    if (!escolhas || escolhas.deus !== godId) escolhas = { ativas: {}, passivas: [] };
    const porId = new Map(k.abilities.map(a => [a.id, a]));
    const actives = [];
    for (let h = 1; h <= (composto ? 5 : 10); h++) {
      const a = porId.get(escolhas.ativas?.[h]);
      if (a && a.kind !== 'passive' && a.slot && !(composto && soDaProle(k, a))) actives.push(hab(k, godId, a, h));
    }
    if (!composto) for (const a of k.abilities) if (a.kind !== 'passive' && !a.slot) actives.push(hab(k, godId, a, null));
    const passivas = composto ? k.abilities.filter(a => a.kind === 'passive' && !soDaProle(k, a)) : [...new Set(escolhas.passivas || [])].map(id => porId.get(id)).filter(a => a && a.kind === 'passive');
    return { passives: passivas.map(a => hab(k, godId, a, null)), actives };
  }
  // Kit inteiro, cada carta no próprio marco: o que o deus do Legado direto oferece para as trocas.
  function completo(godId) {
    const k = kitDe(godId);
    if (!k) return null;
    const ordem = new Map(k.domains.map((t, i) => [t.id, i]));
    const ativas = k.abilities.filter(a => a.kind !== 'passive' && !soDaProle(k, a)).sort((x, y) => (x.slot || 99) - (y.slot || 99) || (ordem.get(x.domain) ?? 0) - (ordem.get(y.domain) ?? 0));
    return { actives: ativas.map(a => hab(k, godId, a, a.slot || null)), passives: k.abilities.filter(a => a.kind === 'passive' && !soDaProle(k, a)).map(a => hab(k, godId, a, null)) };
  }

  /* ---------------------------------------------------------------- personagem salvo */
  function resumir(d) {
    if (!d || typeof d !== 'object') return null;
    const l = d.lineage || {};
    return {
      godId: d.godId || '', mortal: d.originType === 'mortal', tipo: l.type || 'normal', sec: l.secondaryGodId || '',
      arvore: d.arvore || null, arvoreLegado: d.arvoreLegado || null,
      nivel: Math.max(1, Number(d.level) || 1), nome: String(d.name || ''),
      pa: (l.directPrimaryPassives || []).length, pb: (l.directSecondaryPassives || []).length
    };
  }
  const assinatura = r => JSON.stringify(r ? [r.godId, r.mortal, r.tipo, r.sec, r.arvore, r.arvoreLegado] : null);
  function modo(r) {
    if (!r || r.mortal || triunviro(r.godId)) return { tipo: 'normal', sec: null, comp: false, dir: false };
    const sec = r.tipo !== 'normal' && r.sec && r.sec !== r.godId ? r.sec : null;
    return { tipo: sec ? r.tipo : 'normal', sec, comp: !!sec && r.tipo === 'compound', dir: !!sec && r.tipo === 'direct' };
  }
  function lerLocal() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { return null; } }
  // Antes do app, a ficha nova ou importada pode vir em __DUODECIMA_PRELOAD__; depois, vale o que está gravado.
  async function lerFicha(antesDoApp = false) {
    if (antesDoApp && window.__DUODECIMA_PRELOAD__) return window.__DUODECIMA_PRELOAD__;
    const d = lerLocal();
    if (d) return d;
    try { return (await window.DUODECIMA_LARGE_SHEETS?.get?.(KEY)) || null; } catch (_) { return null; }
  }

  /* ---------------------------------------------------------------- kits no lugar dos antigos */
  function conjuntoPara(id) {
    const r = atual, m = modo(r);
    const chave = id + '|' + assinatura(r);
    if (cache.has(chave)) return cache.get(chave);
    let set;
    if (r && id === r.godId) set = conjunto(id, r.arvore, m.comp);
    else if (m.sec && id === m.sec) set = m.comp ? conjunto(id, r.arvoreLegado, true) : completo(id);
    else set = conjunto(id, null, false);
    if (cache.size > 300) cache.clear();
    cache.set(chave, set);
    return set;
  }
  function instalar() {
    const db = window.DUODECIMA_ABILITIES;
    if (!db || !KITS) return 0;
    let n = 0;
    for (const id of Object.keys(db)) {
      if (!kitDe(id)) continue; // sem árvore (Minerva, deuses ainda fora do sistema novo): kit do Core como antes
      Object.defineProperty(db, id, { configurable: true, enumerable: true, get: () => conjuntoPara(id), set: () => {} });
      n++;
    }
    return n;
  }

  /* ---------------------------------------------------------------- regras da árvore */
  const vazioArv = godId => ({ deus: godId, ativas: {}, passivas: [] });
  const nAtivas = arv => Object.values(arv?.ativas || {}).filter(Boolean).length;
  const nomeTrilha = (k, id) => k.domains.find(t => t.id === id)?.label || id;
  const trilhaN = (k, id) => (Math.max(0, k.domains.findIndex(t => t.id === id)) % 6) + 1;
  const cor = (k, id) => `--t:var(--kta-c${trilhaN(k, id)})`;
  const limiteP = k => Number(k?.passiveLimit || KITS?.rules?.passives || 7);
  const liberadasNv = nivel => (KITS?.progression || []).filter(p => Number(p.level) <= nivel).length;

  function lados(r) {
    const m = modo(r);
    const l = [{ lado: 'principal', godId: r.godId, campo: 'arvore' }];
    if (m.comp) l.push({ lado: 'legado', godId: m.sec, campo: 'arvoreLegado' });
    // No Legado composto as duas árvores vêm por legado: o kit leva a marca, e problema() barra as trilhas só da prole.
    return l.map(t => ({ ...t, k: porLegado(kitDe(t.godId), m.comp), max: m.comp ? 5 : 10, comp: m.comp })).filter(t => t.k);
  }
  const porLegado = (k, sim) => (k && sim ? { ...k, porLegado: true } : k);
  const escolhasDe = (src, T) => (src?.[T.campo] && src[T.campo].deus === T.godId ? src[T.campo] : vazioArv(T.godId));
  function antesDe(k, arv, h) {
    const porId = new Map(k.abilities.map(a => [a.id, a]));
    const ids = [];
    for (let i = 1; i <= 10; i++) if ((h == null || i < h) && arv.ativas?.[i]) ids.push(arv.ativas[i]);
    for (const p of arv.passivas || []) ids.push(p);
    const tem = new Set(ids.filter(id => porId.has(id)));
    const porTrilha = new Map();
    for (const id of tem) { const d = porId.get(id).domain; porTrilha.set(d, (porTrilha.get(d) || 0) + 1); }
    return { tem, porTrilha };
  }
  // Pré-requisito de outro deus (legado) fica a cargo do mestre: aqui conta como cumprido.
  function cumpre(g, ctx) {
    if (!g) return true;
    const r = g.items.map(x => x.items ? cumpre(x, ctx) : x.domain ? (ctx.porTrilha.get(x.domain) || 0) >= x.count : x.deity ? true : ctx.tem.has(x.ability));
    return g.op === 'E' ? r.every(Boolean) : r.some(Boolean);
  }
  function textoReq(k, g) {
    const porId = new Map(k.abilities.map(a => [a.id, a]));
    const item = x => {
      if (x.items) return '(' + textoReq(k, x) + ')';
      if (x.domain) return `${x.count} de ${nomeTrilha(k, x.domain)}`;
      if (x.deity) { const o = kitDe(x.deity); return `${o?.abilities.find(a => a.id === x.ability)?.name || x.name || x.ability} (${o?.name || x.deity})`; }
      return porId.get(x.ability)?.name || x.name || x.ability;
    };
    return g.items.map(item).join(g.op === 'E' ? ' e ' : ' ou ');
  }
  function problema(k, arv, a, h, nivel) {
    if (k.porLegado && soDaProle(k, a)) return `Só a prole de ${k.name} monta ${nomeTrilha(k, a.domain)}; não vem por legado`;
    const ctx = antesDe(k, arv, a.kind === 'passive' ? null : h);
    ctx.tem.delete(a.id);
    if (a.prereq && !cumpre(a.prereq, ctx)) return 'Requer ' + textoReq(k, a.prereq);
    const todas = new Set([...Object.values(arv.ativas || {}), ...(arv.passivas || [])]);
    const ex = (a.incompatible || []).filter(id => todas.has(id));
    if (ex.length) return 'Não combina com ' + ex.map(id => k.abilities.find(x => x.id === id)?.name || id).join(', ');
    if (a.minLevel) {
      const ref = a.kind === 'passive' ? nivel : Number(casa(h)?.level || 0);
      if (ref < a.minLevel) return `A partir do nível ${a.minLevel}`;
    }
    return '';
  }
  function problemas(r, src) {
    const ts = lados(r), out = [];
    for (const T of ts) {
      const k = T.k, arv = escolhasDe(src, T), porId = new Map(k.abilities.map(a => [a.id, a]));
      const pre = ts.length > 1 ? `${k.name} · ` : '';
      for (let h = 1; h <= T.max; h++) {
        const id = arv.ativas?.[h], a = porId.get(id);
        if (id && !a) out.push(`${pre}H${h}: a habilidade escolhida não está mais no kit.`);
        else if (a) { const p = problema(k, arv, a, h, r.nivel); if (p) out.push(`${pre}H${h} · ${a.name}: ${p}.`); }
      }
      if (T.comp) continue;
      for (const id of arv.passivas || []) {
        const a = porId.get(id);
        if (!a) out.push('Uma passiva escolhida não está mais no kit.');
        else { const p = problema(k, arv, a, null, r.nivel); if (p) out.push(`${a.name}: ${p}.`); }
      }
      if ((arv.passivas || []).length > limiteP(k)) out.push(`Há mais passivas que o limite de ${k.name} (${limiteP(k)}).`);
    }
    return out;
  }
  const vazia = (r, src) => lados(r).every(T => { const a = escolhasDe(src, T); return !nAtivas(a) && !(!T.comp && (a.passivas || []).length); });

  /* ---------------------------------------------------------------- barra em Poderes Divinos */
  function marcos(k, arv, max, lib, nivel) {
    const porId = new Map(k.abilities.map(a => [a.id, a]));
    return Array.from({ length: max }, (_, i) => {
      const h = i + 1, a = porId.get(arv.ativas?.[h]);
      const p = a ? problema(k, arv, a, h, nivel) : '';
      return `<i class="${a ? 'is-on' : h <= lib ? 'is-lib' : ''}${p ? ' is-erro' : ''}"${a ? ` style="${cor(k, a.domain)}"` : ''}></i>`;
    }).join('');
  }
  function barraHtml() {
    const r = atual;
    if (!r || r.mortal) return '';
    const ts = lados(r);
    if (!ts.length || ts[0].godId !== r.godId) return '';
    const m = modo(r), T = ts[0], k = T.k, arv = escolhasDe(r, T), lib = Math.min(T.max, liberadasNv(r.nivel));
    const faixa = lib > 1 ? `H1 a H${lib}` : 'H1', lim = limiteP(k);
    const erros = problemas(r, r).length;
    const vz = vazia(r, r);
    const titulo = vz ? `O kit de ${k.name} agora é uma árvore` : ts.length > 1 ? `Árvores de ${ts.map(t => t.k.name).join(' e ')}` : `Árvore de ${k.name}`;
    const texto = vz
      ? `Monte o seu do zero: escolha uma ativa para cada espaço que o seu nível já liberou (${faixa})${m.comp ? `, nas duas árvores, do H1 ao H5` : ` e as passivas, até ${lim}`}. As artes que você pôs nas cartas antigas continuam guardadas.`
      : ts.map(t => { const a = escolhasDe(r, t); return `${ts.length > 1 ? `${t.k.name}: ` : ''}${nAtivas(a)}/${t.max} ativas${t.comp ? '' : ` · ${(a.passivas || []).length}/${limiteP(t.k)} passivas`}`; }).join(' · ');
    return `<div class="kta-barra${vz ? ' is-vazia' : ''}" data-kta-barra>
      <div class="kta-barra-txt">
        <span class="kta-kicker">Sistema novo · Árvore de Habilidades</span>
        <b class="kta-barra-tit">${esc(titulo)}</b>
        <p>${esc(texto)}${erros ? ` <span class="kta-alerta">${erros} ${erros === 1 ? 'ponto para ajustar' : 'pontos para ajustar'}</span>` : ''}</p>
        ${vz ? '' : `<div class="kta-marcos" aria-hidden="true" style="--kta-n:${T.max}">${marcos(k, arv, T.max, lib, r.nivel)}</div>`}
      </div>
      <button type="button" class="kta-btn kta-btn--pri" data-kta-abrir>${vz ? 'Montar a árvore' : 'Editar a árvore'}</button>
    </div>`;
  }
  let pedido = 0;
  const resumoDe = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return String(h); };
  function pintarBarras() {
    pedido = 0;
    pintarVagas();
    const html = barraHtml(), marca = resumoDe(html);
    for (const sec of document.querySelectorAll('.abilities-wrap')) {
      const velha = sec.querySelector(':scope > [data-kta-barra]');
      if (!html) { velha?.remove(); continue; }
      if (velha && velha.dataset.ktaMarca === marca) continue;
      const tmp = document.createElement('div');
      tmp.innerHTML = html;
      const nova = tmp.firstElementChild;
      nova.dataset.ktaMarca = marca;
      if (velha) velha.replaceWith(nova);
      else {
        const cab = sec.querySelector(':scope > .ability-section-head');
        if (cab) cab.after(nova); else sec.prepend(nova);
      }
    }
  }
  const pedirBarras = () => { if (!pedido) pedido = requestAnimationFrame(pintarBarras); };

  /* ---------------------------------------------------------------- vagas como cartas em Poderes Divinos */
  // Cada espaço vazio da árvore vira uma carta na grade de Ativas, e as passivas livres, uma carta na de Passivas.
  // No Legado composto as passivas saem da escolha de Legado, então só a árvore normal tem carta de passiva.
  function vagasDe(r) {
    const out = [];
    for (const T of lados(r)) {
      const arv = escolhasDe(r, T), lib = Math.min(T.max, liberadasNv(r.nivel));
      const de = T.lado === 'legado' ? T.k.name : '';
      const livres = T.comp ? 0 : limiteP(T.k) - (arv.passivas || []).length;
      if (livres > 0) out.push({ tipo: 'passiva', lado: T.lado, de, livres, lim: limiteP(T.k) });
      for (let h = 1; h <= T.max; h++) {
        if (arv.ativas?.[h]) continue;
        const c = casa(h) || {};
        out.push({ tipo: 'ativa', lado: T.lado, de, h, nivel: c.level, custo: c.cost, futuro: h > lib });
      }
    }
    return out;
  }
  function vagaHtml(v) {
    const ativa = v.tipo === 'ativa';
    const tit = ativa ? (v.futuro ? 'Ainda não liberado' : 'Escolher habilidade') : 'Escolher passiva';
    const sub = ativa ? (v.futuro ? `Abre no nível ${v.nivel}` : `${v.custo} de Energia`) : `${v.livres} de ${v.lim} livres`;
    return `<article class="ability-card ${ativa ? 'active' : 'passive'}-ability kta-vaga${v.futuro ? ' is-futuro' : ''}" data-kta-vaga>
      <button type="button" class="kta-vaga-btn" data-kta-abrir data-lado="${v.lado}"${ativa ? ` data-h="${v.h}"` : ' data-aba="passivas"'}>
        <span class="kta-vaga-mais" aria-hidden="true">+</span>
        <span class="kta-vaga-txt"><small>${ativa ? `H${v.h}` : 'Passiva'}${v.de ? ` · Legado de ${esc(v.de)}` : ''}</small><b>${tit}</b><span>${esc(sub)}</span></span>
      </button>
    </article>`;
  }
  // Mesma conta do mosaico do app (layoutAbilityMasonry), para as cartas novas não sobreporem as outras.
  function encaixar(grid) {
    if (window.innerWidth <= 760) return;
    const st = getComputedStyle(grid), row = parseFloat(st.gridAutoRows) || 8, gap = parseFloat(st.rowGap) || 10;
    grid.querySelectorAll(':scope > [data-kta-vaga]').forEach(c => { c.style.gridRowEnd = `span ${Math.max(1, Math.ceil((c.getBoundingClientRect().height + gap) / (row + gap)))}`; });
  }
  function pintarVagas() {
    const r = atual, ts = r && !r.mortal ? lados(r) : [];
    const ok = ts.length && ts[0].godId === r.godId;
    const vagas = ok ? vagasDe(r) : [];
    for (const sec of document.querySelectorAll('.abilities-wrap')) {
      for (const tipo of ['passiva', 'ativa']) {
        const grid = sec.querySelector(`:scope > .ability-group[data-ability-group="${tipo === 'ativa' ? 'active' : 'passive'}"] .ability-grid`);
        if (!grid) continue;
        const html = vagas.filter(v => v.tipo === tipo).map(vagaHtml).join(''), marca = resumoDe(html);
        if (grid.dataset.ktaVagas === marca) continue;
        grid.querySelectorAll(':scope > [data-kta-vaga]').forEach(c => c.remove());
        grid.dataset.ktaVagas = marca;
        grid.querySelector(':scope > .notice')?.toggleAttribute('hidden', !!html);
        if (html) { grid.insertAdjacentHTML('beforeend', html); encaixar(grid); }
      }
      // Cartas escolhidas: "Trocar" abre o painel no espaço delas (ou nas passivas).
      if (!ok) continue;
      for (const T of ts) {
        const arv = escolhasDe(r, T);
        for (const card of sec.querySelectorAll(`.ability-card[data-ability-source="${CSS_ESC(T.godId)}"]`)) {
          if (card.querySelector('.kta-trocar')) continue;
          const id = card.dataset.abilityId;
          const h = Object.keys(arv.ativas || {}).find(x => arv.ativas[x] === id);
          const passiva = !h && !T.comp && (arv.passivas || []).includes(id);
          if (!h && !passiva) continue;
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'kta-trocar'; b.dataset.ktaAbrir = ''; b.dataset.lado = T.lado;
          if (h) b.dataset.h = h; else b.dataset.aba = 'passivas';
          b.textContent = 'Trocar';
          b.title = h ? `Trocar a habilidade do H${h}` : 'Trocar as passivas';
          const alvo = card.querySelector('.ability-deck-toggle');
          if (alvo) alvo.before(b); else card.querySelector('.ability-head')?.append(b);
        }
      }
    }
  }
  const CSS_ESC = v => (window.CSS?.escape ? window.CSS.escape(v) : String(v).replace(/"/g, '\\"'));

  /* ---------------------------------------------------------------- painel (dialog) */
  const P = { dlg: null, r: null, d: null, lado: 'principal', aba: 'ativas', h: null, trilha: 'todas', mudou: false, sair: false, salvando: false, erro: '' };
  const ladosP = () => lados(P.r);
  const atualP = () => { const ts = ladosP(); return ts.find(t => t.lado === P.lado) || ts[0] || null; };
  const minhaP = T => { if (!P.d[T.campo] || P.d[T.campo].deus !== T.godId) P.d[T.campo] = vazioArv(T.godId); return P.d[T.campo]; };
  function proximo(h, T = atualP()) {
    if (!T) return null;
    const arv = escolhasDe(P.d, T), lib = Math.min(T.max, liberadasNv(P.r.nivel));
    for (let i = 1; i <= lib; i++) { const x = ((h + i - 1) % lib) + 1; if (!arv.ativas?.[x]) return x; }
    return null;
  }
  function textoHab(a) {
    const faixas = KITS?.rules?.stakes || ['0–15', '16–29', '30+'];
    const out = [];
    if (a.mode === 'tres' && Array.isArray(a.stakes)) out.push(`<div class="kta-estacas">${a.stakes.map((t, i) => t ? `<div><b>${esc(faixas[i])}</b><span>${br(t)}</span></div>` : '').join('')}</div>`);
    else if (a.effect) out.push(`<p>${br(a.effect)}</p>`);
    if (a.overcharge) out.push(`<div class="kta-sobre"><b>Sobrecarga · +${esc(a.overcharge.cost)} de Energia</b><span>${esc(a.overcharge.effect || '')}${a.overcharge.condition ? ' Depois: ' + esc(a.overcharge.condition) : ''}</span></div>`);
    return out.join('');
  }
  function opcao(k, arv, a, o) {
    const ativa = a.kind !== 'passive';
    const on = ativa ? arv.ativas?.[o.h] === a.id : (arv.passivas || []).includes(a.id);
    const p = problema(k, arv, a, o.h, P.r.nivel);
    const cheio = !ativa && !on && (arv.passivas || []).length >= o.lim;
    const off = !on && (!!p || cheio);
    const meta = [nomeTrilha(k, a.domain), ativa ? `H${a.slot}` : a.minLevel ? `Nível ${a.minLevel}+` : 'Passiva', ativa ? `${custo(a, o.h)} EN` : ''].filter(Boolean);
    const corpo = textoHab(a);
    return `<article class="kta-op${on ? ' is-on' : ''}${off ? ' is-off' : ''}${on && p ? ' is-erro' : ''}" style="${cor(k, a.domain)}">
      <button class="kta-pick" type="button" data-kta="${ativa ? 'ativa' : 'passiva'}"${ativa ? ` data-h="${o.h}"` : ''} data-id="${esc(a.id)}" aria-pressed="${on}"${off ? ' disabled' : ''}>
        <span class="kta-op-topo"><b class="kta-op-nome">${esc(a.name)}</b><span class="kta-marca" aria-hidden="true">${ICO.ok}</span></span>
        <small class="kta-op-meta"><i aria-hidden="true"></i>${esc(meta.join(' · '))}</small>
        ${a.summary ? `<span class="kta-op-resumo">${esc(a.summary)}</span>` : ''}
        ${p ? `<small class="kta-motivo">${esc(p)}</small>` : cheio ? `<small class="kta-motivo">Limite de ${o.lim} passivas atingido</small>` : ''}
      </button>
      ${corpo ? `<details class="kta-ler"><summary>Ler a habilidade</summary><div class="kta-ler-corpo">${corpo}</div></details>` : ''}
    </article>`;
  }
  const trilhasDe = (k, lista) => k.domains.map(t => t.id).filter(id => lista.some(a => a.domain === id));
  function pilulas(k, ids) {
    if (ids.length < 2) return '';
    return `<div class="kta-pilulas kta-trilhas" role="group" aria-label="Filtrar por trilha">
      <button type="button" class="kta-pil" data-kta="trilha" data-v="todas" aria-pressed="${P.trilha === 'todas'}">Todas</button>
      ${ids.map(id => `<button type="button" class="kta-pil" data-kta="trilha" data-v="${esc(id)}" aria-pressed="${P.trilha === id}" style="${cor(k, id)}"><i aria-hidden="true"></i>${esc(nomeTrilha(k, id))}</button>`).join('')}
    </div>`;
  }
  function casaHtml(k, arv, h, nivel) {
    const c = casa(h) || { level: '—', cost: '—' };
    const a = k.abilities.find(x => x.id === arv.ativas?.[h]);
    const futuro = Number(c.level) > nivel;
    const p = a ? problema(k, arv, a, h, nivel) : '';
    const sel = P.h === h;
    return `<button class="kta-casa${a ? ' is-on' : ''}${futuro ? ' is-futuro' : ''}${sel ? ' is-sel' : ''}${p ? ' is-erro' : ''}" type="button" data-kta="casa" data-h="${h}" aria-expanded="${sel}"${a ? ` style="${cor(k, a.domain)}"` : ''}>
      <span class="kta-h"><b>H${h}</b><small>nv ${esc(c.level)}</small></span>
      <span class="kta-casa-txt">${a
        ? `<b>${esc(a.name)}</b><small><i aria-hidden="true"></i>${esc(nomeTrilha(k, a.domain))} · ${custo(a, h)} de Energia</small>`
        : `<b class="kta-vazio">${futuro ? 'Ainda não liberado' : 'Escolher habilidade'}</b><small>${futuro ? `Abre no nível ${esc(c.level)} · dá para planejar` : `${esc(c.cost)} de Energia`}</small>`}${p ? `<small class="kta-motivo">${esc(p)}</small>` : ''}</span>
      <span class="kta-seta" aria-hidden="true">${ICO.seta}</span>
    </button>`;
  }
  function seletor(k, arv, h, nivel) {
    const c = casa(h) || { level: '—', cost: '—' };
    const outras = new Set(Object.entries(arv.ativas || {}).filter(([x, id]) => id && Number(x) !== h).map(([, id]) => id));
    const todas = k.abilities.filter(a => a.kind !== 'passive' && a.slot && a.slot <= h && !outras.has(a.id));
    const lista = todas.filter(a => P.trilha === 'todas' || a.domain === P.trilha);
    const grupos = [];
    for (let m = h; m >= 1; m--) {
      const g = lista.filter(a => a.slot === m);
      if (g.length) grupos.push(`<div class="kta-grupo"><b class="kta-label">Marco H${m}${m === h ? ' · deste espaço' : ''}</b><div class="kta-ops">${g.map(a => opcao(k, arv, a, { h })).join('')}</div></div>`);
    }
    const futuro = Number(c.level) > nivel;
    return `<div class="kta-esc" role="region" aria-label="Escolha do espaço H${h}">
      <div class="kta-esc-cab">
        <div><span class="kta-kicker">Espaço H${h} · nível ${esc(c.level)} · ${esc(c.cost)} de Energia</span>
        <h3 class="kta-esc-tit">${arv.ativas?.[h] ? 'Trocar a ativa do' : 'Escolha a ativa do'} H${h}</h3>
        <p class="kta-muted">Vale uma habilidade do H${h} ou de um marco anterior, pelo custo deste espaço.${futuro ? ` Este espaço abre no nível ${esc(c.level)}: a escolha fica planejada até lá.` : ''}</p></div>
        <button class="kta-icone" type="button" data-kta="casa" data-h="${h}" aria-label="Fechar a escolha do H${h}">${ICO.fechar}</button>
      </div>
      ${pilulas(k, trilhasDe(k, todas))}
      ${grupos.join('') || '<p class="kta-muted">Nenhuma habilidade desta trilha cabe neste espaço.</p>'}
    </div>`;
  }
  function painelHtml() {
    const r = P.r, ts = ladosP(), T = atualP();
    if (!T) return '';
    const k = T.k, arv = escolhasDe(P.d, T), nivel = r.nivel, lib = Math.min(T.max, liberadasNv(nivel)), lim = limiteP(k);
    const nP = (arv.passivas || []).length, nA = nAtivas(arv);
    const erros = problemas(r, P.d);
    const extras = T.comp ? [] : k.abilities.filter(a => a.kind !== 'passive' && !a.slot);
    const aba = T.comp ? 'ativas' : P.aba;
    const m = modo(r);
    const pas = T.comp
      ? `<div><dt>Passivas</dt><dd><b>${T.lado === 'principal' ? r.pa : r.pb}</b>/${T.lado === 'principal' ? 4 : 3}<small>no Legado</small></dd></div>`
      : `<div><dt>Passivas</dt><dd><b>${nP}</b>/${lim}</dd></div>`;
    const nota = m.comp
      ? `No Legado composto, ${esc(r.nome || 'o personagem')} monta duas árvores, só do H1 ao H5. As passivas (4 de ${esc(nomeDeus(r.godId))} e 3 de ${esc(nomeDeus(m.sec))}) continuam na escolha de Legado da ficha.`
      : m.dir ? `Legado de ${esc(nomeDeus(m.sec))}: depois de montar a árvore, até 2 ativas do H1 ao H5 e 3 passivas podem dar lugar a habilidades de ${esc(nomeDeus(m.sec))}, na escolha de Legado da ficha. A ativa que entra pode ser do mesmo marco ou de um anterior.` : '';

    let conteudo;
    if (aba === 'passivas') {
      const todas = k.abilities.filter(a => a.kind === 'passive');
      const lista = todas.filter(a => P.trilha === 'todas' || a.domain === P.trilha);
      const grupos = k.domains.map(t => {
        const g = lista.filter(a => a.domain === t.id);
        return g.length ? `<div class="kta-grupo"><b class="kta-label" style="${cor(k, t.id)}"><i aria-hidden="true"></i>${esc(t.label)}</b><div class="kta-ops">${g.map(a => opcao(k, arv, a, { h: null, lim })).join('')}</div></div>` : '';
      }).join('');
      conteudo = `<div class="kta-pas"><div class="kta-pas-cab"><p class="kta-muted">Toque para pôr ou tirar. ${nP >= lim ? `<b>Limite de ${lim} atingido:</b> tire uma para trocar.` : `Faltam ${lim - nP} de ${lim}.`} Algumas pedem outra habilidade antes ou só abrem num nível.</p>${pilulas(k, trilhasDe(k, todas))}</div>${grupos || '<p class="kta-muted">Nenhuma passiva nesta trilha.</p>'}</div>`;
    } else {
      const casas = [];
      for (let h = 1; h <= T.max; h++) {
        casas.push(casaHtml(k, arv, h, nivel));
        if (P.h === h) casas.push(seletor(k, arv, h, nivel));
      }
      if (extras.length) casas.push(`<div class="kta-extra"><span class="kta-label">Todo filho tem</span>${extras.map(a => `<b>${esc(a.name)}</b>`).join('')}</div>`);
      if (P.h == null) {
        const pronto = proximo(0) == null;
        casas.push(`<div class="kta-esc kta-esc--vazio"><span class="kta-kicker">Árvore de ${esc(k.name)}</span><h3 class="kta-esc-tit">${pronto ? `Tudo escolhido até o H${lib}` : 'Escolha um espaço'}</h3><p class="kta-muted">${pronto ? (lib < T.max ? 'Os próximos espaços abrem quando o personagem sobe de nível. Toque num espaço para planejar ou trocar.' : 'Toque num espaço para trocar a escolha.') : 'Toque num espaço para ver o que cabe nele.'}</p></div>`);
      }
      conteudo = `<div class="kta-grade" style="--kta-linhas:${T.max + (extras.length ? 1 : 0)}">${casas.join('')}</div>`;
    }

    const ladosHtml = ts.length > 1 ? `<div class="kta-lados" role="group" aria-label="Qual árvore montar">${ts.map(t => `<button type="button" data-kta="lado" data-v="${t.lado}" aria-pressed="${t.lado === T.lado}"><small>${t.lado === 'principal' ? 'Primeira origem' : 'Segunda origem'}</small><b>${esc(t.k.name)}</b><span>${nAtivas(escolhasDe(P.d, t))}/${t.max}</span></button>`).join('')}</div>` : '';
    const rodape = P.sair
      ? `<p class="kta-rodape-txt"><b>Sair sem salvar?</b> As escolhas feitas agora se perdem.</p><div class="kta-rodape-bts"><button type="button" class="kta-btn" data-kta="ficar">Continuar montando</button><button type="button" class="kta-btn kta-btn--perigo" data-kta="descartar">Descartar</button></div>`
      : `<p class="kta-rodape-txt">${P.erro ? `<b class="kta-alerta">${esc(P.erro)}</b>` : P.mudou ? 'Há escolhas ainda não salvas. Ao salvar, a ficha recarrega com o baralho novo.' : 'As escolhas valem para o baralho assim que você salvar.'}</p><div class="kta-rodape-bts"><button type="button" class="kta-btn" data-kta="fechar">${P.mudou ? 'Cancelar' : 'Fechar'}</button><button type="button" class="kta-btn kta-btn--pri" data-kta="salvar"${!P.mudou || P.salvando ? ' disabled' : ''}>${P.salvando ? 'Salvando…' : 'Salvar na ficha'}</button></div>`;

    return `<div class="kta-janela">
      <header class="kta-cab">
        <div class="kta-cab-tit"><span class="kta-kicker">Árvore de Habilidades · nível ${nivel}</span><h2>${ts.length > 1 ? `Árvores de ${esc(ts[0].k.name)} e ${esc(ts[1].k.name)}` : `Árvore de ${esc(k.name)}`}</h2></div>
        <button type="button" class="kta-icone" data-kta="fechar" aria-label="Fechar a árvore">${ICO.fechar}</button>
      </header>
      <div class="kta-corpo" data-kta-corpo>
        ${nota ? `<p class="kta-nota">${nota}</p>` : ''}
        ${ladosHtml}
        <div class="kta-resumo">
          <div class="kta-marcos" aria-hidden="true" style="--kta-n:${T.max}">${marcos(k, arv, T.max, lib, nivel)}</div>
          <dl class="kta-num"><div><dt>Ativas</dt><dd><b>${nA}</b>/${T.max}</dd></div><div><dt>Liberadas</dt><dd><b>${lib > 1 ? `H1–H${lib}` : 'H1'}</b>nível ${nivel}</dd></div>${pas}</dl>
        </div>
        ${erros.length ? `<div class="kta-erros" role="status"><b>Ajuste antes de jogar</b><ul>${erros.map(e => `<li>${esc(e)}</li>`).join('')}</ul></div>` : ''}
        <div class="kta-abas">${T.comp ? `<span class="kta-label">Ativas de ${esc(k.name)} · H1 a H5</span>` : `<div class="kta-pilulas" role="group" aria-label="Parte da árvore"><button type="button" class="kta-pil" data-kta="aba" data-v="ativas" aria-pressed="${aba !== 'passivas'}">Ativas <small>${nA}/10</small></button><button type="button" class="kta-pil" data-kta="aba" data-v="passivas" aria-pressed="${aba === 'passivas'}">Passivas <small>${nP}/${lim}</small></button></div>`}</div>
        ${conteudo}
      </div>
      <footer class="kta-rodape${P.sair ? ' is-sair' : ''}">${rodape}</footer>
    </div>`;
  }
  function pintarPainel(rolarAberto) {
    if (!P.dlg) return;
    const corpo = P.dlg.querySelector('[data-kta-corpo]');
    const topo = corpo ? corpo.scrollTop : 0;
    const foco = document.activeElement && P.dlg.contains(document.activeElement) ? document.activeElement : null;
    const chaveFoco = foco ? [foco.dataset.kta, foco.dataset.h, foco.dataset.id, foco.dataset.v].join('|') : '';
    P.dlg.innerHTML = painelHtml();
    const novo = P.dlg.querySelector('[data-kta-corpo]');
    if (novo) novo.scrollTop = topo;
    if (chaveFoco) {
      const alvo = [...P.dlg.querySelectorAll('[data-kta]')].find(el => [el.dataset.kta, el.dataset.h, el.dataset.id, el.dataset.v].join('|') === chaveFoco);
      (alvo && !alvo.disabled ? alvo : null)?.focus({ preventScroll: true });
    }
    if (rolarAberto) mostrarAberto();
  }
  // Leva o espaço aberto para perto do topo do painel (na tela estreita a escolha abre embaixo dele).
  function mostrarAberto() {
    requestAnimationFrame(() => {
      const corpo = P.dlg?.querySelector('[data-kta-corpo]'), el = corpo?.querySelector('.kta-casa.is-sel');
      if (!el) return;
      const caixa = corpo.getBoundingClientRect(), t = el.getBoundingClientRect().top;
      if (t < caixa.top + 8 || t > caixa.bottom - 160) corpo.scrollBy({ top: t - caixa.top - 12, behavior: reduzido() ? 'auto' : 'smooth' });
    });
  }
  // o (opcional, do botão clicado): { h, lado, aba } abre o painel já num espaço, no lado do legado ou nas passivas.
  async function abrir(o) {
    const d = await lerFicha();
    const r = resumir(d);
    if (!r || !KITS) return;
    if (!lados(r).length) return;
    P.r = r;
    P.d = { arvore: JSON.parse(JSON.stringify(d.arvore || null)), arvoreLegado: JSON.parse(JSON.stringify(d.arvoreLegado || null)) };
    P.lado = 'principal'; P.aba = 'ativas'; P.trilha = 'todas'; P.mudou = false; P.sair = false; P.salvando = false; P.erro = '';
    if (o?.lado === 'legado' && lados(r).some(t => t.lado === 'legado')) P.lado = 'legado';
    if (o?.aba === 'passivas') { P.aba = 'passivas'; P.h = null; } else P.h = o?.h ? Number(o.h) : proximo(0);
    if (!P.dlg) {
      P.dlg = document.createElement('dialog');
      P.dlg.className = 'kta-dialog';
      P.dlg.setAttribute('aria-label', 'Árvore de Habilidades');
      P.dlg.addEventListener('click', aoClicar);
      P.dlg.addEventListener('cancel', e => { if (P.mudou && !P.salvando) { e.preventDefault(); P.sair = true; pintarPainel(); P.dlg.querySelector('[data-kta="ficar"]')?.focus(); } });
      P.dlg.addEventListener('close', () => { document.documentElement.classList.remove('kta-aberto'); P.sair = false; });
      document.body.appendChild(P.dlg);
    }
    pintarPainel();
    document.documentElement.classList.add('kta-aberto');
    P.dlg.showModal();
    P.dlg.querySelector('.kta-casa.is-sel, .kta-casa')?.focus({ preventScroll: true });
    mostrarAberto();
  }
  function fechar(forcar) {
    if (!P.dlg?.open) return;
    if (P.mudou && !forcar) { P.sair = true; pintarPainel(); P.dlg.querySelector('[data-kta="ficar"]')?.focus(); return; }
    P.dlg.close();
  }
  async function salvar() {
    if (!P.mudou || P.salvando) return;
    P.salvando = true; P.erro = ''; pintarPainel();
    try {
      try { await window.DUODECIMA_SAVE_PENDING; } catch (_) {}
      let d = lerLocal(), grande = false;
      if (!d && window.DUODECIMA_LARGE_SHEETS) { d = await window.DUODECIMA_LARGE_SHEETS.get(KEY); grande = !!d; }
      if (!d) throw new Error('Não encontrei a ficha salva neste navegador.');
      if ((d.godId || '') !== P.r.godId) throw new Error('A ficha mudou de divindade enquanto a árvore estava aberta. Feche e abra de novo.');
      for (const T of ladosP()) d[T.campo] = P.d[T.campo] && P.d[T.campo].deus === T.godId ? P.d[T.campo] : vazioArv(T.godId);
      d.updatedAt = new Date().toISOString();
      if (grande) await window.DUODECIMA_LARGE_SHEETS.put(KEY, d);
      else localStorage.setItem(KEY, JSON.stringify(d));
      try { sessionStorage.setItem(AVISO, '1'); } catch (_) {}
      location.reload();
    } catch (err) {
      console.error('[Ficha] Árvore não salva.', err);
      P.salvando = false;
      P.erro = err?.message && !/quota/i.test(err.name || '') ? err.message : 'Não foi possível salvar. Exporte o JSON da ficha antes de tentar de novo.';
      pintarPainel();
    }
  }
  function aoClicar(e) {
    if (e.target === P.dlg) { fechar(); return; } // clique fora da janela
    const el = e.target.closest('[data-kta]');
    if (!el || el.disabled) return;
    const T = atualP();
    switch (el.dataset.kta) {
      case 'fechar': fechar(); break;
      case 'ficar': P.sair = false; pintarPainel(); break;
      case 'descartar': fechar(true); break;
      case 'salvar': salvar(); break;
      case 'lado': P.lado = el.dataset.v === 'legado' ? 'legado' : 'principal'; P.aba = 'ativas'; P.trilha = 'todas'; P.h = proximo(0); pintarPainel(true); break;
      case 'aba': P.aba = el.dataset.v === 'passivas' ? 'passivas' : 'ativas'; P.trilha = 'todas'; pintarPainel(); break;
      case 'trilha': P.trilha = el.dataset.v || 'todas'; pintarPainel(); break;
      case 'casa': { const h = Number(el.dataset.h); P.h = P.h === h ? null : h; P.trilha = 'todas'; pintarPainel(true); break; }
      case 'ativa': {
        const h = Number(el.dataset.h), id = el.dataset.id;
        if (!T || !h || !id || h > T.max) return;
        const arv = minhaP(T);
        arv.ativas = { ...(arv.ativas || {}) };
        const tirou = arv.ativas[h] === id;
        if (tirou) delete arv.ativas[h]; else arv.ativas[h] = id;
        P.mudou = true; P.sair = false; P.erro = '';
        // Escolheu: segue para o próximo espaço liberado que ainda está vazio.
        if (!tirou) { P.h = proximo(h, T); P.trilha = 'todas'; }
        pintarPainel(!tirou);
        break;
      }
      case 'passiva': {
        if (!T || T.comp) return;
        const arv = minhaP(T), set = new Set(arv.passivas || []), id = el.dataset.id, lim = limiteP(T.k);
        if (set.has(id)) set.delete(id);
        else if (set.size < lim) set.add(id);
        else return;
        arv.passivas = [...set];
        P.mudou = true; P.sair = false; P.erro = '';
        pintarPainel();
        break;
      }
    }
  }

  /* ---------------------------------------------------------------- arranque */
  function avisoSalvo() {
    let salvo = false;
    try { salvo = sessionStorage.getItem(AVISO) === '1'; sessionStorage.removeItem(AVISO); } catch (_) {}
    if (!salvo) return;
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = 'Árvore salva: o baralho já mostra as habilidades escolhidas.';
    t.classList.remove('hidden');
    setTimeout(() => t.classList.add('hidden'), 3600);
  }
  function depoisDoApp() {
    if (!document.querySelector(`link[data-kta-css]`)) {
      const l = document.createElement('link');
      l.rel = 'stylesheet'; l.href = CSS; l.dataset.ktaCss = '1';
      document.head.appendChild(l);
    }
    document.addEventListener('click', e => { const b = e.target.closest('[data-kta-abrir]'); if (b) { e.preventDefault(); abrir({ ...b.dataset }); } });
    new MutationObserver(muts => {
      if (muts.some(m => [...m.addedNodes].some(n => n.nodeType === 1 && !n.closest?.('[data-kta-barra], .kta-dialog, [data-kta-vaga], .kta-trocar')))) pedirBarras();
    }).observe(document.body, { childList: true, subtree: true });
    pedirBarras();
    setTimeout(avisoSalvo, 400);
  }

  window.DUODECIMA_KITS_ARVORE_READY = (async () => {
    try {
      KITS = await baixarKits();
      if (!KITS) return false;
      atual = resumir(await lerFicha(true));
      const n = instalar();
      if (!n) return false;
      // A cada gravação da ficha, o resumo é relido: trocar de deus, de legado ou importar outra ficha muda o kit.
      window.addEventListener('duodecima:save-status', async e => {
        const st = e.detail?.status;
        if (st !== 'saved' && st !== 'temporary') return;
        let d = lerLocal();
        if (!d && window.DUODECIMA_LARGE_SHEETS) { try { d = await window.DUODECIMA_LARGE_SHEETS.get(KEY); } catch (_) {} }
        const r = resumir(d);
        if (!r) return;
        atual = r;
        pedirBarras();
      });
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', depoisDoApp, { once: true });
      else depoisDoApp();
      window.DUODECIMA_KITS_ARVORE = { versao: '6.1.0', abrir, get kits() { return KITS; } };
      return true;
    } catch (err) {
      console.warn('[Ficha] Árvore de Habilidades indisponível; seguindo com os kits do Core.', err);
      return false;
    }
  })();
})();
