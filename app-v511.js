(async () => {
  'use strict';

  const SCHEMA_VERSION = 24;
  const STORAGE_KEY = window.DUODECIMA_CHARACTER_STORAGE_KEY || 'duodecima_universal_stage4_v24';
  const SHEET_BACKUP_DB = 'duodecima_sheet_backups_v1';
  const SHEET_BACKUP_STORE = 'snapshots';
  const SHEET_BACKUP_LIMIT = 8;
  const SHEET_BACKUP_FALLBACK_KEY = 'duodecima_sheet_backup_fallback_v1';
    const LEGACY_KEYS = [
    'duodecima_universal_stage4_v23','duodecima_universal_stage4_v22','duodecima_universal_stage4_v21','duodecima_universal_stage3a_v20','duodecima_universal_stage2m_v19','duodecima_universal_stage2l_v18','duodecima_universal_stage2k_v17','duodecima_universal_stage2h_v14','duodecima_universal_stage2g_v13','duodecima_universal_stage2f_v12','duodecima_universal_stage2e_v11','duodecima_universal_stage2d_v10','duodecima_universal_stage2c_v9','duodecima_universal_stage2b_v8','duodecima_universal_stage2a_v7','duodecima_universal_stage1f_v6','duodecima_universal_stage1e_v5','duodecima_universal_stage1d_v4',
    'duodecima_universal_stage1c_v3','duodecima_universal_stage1b_v2','duodecima_universal_stage1a_v1'
  ];
  const ATTRS = [
    ['for','FOR','Força'],['des','DES','Destreza'],['con','CON','Constituição'],
    ['int','INT','Inteligência'],['fe','FÉ','Fé'],['car','CAR','Carisma']
  ];
  const GROUP_ORDER = ['Dii Regales','Dii Consentis','Dii Inferi','Alati','Ventis','Numina'];
  // Dii Regales é o grupo de exibição (Iuppiter, Juno, Netuno, Plutão, Proserpina, Summanus). O grupo do Core
  // continua valendo para a regra (isTriumvir): só os Triunviros não usam Legado.
  const REGALES = new Set(['iuppiter','juno','netuno','plutao','proserpina','summanus']);
  const groupOf = g => REGALES.has(g?.id) ? 'Dii Regales' : g?.group;
  const GROUP_LABEL = {
    'Dii Regales':'Dii Regales','Dii Consentis':'Dii Consentis','Dii Inferi':'Dii Inferi',
    'Alati':'Alati','Ventis':'Ventis','Numina':'Numina'
  };
  const INVENTORY_CATEGORIES = [
    ['arma-corpo','Arma (corpo a corpo)'],
    ['arma-distancia','Arma (à distância)'],
    ['consumivel','Consumível'],
    ['item-magico','Item mágico'],
    ['municao','Munição'],
    ['outro','Outro']
  ];
  const THEME_PALETTES = {
    red:{label:'Vermelho'}, pink:{label:'Rosa'}, blue:{label:'Azul'}, orange:{label:'Laranja'}, green:{label:'Verde'}, purple:{label:'Roxo'},
    gold:{label:'Dourado'}, silver:{label:'Prata'}, wine:{label:'Vinho'}, teal:{label:'Teal'}, sepia:{label:'Sépia'},
    blush:{label:'Blush'}, peach:{label:'Peach'}, lilac:{label:'Lilac'}, sage:{label:'Sage'}, lemon:{label:'Lemon'},
    mauve:{label:'Mauve'}, coral:{label:'Coral'}, aqua:{label:'Aqua'}, sand:{label:'Sand'}, sky:{label:'Sky'},
    'mono-black':{label:'Mono Black'}, 'mono-white':{label:'Mono White'}
  };

  // v5.14 — API visual estável para temas. Os slots ficam presentes mesmo
  // quando o tema padrão prefere escondê-los, permitindo que um tema exclusivo
  // troque ícones, frames e tipografia sem alterar a lógica da ficha.
  const THEME_RESOURCE_ICONS = {hp:'♥',en:'⚡',san:'🧠',defense:'🛡',dt:'⌖',cast:'✦',divine:'⚡'};
  function themeIconSlot(kind){return `<span class="theme-resource-icon" data-theme-icon="${esc(kind)}" aria-hidden="true">${THEME_RESOURCE_ICONS[kind]||'✦'}</span>`}
  function themeResourceAttrs(kind,id='',key=''){return `data-theme-component="resource" data-resource-kind="${esc(kind)}"${id?` data-resource-id="${esc(id)}"`:''}${key?` data-resource-key="${esc(key)}"`:''}`}

  const ITEM_LIBRARY = [
    {id:'heal-minor',group:'Alquimia',kind:'inventory',category:'consumivel',name:'Poção de Cura Menor',effect:'Cura 2d4+2 de HP',notes:'Recupera 2d4+2 de HP.',qty:1,showInDeck:true},
    {id:'heal-major',group:'Alquimia',kind:'inventory',category:'consumivel',name:'Poção de Cura Maior',effect:'Cura 4d4+4 de HP',notes:'Recupera 4d4+4 de HP.',qty:1,showInDeck:true},
    {id:'heal-superior',group:'Alquimia',kind:'inventory',category:'consumivel',name:'Poção de Cura Superior',effect:'Cura 8d4+8 de HP',notes:'Recupera 8d4+8 de HP.',qty:1,showInDeck:true},
    {id:'porte-fisico',group:'Alquimia',kind:'inventory',category:'consumivel',name:'Poção de Porte Físico',effect:'Vantagem em testes de FOR, DES e CON por 1 hora',notes:'Por 1 hora, concede vantagem em testes de Força, Destreza e Constituição. Não afeta ataques nem defesas.',qty:1,showInDeck:true},
    {id:'porte-mental',group:'Alquimia',kind:'inventory',category:'consumivel',name:'Poção de Porte Mental',effect:'Vantagem em testes de INT, FÉ e CAR por 1 hora',notes:'Por 1 hora, concede vantagem em testes de Inteligência, Fé e Carisma, incluindo foco, autocontrole e resistências mentais relacionadas.',qty:1,showInDeck:true},
    {id:'bottled-breath',group:'Alquimia',kind:'inventory',category:'consumivel',name:'Bottled Breath',effect:'Respira debaixo d’água por 30 min',notes:'Permite respirar debaixo d’água por 30 minutos.',qty:1,showInDeck:true},
    {id:'oil-slipperiness',group:'Alquimia',kind:'inventory',category:'consumivel',name:'Oil of Slipperiness',effect:'+2 contra agarrões e amarras por 1 hora',notes:'Por 1 hora, concede +2 contra agarrões, amarras e contenções semelhantes.',qty:1,showInDeck:true},
    {id:'res-elemental',group:'Alquimia',kind:'inventory',category:'consumivel',name:'Poção de Resistência Elemental',effect:'Resistência temporária a um elemento',notes:'Concede resistência temporária a um tipo de dano elemental escolhido.',qty:1,showInDeck:true,ask:'elemental'},
    {id:'res-veneno',group:'Alquimia',kind:'inventory',category:'consumivel',name:'Poção de Resistência a Veneno',effect:'Resistência a veneno e +2 contra envenenamento',notes:'Concede resistência a dano de veneno e +2 em testes contra ser envenenado.',qty:1,showInDeck:true},
    {id:'invisibilidade',group:'Alquimia',kind:'inventory',category:'consumivel',name:'Poção da Invisibilidade',effect:'Invisível por 1 hora',notes:'Torna o usuário invisível por 1 hora. Ações ofensivas encerram o efeito imediatamente.',qty:1,showInDeck:true},
    {id:'totem-vantagem',group:'Alquimia',kind:'inventory',category:'item-magico',name:'Totem da Vantagem',effect:'1 uso: Ataque, Defesa ou Perícia com vantagem',notes:'Uma vez, permite realizar um teste de Ataque, Defesa ou Perícia com vantagem. Após o uso, perde a magia e se torna um item comum.',qty:1,showInDeck:true},
    {id:'falar-animais',group:'Alquimia',kind:'inventory',category:'consumivel',name:'Poção de Falar com Animais',effect:'Comunicação com um tipo de animal por 1 hora',notes:'Permite compreender e se comunicar com um tipo específico de animal por 1 hora.',qty:1,showInDeck:true,ask:'animal'},
    {id:'heroismo',group:'Alquimia',kind:'inventory',category:'consumivel',name:'Poção de Heroísmo',effect:'3 turnos: vantagem contra medo + 2 HP/turno',notes:'Por 3 turnos, concede vantagem contra medo, pânico, terror e semelhantes. Nesse período, o usuário recebe 2 HP no início de seus turnos.',qty:1,showInDeck:true},
    {id:'res-charme-medo',group:'Alquimia',kind:'inventory',category:'consumivel',name:'Poção de Resistência a Enfeitiçamento ou Medo',effect:'Vantagem contra charme e medo por 1 minuto',notes:'Por 1 minuto, concede vantagem contra medo, pavor, charme, fascinação, manipulação emocional, sedução mágica e efeitos semelhantes.',qty:1,showInDeck:true},
    {id:'velocidade',group:'Alquimia',kind:'inventory',category:'consumivel',name:'Poção da Velocidade',effect:'+2 em testes de DES e Defesa (não ataques)',notes:'Aumenta temporariamente a velocidade do usuário. Soma +2 em testes de Destreza, incluindo Defesa, desde que não sejam ataques.',qty:1,showInDeck:true},
    {id:'lagrimas-grifo',group:'Alquimia',kind:'inventory',category:'consumivel',name:'Poção de Lágrimas de Grifo',effect:'3 turnos: 1d4+1 HP no início do turno',notes:'Por 3 turnos, recupera 1d4+1 HP no início do turno do usuário.',qty:1,showInDeck:true},
    {id:'lagrimas-grifo-maior',group:'Alquimia',kind:'inventory',category:'consumivel',name:'Poção de Lágrimas de Grifo Maior',effect:'3 turnos: 2d4+2 HP no início do turno',notes:'Por 3 turnos, recupera 2d4+2 HP no início do turno do usuário.',qty:1,showInDeck:true},
    {id:'lagrimas-grifo-suprema',group:'Alquimia',kind:'inventory',category:'consumivel',name:'Poção de Lágrimas de Grifo Suprema',effect:'3 turnos: 3d4+4 HP no início do turno',notes:'Por 3 turnos, recupera 3d4+4 HP no início do turno do usuário.',qty:1,showInDeck:true},
    {id:'pocao-aqueronte',group:'Alquimia',kind:'inventory',category:'consumivel',name:'Poção do Aqueronte',effect:'Granada: 3d6+3 de dano de veneno em área curta',notes:'Granada venenosa. Causa 3d6+3 de dano de veneno a qualquer criatura em uma área curta. Um teste de Tolerância reduz o dano à metade.',qty:1,showInDeck:true},
    {id:'res-fisica-exaustao',group:'Alquimia',kind:'inventory',category:'consumivel',name:'Poção de Resistência Física e à Exaustão',effect:'12h: RD 1 física e exaustão reduzida',notes:'Por 12 horas, concede RD 1 contra dano físico. Nesse período, o ônus de efeitos de Exaustão é reduzido pela metade.',qty:1,showInDeck:true},

    {id:'weapon-melee-ferro-aco',group:'Forja · Armas',kind:'weapon',name:'Arma corpo a corpo',type:'corpo-a-corpo',attr:'for',material:'ferro-aco',equipped:true},
    {id:'weapon-melee-mithril',group:'Forja · Armas',kind:'weapon',name:'Arma corpo a corpo',type:'corpo-a-corpo',attr:'for',material:'mithril',equipped:true},
    {id:'weapon-melee-bronze-celestial',group:'Forja · Armas',kind:'weapon',name:'Arma corpo a corpo',type:'corpo-a-corpo',attr:'for',material:'bronze-celestial',equipped:true},
    {id:'weapon-melee-uro',group:'Forja · Armas',kind:'weapon',name:'Arma corpo a corpo',type:'corpo-a-corpo',attr:'for',material:'uro',equipped:true},
    {id:'weapon-melee-ouro-imperial',group:'Forja · Armas',kind:'weapon',name:'Arma corpo a corpo',type:'corpo-a-corpo',attr:'for',material:'ouro-imperial',equipped:true},
    {id:'weapon-melee-ferro-estigio',group:'Forja · Armas',kind:'weapon',name:'Arma corpo a corpo',type:'corpo-a-corpo',attr:'for',material:'ferro-estigio',equipped:true},

    {id:'ammo-ferro-aco',group:'Forja · Munições',kind:'inventory',category:'municao',name:'Munição de Ferro / Aço',material:'Ferro / Aço',effect:'Bônus de material: +0 em ataques à distância',notes:'Template padrão de munição de Ferro / Aço. Ao usar esta munição, aplique o bônus de material correspondente ao ataque à distância.',qty:1,showInDeck:false},
    {id:'ammo-mithril',group:'Forja · Munições',kind:'inventory',category:'municao',name:'Munição de Mithril',material:'Mithril',effect:'Bônus de material: +1 em ataques à distância',notes:'Template padrão de munição de Mithril. Ao usar esta munição, aplique o bônus de material correspondente ao ataque à distância.',qty:1,showInDeck:false},
    {id:'ammo-bronze-celestial',group:'Forja · Munições',kind:'inventory',category:'municao',name:'Munição de Bronze Celestial',material:'Bronze Celestial',effect:'Bônus de material: +1 em ataques à distância',notes:'Template padrão de munição de Bronze Celestial. Ao usar esta munição, aplique o bônus de material correspondente ao ataque à distância.',qty:1,showInDeck:false},
    {id:'ammo-uro',group:'Forja · Munições',kind:'inventory',category:'municao',name:'Munição de Uro',material:'Uro',effect:'Bônus de material: +2 em ataques à distância',notes:'Template padrão de munição de Uro. Ao usar esta munição, aplique o bônus de material correspondente ao ataque à distância.',qty:1,showInDeck:false},
    {id:'ammo-ouro-imperial',group:'Forja · Munições',kind:'inventory',category:'municao',name:'Munição de Ouro Imperial',material:'Ouro Imperial',effect:'Bônus de material: +3 em ataques à distância',notes:'Template padrão de munição de Ouro Imperial. Ao usar esta munição, aplique o bônus de material correspondente ao ataque à distância.',qty:1,showInDeck:false},
    {id:'ammo-ferro-estigio',group:'Forja · Munições',kind:'inventory',category:'municao',name:'Munição de Ferro Estígio',material:'Ferro Estígio',effect:'Bônus de material: +3 em ataques à distância',notes:'Template padrão de munição de Ferro Estígio. Ao usar esta munição, aplique o bônus de material correspondente ao ataque à distância.',qty:1,showInDeck:false},

    {id:'armor-ferro-aco',group:'Forja · Armaduras',kind:'armor',name:'Armadura de Ferro / Aço',type:'leve',material:'ferro-aco',equipped:true},
    {id:'armor-mithril',group:'Forja · Armaduras',kind:'armor',name:'Armadura de Mithril',type:'defensiva',material:'mithril',equipped:true},
    {id:'armor-bronze-celestial',group:'Forja · Armaduras',kind:'armor',name:'Armadura de Bronze Celestial',type:'defensiva',material:'bronze-celestial',equipped:true},
    {id:'armor-uro',group:'Forja · Armaduras',kind:'armor',name:'Armadura de Uro',type:'responsiva',material:'uro',equipped:true},

    {id:'shield-ferro-aco',group:'Forja · Escudos',kind:'shield',name:'Escudo de Ferro / Aço',material:'ferro-aco',equipped:true},
    {id:'shield-mithril',group:'Forja · Escudos',kind:'shield',name:'Escudo de Mithril',material:'mithril',equipped:true},
    {id:'shield-bronze-celestial',group:'Forja · Escudos',kind:'shield',name:'Escudo de Bronze Celestial',material:'bronze-celestial',equipped:true},
    {id:'shield-uro',group:'Forja · Escudos',kind:'shield',name:'Escudo de Uro',material:'uro',equipped:true}
  ];

  function normalizeInventoryCategory(id){
    const map={
      'arma':'arma-corpo','arma-magica':'item-magico','armadura':'outro','escudo':'outro',
      'heranca':'outro','reliquia':'item-magico','consumivel':'consumivel','municao':'municao','material':'outro',
      'crafting':'outro','ferramenta':'outro','missao':'outro','magico':'item-magico','geral':'outro','outro':'outro',
      'arma-corpo':'arma-corpo','arma-distancia':'arma-distancia','item-magico':'item-magico'
    };
    return map[id]||'outro';
  }

  const gods = window.DUODECIMA_GODS || [];
  const skills = window.DUODECIMA_SKILLS || [];
  const abilitiesDb = window.DUODECIMA_ABILITIES || {};
  const system = window.DUODECIMA_SYSTEM || {conditions:[],materials:[],armorTypes:[],weaponTypes:[]};
  const CORE_ATTR_START=Math.max(0,Number(system.attributes?.startingPoints ?? 8));
  const CORE_ATTR_MAX=Math.max(1,Number(system.attributes?.normalMax ?? 5));
  const creationPointLimit=()=>state?.roma?.successorOfRebento&&!isMortal()?Number(system.rebentos?.successor?.startingAttributePoints||9):CORE_ATTR_START;
  const CORE_LEVEL_MIN=Math.max(1,Number(system.levels?.min ?? 1));
  const CORE_LEVEL_MAX=Math.max(CORE_LEVEL_MIN,Number(system.levels?.max ?? 100));
  const talentsDb = window.DUODECIMA_TALENTS || [];
  const magicRules = window.DUODECIMA_MAGIC || {circles:[],castingAttributes:['int','fe','car'],maxSacrifices:3,sacrificeEnergyEach:25,awakening:{energyBonus:20,energyPerFiveLevels:5,hp:{base:20,perDecade:3}},highCircleUses:{6:2,7:2,8:1,9:1},sacrificeCanGoBelowZero:true};
  const lineageRules = window.DUODECIMA_LINEAGE || system.lineage || {
    normal:{label:'Prole direta',formula:'DEUS',description:'É filho direto de uma única divindade e usa somente o kit dessa origem.'},
    compound:{label:'Legado Composto',formula:'DEUS + LEGADO',description:'É filho direto de um deus, mas também carrega uma herança divina secundária.'},
    direct:{label:'Legado Direto',formula:'LEGADO + LEGADO',description:'É filho de semideuses e carrega duas heranças divinas próximas.'}
  };
  const romaRules = window.DUODECIMA_ROMA || {fameBands:[],affinityMarks:[-50,-25,0,30,60,100],legionRanks:[],religioRanks:[]};
  const familiarRules = window.DUODECIMA_FAMILIARS || {types:{auxiliar:{name:'Auxiliar',hpBase:15,hpPerTen:5,attributePoints:5,skillCount:1},montaria:{name:'Montaria',hpBase:40,hpPerTen:5,attributePoints:5,skillCount:2},lendario:{name:'Lendário',legendary:true,actions:2}}};
  const creationView = document.querySelector('#creationView');
  const sheetView = document.querySelector('#sheetView');
  const toast = document.querySelector('#toast');
  const safeStorage = (() => {
    try {
      const probe='__duodecima_probe__';
      window.localStorage.setItem(probe,'1');
      window.localStorage.removeItem(probe);
      window.DUODECIMA_STORAGE_PERSISTENT=true;
      return window.localStorage;
    } catch (err) {
      window.DUODECIMA_STORAGE_PERSISTENT=false;
      const memory = {};
      return {
        getItem: key => Object.prototype.hasOwnProperty.call(memory,key) ? memory[key] : null,
        setItem: (key,val) => { memory[key] = String(val); },
        removeItem: key => { delete memory[key]; }
      };
    }
  })();

  const EXCLUSIVE_THEME_DB = 'duodecima_exclusive_themes_v1';
  const EXCLUSIVE_THEME_STORE = 'themes';
  const EXCLUSIVE_THEME_FALLBACK_INDEX = 'duodecima_exclusive_theme_index_v1';
  const exclusiveThemes = new Map();
  let exclusiveThemeStyle = null;

  function normalizeExclusiveThemeId(value=''){
    return String(value||'').trim().toLowerCase().replace(/[^a-z0-9_-]+/g,'-').replace(/^-+|-+$/g,'').slice(0,64);
  }
  function exclusiveThemeFallbackKey(id){return `duodecima_exclusive_theme_v1_${normalizeExclusiveThemeId(id)}`}
  function openExclusiveThemeDb(){
    return new Promise((resolve,reject)=>{
      if(!window.indexedDB){reject(new Error('indexeddb-unavailable'));return}
      const req=indexedDB.open(EXCLUSIVE_THEME_DB,1);
      req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(EXCLUSIVE_THEME_STORE))db.createObjectStore(EXCLUSIVE_THEME_STORE,{keyPath:'id'})};
      req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||new Error('indexeddb-error'));
    });
  }
  async function idbThemeAction(mode,payload){
    const db=await openExclusiveThemeDb();
    try{return await new Promise((resolve,reject)=>{const tx=db.transaction(EXCLUSIVE_THEME_STORE,mode==='list'?'readonly':'readwrite'),store=tx.objectStore(EXCLUSIVE_THEME_STORE);let req;if(mode==='list')req=store.getAll();else if(mode==='put')req=store.put(payload);else if(mode==='delete')req=store.delete(payload);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||new Error('theme-store-error'))})}finally{db.close()}
  }
  function fallbackThemeIndex(){try{const data=JSON.parse(safeStorage.getItem(EXCLUSIVE_THEME_FALLBACK_INDEX)||'[]');return Array.isArray(data)?data:[]}catch(_){return []}}
  function writeFallbackThemeIndex(ids){safeStorage.setItem(EXCLUSIVE_THEME_FALLBACK_INDEX,JSON.stringify([...new Set(ids)].filter(Boolean)))}
  async function listStoredExclusiveThemes(){
    try{return await idbThemeAction('list')}catch(_){return fallbackThemeIndex().map(id=>{try{return JSON.parse(safeStorage.getItem(exclusiveThemeFallbackKey(id))||'null')}catch(_e){return null}}).filter(Boolean)}
  }
  async function storeExclusiveTheme(theme){
    try{await idbThemeAction('put',theme);return 'indexeddb'}catch(err){safeStorage.setItem(exclusiveThemeFallbackKey(theme.id),JSON.stringify(theme));writeFallbackThemeIndex([...fallbackThemeIndex(),theme.id]);return 'localStorage'}
  }
  async function removeStoredExclusiveTheme(id){
    try{await idbThemeAction('delete',id)}catch(_){safeStorage.removeItem(exclusiveThemeFallbackKey(id));writeFallbackThemeIndex(fallbackThemeIndex().filter(x=>x!==id))}
  }
  function exclusiveThemeAssetOk(value){return typeof value==='string'&&/^data:(?:image\/(?:png|jpeg|jpg|webp|gif|svg\+xml)|font\/(?:woff2?|ttf|otf)|application\/(?:font-woff|font-woff2|x-font-ttf|x-font-opentype));base64,[A-Za-z0-9+/=\s]+$/i.test(value)}
  function validateExclusiveThemeBundle(raw){
    if(!raw||typeof raw!=='object')throw new Error('Arquivo de tema inválido.');
    if(raw.format!=='duodecima-theme'||Number(raw.formatVersion)!==1)throw new Error('Formato de tema não reconhecido.');
    const id=normalizeExclusiveThemeId(raw.id),name=String(raw.name||'').trim().slice(0,80),css=String(raw.css||'');
    if(!id||!name)throw new Error('O tema precisa de id e nome.');
    if(!css||css.length>1500000)throw new Error('CSS do tema ausente ou grande demais.');
    if(!css.includes('{{scope}}'))throw new Error('O CSS precisa usar {{scope}} para ficar isolado da ficha padrão.');
    if(/@import\b|javascript\s*:|expression\s*\(|behavior\s*:|url\s*\(\s*["']?\s*(?:https?:|\/\/)/i.test(css))throw new Error('O tema contém CSS externo não permitido.');
    const assets={};for(const [key,val] of Object.entries(raw.assets||{})){const safeKey=String(key).trim().replace(/[^a-zA-Z0-9_.-]+/g,'-').slice(0,80);if(!safeKey||!exclusiveThemeAssetOk(val))throw new Error(`Asset inválido: ${key}`);assets[safeKey]=String(val)}
    for(const token of css.matchAll(/\{\{asset:([^}]+)\}\}/g)){if(!Object.prototype.hasOwnProperty.call(assets,token[1]))throw new Error(`Asset ausente: ${token[1]}`)}
    return {format:'duodecima-theme',formatVersion:1,id,name,version:String(raw.version||'1.0.0').slice(0,30),author:String(raw.author||'').slice(0,80),description:String(raw.description||'').slice(0,240),icon:String(raw.icon||'✦').slice(0,4),preferredMode:raw.preferredMode==='light'?'light':'dark',css,assets,installedAt:new Date().toISOString()};
  }
  function resolvedExclusiveThemeCss(theme){
    const scope=`body[data-exclusive-theme="${theme.id}"]`;let css=String(theme.css||'').replaceAll('{{scope}}',scope);return css.replace(/\{\{asset:([^}]+)\}\}/g,(_,key)=>theme.assets?.[key]||'');
  }
  function applyExclusiveThemeNow(id){
    const themeId=normalizeExclusiveThemeId(id),theme=exclusiveThemes.get(themeId)||null;if(exclusiveThemeStyle){exclusiveThemeStyle.remove();exclusiveThemeStyle=null}document.body.dataset.exclusiveTheme=theme?theme.id:'none';if(!theme)return false;const style=document.createElement('style');style.id='duodecima-exclusive-theme-style';style.dataset.themeId=theme.id;style.textContent=resolvedExclusiveThemeCss(theme);document.head.appendChild(style);exclusiveThemeStyle=style;return true;
  }
  async function initExclusiveThemes(){const themes=await listStoredExclusiveThemes();exclusiveThemes.clear();for(const raw of themes){try{const theme=validateExclusiveThemeBundle(raw);exclusiveThemes.set(theme.id,theme)}catch(_){}}}
  function renderExclusiveThemeList(){
    const host=document.getElementById('exclusiveThemeList');if(!host)return;const activeId=normalizeExclusiveThemeId(state?.appearance?.exclusiveThemeId||''),themes=[...exclusiveThemes.values()].sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));const missing=activeId&&!exclusiveThemes.has(activeId)?`<div class="exclusive-theme-missing">O JSON desta personagem pede o tema exclusivo <b>${esc(activeId)}</b>, mas ele não está instalado neste dispositivo. Upe o arquivo do tema para restaurar o visual.</div>`:'';host.innerHTML=missing+(themes.length?themes.map(t=>`<article class="exclusive-theme-card ${activeId===t.id?'active':''}"><div class="exclusive-theme-icon">${esc(t.icon||'✦')}</div><div class="exclusive-theme-copy"><b>${esc(t.name)}</b><small>${esc(t.description||'Tema exclusivo da Duodécima')}</small><em>v${esc(t.version||'1.0.0')}${t.author?` · ${esc(t.author)}`:''}</em></div><div class="exclusive-theme-actions"><button type="button" class="${activeId===t.id?'ghost':'primary'}" data-exclusive-activate="${esc(t.id)}">${activeId===t.id?'Ativo':'Ativar'}</button><button type="button" class="ghost" data-exclusive-remove="${esc(t.id)}">Remover</button></div></article>`).join(''):`<div class="exclusive-theme-empty">Nenhum tema exclusivo instalado ainda.</div>`);
    host.querySelectorAll('[data-exclusive-activate]').forEach(btn=>btn.onclick=()=>{const id=normalizeExclusiveThemeId(btn.dataset.exclusiveActivate);if(!exclusiveThemes.has(id))return;state.appearance.exclusiveThemeId=id;state.appearance.special='none';save();syncShellChrome();notify(`Tema exclusivo ${exclusiveThemes.get(id).name} ativado.`)});
    host.querySelectorAll('[data-exclusive-remove]').forEach(btn=>btn.onclick=async()=>{const id=normalizeExclusiveThemeId(btn.dataset.exclusiveRemove),theme=exclusiveThemes.get(id);if(!theme)return;if(!confirm(`Remover o tema exclusivo “${theme.name}” deste dispositivo?`))return;await removeStoredExclusiveTheme(id);exclusiveThemes.delete(id);if(normalizeExclusiveThemeId(state.appearance?.exclusiveThemeId)===id){state.appearance.exclusiveThemeId='';save();syncShellChrome()}renderExclusiveThemeList();notify('Tema exclusivo removido deste dispositivo.')});
  }
  async function importExclusiveThemeFile(file){
    if(!file)return null;let raw;try{raw=JSON.parse(await file.text())}catch(_){throw new Error('Não foi possível ler este arquivo de tema.')}const theme=validateExclusiveThemeBundle(raw);await storeExclusiveTheme(theme);exclusiveThemes.set(theme.id,theme);state.appearance.exclusiveThemeId=theme.id;state.appearance.special='none';save();syncShellChrome();return theme;
  }

  const emptyAttrs = () => ({for:0,des:0,con:0,int:0,fe:0,car:0});
  const defaultDeath = () => ({successes:0,failures:0,stable:false,dead:false,atZero:false,lastRoll:null,returnCount:0});
  const defaultArmor = () => ({equipped:false,name:'Armadura',type:'nenhuma',material:'ferro-aco',resistanceCurrent:3,madeByVulcano:false,imageUrl:'',isHeritage:false,notes:''});
  const defaultShield = () => ({equipped:false,name:'Escudo',material:'ferro-aco',stakes:0,resistanceCurrent:3,madeByVulcano:false,masterTalent:false,imageUrl:'',isHeritage:false,notes:''});
  const defaultTempMods = () => ({rolls:0,defense:0,damageReduction:0});
  const defaultLineage = () => ({type:'normal',namingVersion:2,secondaryGodId:'',structureGodId:'',compoundPassiveReplacements:[],compoundActiveReplacements:[],compoundActiveSlots:[],directPrimaryPassives:[],directSecondaryPassives:[]});
  const defaultMagic = () => ({enabled:false,castingAttr:'fe',circle:1,sacrifices:{for:0,des:0,con:0},spells:[],concentrationSpellId:'',concentrationDamage:0,highCircleUsed:{6:0,7:0,8:0,9:0},notes:''});
  const defaultInventory = () => ({aureus:0,denarius:0,items:[],notes:''});
  const defaultFamiliarAbility = (type='passiva') => ({id:uid('famab'),name:'Nova habilidade',type,description:''});
  const defaultFamiliarBarding = () => ({enabled:false,name:'',type:'',defense:0,material:'',effects:'',equipment:'',imageUrl:''});
  const defaultFamiliar = (type='auxiliar') => ({id:uid('fam'),name:'Novo familiar',species:'',type,active:false,currentHp:null,attributes:emptyAttrs(),skills:[],images:[],origin:'',sourceAbility:'',collapsed:true,abilities:[],barding:defaultFamiliarBarding(),knownVip:false,staffApproved:false,legendaryHpMax:0,legendaryUsed:false,legendaryOccasion:'',companionHpMax:null,companionAttributePoints:5,companionSkillCount:2,companionActions:1,companionAttackBonus:0,companionDamageDie:'1d6',companionNotes:'',notes:''});
  const defaultFamiliars = () => ({entries:[],mountFameClaimed:false,activeSection:'all',notes:''});
  const defaultRoma = () => ({fame:0,fameEntries:[],rebentoApproved:false,affinities:[],affinityEntries:[],legionRank:'',religioRank:'',customRank:'',job:'',jobSalary:0,jobPeriod:'',cohort:'',citizenship:'',legionYears:0,serviceMarks:0,retired:false,titles:[],permissions:[],deeds:[],notes:''});
  const defaultState = () => ({
    schemaVersion:SCHEMA_VERSION,isCreated:false,name:'',player:'',level:1,originType:'divine',devotionGodId:'',originSkillChoice:'',godId:'iuppiter',
    baseAttributes:emptyAttrs(),levelAttributes:emptyAttrs(),attributeExtras:emptyAttrs(),divineSkillChoice:'',initialSkills:[],levelSkillChoices:{20:'',40:''},skillMeta:{},lineage:defaultLineage(),talents:[],talentDraftId:'',magic:defaultMagic(),inventory:defaultInventory(),familiars:defaultFamiliars(),roma:defaultRoma(),
    currentHp:null,currentEnergy:null,currentSanity:100,resourceCurrent:0,resourceValues:{},targetResources:{},
    abilityStakes:{},abilityChoices:{},choiceDetails:{},abilityUses:{},abilityVisuals:{},abilityDeck:[],conditions:[],exhaustion:0,death:defaultDeath(),tempMods:defaultTempMods(),fortunaBlessing:false,fortunaBlessingMonth:'',
    skillTrainings:[],weapons:[],armor:defaultArmor(),shield:defaultShield(),lastRoll:null,
    activeTab:'status',appearance:{mode:'dark',palette:'red',special:'none',exclusiveThemeId:''},history:{summary:'',goals:'',relationships:'',milestones:'',origin:'',age:'',affiliation:'',description:'',tagline:'',birth:'',residence:'',portraitUrl:'',bannerUrl:'',bannerSourceUrl:'',bannerPositionX:50,bannerPositionY:50,bannerScale:100},notes:'',
    createdAt:null,updatedAt:null
  });
  let state = defaultState();

  function deepCloneJson(value){return JSON.parse(JSON.stringify(value))}
  function sheetBackupSignature(data){
    const clone=deepCloneJson(data||{});delete clone.updatedAt;
    const text=JSON.stringify(clone);let hash=2166136261;
    for(let i=0;i<text.length;i++){hash^=text.charCodeAt(i);hash=Math.imul(hash,16777619)}
    return `${(hash>>>0).toString(36)}:${text.length}`;
  }
  function hasMeaningfulSheetData(data){
    if(!data)return false;
    if(data.isCreated||data.createdAt||String(data.name||'').trim()||String(data.player||'').trim())return true;
    if(Object.values(data.baseAttributes||{}).some(v=>Number(v)!==0))return true;
    if((data.initialSkills||[]).length||(data.talents||[]).length||(data.conditions||[]).length||(data.weapons||[]).length)return true;
    if((data.inventory?.items||[]).length||(data.familiars?.entries||[]).length)return true;
    if(String(data.notes||'').trim())return true;
    return Object.values(data.history||{}).some(v=>typeof v==='string'&&v.trim());
  }
  function openSheetBackupDb(){
    return new Promise((resolve,reject)=>{
      if(!window.indexedDB){reject(new Error('indexeddb-unavailable'));return}
      const req=indexedDB.open(SHEET_BACKUP_DB,1);
      req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains(SHEET_BACKUP_STORE))db.createObjectStore(SHEET_BACKUP_STORE,{keyPath:'id'})};
      req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error||new Error('indexeddb-error'));
    });
  }
  async function sheetBackupDbAction(mode,payload){
    const db=await openSheetBackupDb();
    try{
      return await new Promise((resolve,reject)=>{
        const tx=db.transaction(SHEET_BACKUP_STORE,mode==='list'?'readonly':'readwrite');
        const store=tx.objectStore(SHEET_BACKUP_STORE);
        if(mode==='list'){
          const req=store.getAll();req.onsuccess=()=>resolve(req.result||[]);req.onerror=()=>reject(req.error||new Error('backup-list-error'));return;
        }
        if(mode==='put')store.put(payload);else if(mode==='delete')store.delete(payload);else{reject(new Error('backup-mode'));return}
        tx.oncomplete=()=>resolve(true);tx.onerror=()=>reject(tx.error||new Error('backup-tx-error'));tx.onabort=()=>reject(tx.error||new Error('backup-tx-abort'));
      });
    }finally{db.close()}
  }
  // Backups v5.28: novos registros identificam a ficha; arquivos antigos nunca são apagados.
  const SHEET_BACKUP_PERSONAL_FALLBACK_KEY=SHEET_BACKUP_FALLBACK_KEY+':'+encodeURIComponent(STORAGE_KEY);
  function legacyRecoveryCandidates(){
    const out=[];
    for(const key of LEGACY_KEYS){
      try{
        const raw=safeStorage.getItem(key);if(!raw)continue;
        const data=JSON.parse(raw);if(!hasMeaningfulSheetData(data))continue;
        out.push({id:'legacy:'+key,savedAt:data.updatedAt||data.createdAt||'',reason:'Cópia local de versão anterior',name:data.name||'Ficha antiga',signature:sheetBackupSignature(data),state:data,legacy:true,archivedLegacy:true});
      }catch(_){}
    }
    try{
      const oldRecovery=safeStorage.getItem('duodecima_import_recovery_v1');
      if(oldRecovery){const record=JSON.parse(oldRecovery);if(hasMeaningfulSheetData(record?.state))out.push({id:'legacy:import-recovery',savedAt:record.savedAt||'',reason:'Cópia de segurança de importação antiga',name:record.state.name||'Ficha antiga',signature:sheetBackupSignature(record.state),state:record.state,legacy:true,archivedLegacy:true})}
    }catch(_){}
    return out;
  }
  async function listSheetBackups(){
    let records=[];
    try{records=await sheetBackupDbAction('list')}catch(_){}
    const own=records.filter(x=>x?.ownerKey===STORAGE_KEY&&x?.state).map(x=>({...x,archivedLegacy:false}));
    const archived=records.filter(x=>!x?.ownerKey&&x?.state).map(x=>({...x,archivedLegacy:true}));
    try{
      const raw=safeStorage.getItem(SHEET_BACKUP_PERSONAL_FALLBACK_KEY);
      if(raw){const item=JSON.parse(raw);if(item?.state)own.push({...item,fallback:true,archivedLegacy:false})}
    }catch(_){}
    try{
      const raw=safeStorage.getItem(SHEET_BACKUP_FALLBACK_KEY);
      if(raw){const item=JSON.parse(raw);if(item?.state)archived.push({...item,fallback:true,archivedLegacy:true})}
    }catch(_){}
    archived.push(...legacyRecoveryCandidates());
    const byDate=(a,b)=>new Date(b.savedAt||0)-new Date(a.savedAt||0);
    own.sort(byDate);archived.sort(byDate);
    const seen=new Set();
    return [...own,...archived].filter(item=>{
      const key=item.id||item.signature;if(!key||seen.has(key))return false;seen.add(key);return true;
    });
  }
  function backupIsProtected(record){
    if(typeof record?.protected==='boolean')return record.protected;
    // Preserva backups manuais e pré-operação criados antes desta versão.
    return !['Backup automático','Backup de segurança ao abrir'].includes(String(record?.reason||''));
  }
  async function storeSheetBackup(data,reason='Backup automático',force=false){
    if(!hasMeaningfulSheetData(data))return false;
    const snapshot=deepCloneJson(data),signature=sheetBackupSignature(snapshot);
    const record={id:'backup-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),ownerKey:STORAGE_KEY,savedAt:new Date().toISOString(),reason,name:snapshot.name||'Ficha sem nome',signature,protected:Boolean(force),state:snapshot};
    try{
      const all=await sheetBackupDbAction('list');
      const current=all.filter(x=>x?.ownerKey===STORAGE_KEY).sort((a,b)=>new Date(b.savedAt||0)-new Date(a.savedAt||0));
      const recentAuto=current.find(x=>!backupIsProtected(x));
      if(!force&&recentAuto?.signature===signature)return true;
      await sheetBackupDbAction('put',record);
      const owned=[record,...current.filter(x=>x.id!==record.id)].sort((a,b)=>new Date(b.savedAt||0)-new Date(a.savedAt||0));
      // No máximo 8 automáticos por personagem. Os protegidos jamais entram na limpeza.
      const automatics=owned.filter(x=>!backupIsProtected(x));
      for(const extra of automatics.slice(SHEET_BACKUP_LIMIT))await sheetBackupDbAction('delete',extra.id);
      return true;
    }catch(err){
      try{safeStorage.setItem(SHEET_BACKUP_PERSONAL_FALLBACK_KEY,JSON.stringify(record));return true}
      catch(_){console.warn('[Ficha] Não foi possível criar backup local.',err);return false}
    }
  }
  async function backupStats(){
    const all=await listSheetBackups(),own=all.filter(x=>!x.archivedLegacy);
    return {total:own.length,automatic:own.filter(x=>!backupIsProtected(x)).length,protected:own.filter(backupIsProtected).length,legacy:all.length-own.length};
  }
  async function deleteSheetBackup(id){
    const all=await listSheetBackups(),entry=all.find(x=>x.id===id&&!x.archivedLegacy);
    if(!entry){notify('Backup não encontrado.');return false}
    if(backupIsProtected(entry)){notify('Desproteja este backup antes de apagá-lo.');return false}
    if(!confirm('Apagar permanentemente o backup de '+backupDateLabel(entry.savedAt)+'? Esta ação não pode ser desfeita. Confira se você possui um JSON exportado.'))return false;
    try{
      if(entry.fallback){
        const raw=safeStorage.getItem(SHEET_BACKUP_PERSONAL_FALLBACK_KEY),current=raw&&JSON.parse(raw);
        if(current?.id!==id)throw new Error('Backup diferente');
        safeStorage.removeItem(SHEET_BACKUP_PERSONAL_FALLBACK_KEY);
      }else await sheetBackupDbAction('delete',id);
      await renderBackupDialog();await updateBackupButtonCount();
      notify('Backup apagado.');return true;
    }catch(e){console.warn('[Ficha] Falha ao apagar backup',e);notify('Não foi possível apagar este backup.');return false}
  }
  async function setBackupProtected(id,protectedValue){
    const list=await listSheetBackups(),entry=list.find(x=>x.id===id&&!x.archivedLegacy);
    if(!entry){notify('Não foi possível encontrar este backup.');return}
    const value=Boolean(protectedValue);
    if(entry.fallback){
      try{
        const raw=safeStorage.getItem(SHEET_BACKUP_PERSONAL_FALLBACK_KEY),item=raw&&JSON.parse(raw);
        if(item?.id!==id)throw new Error('O backup mudou de lugar.');
        safeStorage.setItem(SHEET_BACKUP_PERSONAL_FALLBACK_KEY,JSON.stringify({...item,protected:value}));
      }catch(e){console.warn(e);notify('Não foi possível modificar a proteção deste backup.');return}
    }else{
      try{await sheetBackupDbAction('put',{...entry,protected:value,archivedLegacy:undefined})}
      catch(e){console.warn(e);notify('Não foi possível modificar a proteção deste backup.');return}
    }
    await renderBackupDialog();await updateBackupButtonCount();
    notify(value?'Backup protegido contra limpeza automática.':'Proteção retirada deste backup.');
  }
  function backupDateLabel(value){
    if(!value)return 'data antiga';
    const d=new Date(value);if(Number.isNaN(d.getTime()))return 'data antiga';
    return d.toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});
  }
  async function updateBackupButtonCount(){
    const btn=document.getElementById('backupsBtn');if(!btn)return;
    const list=await listSheetBackups(),owned=list.filter(x=>!x.archivedLegacy);
    btn.textContent=owned.length?'Backups · '+owned.length:'Backups';
  }
  async function renderBackupDialog(){
    const root=document.getElementById('backupList');if(!root)return;
    const list=await listSheetBackups(),own=list.filter(x=>!x.archivedLegacy),old=list.filter(x=>x.archivedLegacy);
    const isProtected=item=>backupIsProtected(item);
    const row=(item,legacy=false)=>{
      const protectedBackup=!legacy&&isProtected(item);
      const protectButton=legacy?'':'<button type="button" class="ghost small-btn backup-protect-toggle" data-protect-backup="'+esc(item.id)+'" aria-pressed="'+String(protectedBackup)+'">'+(protectedBackup?'Desproteger':'Proteger')+'</button>';
      const deleteButton=legacy||protectedBackup?'':'<button type="button" class="ghost small-btn backup-delete" data-delete-backup="'+esc(item.id)+'">Apagar</button>';
      const info=legacy?'':'<span class="backup-protection-label">'+(protectedBackup?'◆ Protegido':'Automático')+'</span>';
      return '<article class="backup-entry"><div class="backup-entry-copy"><div class="row between"><strong>'+esc(item.name||'Ficha sem nome')+'</strong><span class="pill">'+esc(backupDateLabel(item.savedAt))+'</span></div><p class="muted compact">'+esc(item.reason||'Backup local')+' '+info+'</p></div><div class="backup-entry-actions">'+protectButton+deleteButton+'<button type="button" class="ghost small-btn" data-restore-backup="'+esc(item.id)+'">Restaurar</button></div></article>';
    };
    const current=own.length?own.map(item=>row(item)).join(''):'<div class="backup-empty"><b>Esta personagem ainda não possui backups.</b><p class="muted compact">Use “Criar backup agora” para guardar uma cópia no navegador.</p></div>';
    const archive=old.length?'<details class="backup-legacy-archive"><summary>Backups antigos sem personagem identificado · '+old.length+'</summary><p class="muted compact">Estes backups foram criados antes da separação das fichas. Eles foram preservados, mas podem pertencer a qualquer personagem. Confira o nome antes de restaurar.</p><div class="backup-list">'+old.map(item=>row(item,true)).join('')+'</div></details>':'';
    const protectedCount=own.filter(isProtected).length;
    const info='<p class="muted compact backup-retention-notice">'+(protectedCount>=12
      ?'Atenção: existem '+protectedCount+' backups protegidos. Eles não são excluídos automaticamente e podem ocupar bastante espaço. Exporte um JSON e revise os antigos.'
      :'Backups automáticos: até 8. Backups protegidos: '+protectedCount+' (sem exclusão automática). Para apagar um backup, primeiro desproteja-o.')+'</p>';
    root.innerHTML='<div class="backup-current"><p class="eyebrow">PERSONAGEM ATUAL</p>'+info+current+'</div>'+archive;
  }
  async function restoreSheetBackup(id){
    const list=await listSheetBackups(),item=list.find(x=>x.id===id);if(!item){notify('Esse backup não está mais disponível.');return}
    const archived=item.archivedLegacy;
    const warning=archived?'Este é um backup antigo sem personagem identificado. CONFIRA o nome antes de restaurar. ':'';
    if(!confirm(warning+'Restaurar “'+(item.name||'Ficha sem nome')+'” de '+backupDateLabel(item.savedAt)+' na personagem atual? Os dados atuais serão preservados primeiro em Backups.'))return;
    if(hasMeaningfulSheetData(state)){
      const backed=await storeSheetBackup(state,'Antes de restaurar outro backup',true);
      if(!backed){notify('A restauração foi cancelada: não foi possível salvar uma cópia da ficha atual. Exporte o JSON antes de continuar.');return}
    }
    const previous=state;
    state=migrate(deepCloneJson(item.state));syncCurrentCaps();
    if(!save()){state=previous;syncCurrentCaps();notify('Falha ao salvar a restauração. Seus dados anteriores foram mantidos.');return}
    render();
    document.getElementById('backupDialog')?.close();await updateBackupButtonCount();notify('Backup restaurado na personagem atual.');
  }

  const MORTAL_PROFILE={
    id:'mortal-nevoa',name:'Mortal da Névoa',group:'Mortal',
    source:'Origem mortal · atravessou a Névoa',
    hpBase:10,hpPerDecade:3,bonuses:{},skillBonuses:{},grantedSkills:[],skillChoice:[],casting:'fe',resources:[],notes:[]
  };
  function isMortal(){return state.originType==='mortal'}
  function hasSheetCasting(){return !isMortal()||!!state.magic?.enabled}
  function sheetCastingAttr(){return isMortal()?(state.magic?.castingAttr||'fe'):god().casting}
  function godById(id){return gods.find(g=>g.id===id)||null}
  function primaryGod(){return isMortal()?MORTAL_PROFILE:(godById(state.godId)||gods[0])}
  function god(){return primaryGod()}
  function baseAbilitySet(id=state.godId){return isMortal()&&id===state.godId?null:(abilitiesDb[id]||null)}
  function isTriumvir(id){return godById(id)?.group==='Triunviro'}
  function clamp(n,a,b){return Math.max(a,Math.min(b,n))}
  function sum(obj){return Object.values(obj||{}).reduce((a,b)=>a+(Number(b)||0),0)}
  function talentDef(id){return talentsDb.find(t=>t.id===id)||null}
  function talentCount(id){return (state.talents||[]).filter(t=>t.talentId===id).length}
  function hasTalent(id){return talentCount(id)>0}
  function talentAttributeBonus(k){let total=0;(state.talents||[]).forEach(t=>{if(t.talentId==='aumento-atributo'){if(t.params?.attribute===k)total+=1;if(t.params?.attribute1===k)total+=1;if(t.params?.attribute2===k)total+=1}if(t.talentId==='resiliente'&&t.params?.attribute===k)total+=1});return total}
  function talentGrantedSkills(){const out=[];(state.talents||[]).forEach(t=>{if(t.talentId==='perito')['skill1','skill2','skill3','skill4','skill5'].forEach(k=>{const v=t.params?.[k];if(v)out.push(v)});if(t.talentId==='expert'&&t.params?.skill)out.push(t.params.skill)});return [...new Set(out)]}
  function talentExpertSkills(){const out=[];(state.talents||[]).filter(t=>t.talentId==='expert').forEach(t=>['expertise1','expertise2'].forEach(k=>{const v=t.params?.[k];if(v)out.push(v)}));return [...new Set(out)]}
  function magicSacrifice(k){return state.magic?.enabled&&['for','des','con'].includes(k)?clamp(Number(state.magic?.sacrifices?.[k])||0,0,3):0}
  function ordinaryAttrRaw(k){return (state.baseAttributes[k]||0)+(state.levelAttributes[k]||0)+talentAttributeBonus(k)+(god()?.bonuses?.[k]||0)}
  function attributeExtraBonus(k){return Number(state.attributeExtras?.[k])||0}
  function ordinaryAttrCapped(k){return Math.min(CORE_ATTR_MAX,ordinaryAttrRaw(k))}
  function structuralAttr(k){return ordinaryAttrCapped(k)+attributeExtraBonus(k)-magicSacrifice(k)}
  function basePlusLevel(k){return (state.baseAttributes[k]||0)+(state.levelAttributes[k]||0)+talentAttributeBonus(k)}
  function talentSlotsEarned(){return (system.talentLevels||[1,30,60,90]).filter(n=>state.level>=n).length}
  function standardTalentsUsed(){return (state.talents||[]).filter(t=>!t.extra).length}
  function sanityAttrPenalty(k){
    const s=Number(state.currentSanity ?? 100);
    if(s<=40){if(k==='int'||k==='car')return -5;if(k==='fe')return -3;}
    if(s<=70&&(k==='int'||k==='car'))return -2;
    return 0;
  }
  function effectiveAttr(k){return structuralAttr(k)+sanityAttrPenalty(k)}
  function initialSkillLimit(){return 2+(state.baseAttributes.int||0)}
  function earnedLevelPoints(){return (system.attributeIncreaseLevels||[20,40,60,80,100]).filter(n=>state.level>=n).length}
  function spentLevelPoints(){return sum(state.levelAttributes)}
  function remainingLevelPoints(){return Math.max(0,earnedLevelPoints()-spentLevelPoints())}
  function bp(){const l=state.level,ranges=system.proficiencyRanges||[];if(ranges.length){const row=ranges.find(r=>l>=Number(r.min||0)&&(r.max==null||l<=Number(r.max)));if(row)return Number(row.bonus)||0}if(l<=20)return 1;if(l<=40)return 2;if(l<=60)return 3;if(l<=80)return 4;if(l<=99)return 5;return 6}
  function currentMonthKey(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`}
  function fortunaBlessingIsCurrent(){return state.fortunaBlessing===true&&state.fortunaBlessingMonth===currentMonthKey()}
  function rawHpMax(){
    const g=god(),con=structuralAttr('con'),dec=Math.floor(state.level/10);
    // Mágico (Core magia.json, 09/12/2026): HP inicial 20 e +3 a cada 10 níveis, no lugar da progressão da prole;
    // a CON continua somando ao inicial e a cada aumento.
    const hpMago=!isMortal()&&state.magic?.enabled?(magicRules.awakening?.hp||{base:20,perDecade:3}):null;
    const hpBase=hpMago?Number(hpMago.base??20):g.hpBase,perDec=hpMago?Number(hpMago.perDecade??3):g.hpPerDecade,fortunaBonus=fortunaBlessingIsCurrent()?10:0;
    return hpBase+con+dec*(perDec+con)+(talentCount('duravel')*con*(1+dec))+fortunaBonus;
  }
  function magicSacrificeTotal(){return ['for','des','con'].reduce((t,k)=>t+magicSacrifice(k),0)}
  function rawEnergyMax(){
    if(isMortal()){
      if(!state.magic?.enabled)return 0;
      const decadeEnergy=Math.floor(state.level/10)*15;
      const sacrificeEnergy=magicSacrificeTotal()*(Number(magicRules.sacrificeEnergyEach)||25);
      return decadeEnergy+sacrificeEnergy;
    }
    const e=system.energy||{},base=Number(e.base??100)+(state.roma?.successorOfRebento?Number(system.rebentos?.successor?.energyBaseBonus??25):0),every=Math.max(1,Number(e.everyLevels??5)),inc=Number(e.increment??25);
    return base+Math.floor(state.level/every)*inc+(state.magic?.enabled?magicSacrificeTotal()*(Number(magicRules.sacrificeEnergyEach)||25)+magicEnergyBonus():0);
  }
  // Despertar mágico (09/12/2026): +20 de Energia máxima e +5 a cada 5 níveis; afinidade arcana (Jano, Libitina,
  // Trívia e Somnium) soma +20 e +7 a cada 5 níveis. Conta pelo nível atual, então despertar tarde já vem completo.
  function magicEnergyBonus(){
    const aw=magicRules.awakening||{},af=magicRules.arcaneAffinity||{},passos=Math.floor(state.level/5);
    const afinidade=(af.deities||magicRules.divineAbilityProgression?.magicalAffinityDeities||[]).map(x=>String(x).toLowerCase());
    let bonus=Number(aw.energyBonus??20)+passos*Number(aw.energyPerFiveLevels??5);
    if(afinidade.includes(String(state.godId||'').toLowerCase()))bonus+=Number(af.energyBonus??20)+passos*Number(af.energyPerFiveLevels??7);
    return bonus;
  }
  function hpMax(){return state.exhaustion>=5?Math.max(1,Math.floor(rawHpMax()/2)):rawHpMax()}
  function energyMax(){const raw=rawEnergyMax();return state.exhaustion>=5&&raw>0?Math.max(1,Math.floor(raw/2)):raw}

function divineResources(){
  if(isMortal())return [];
  const structural=god()?.id||state.godId,originIds=[state.godId];
  if(state.lineage?.type!=='normal'&&state.lineage?.secondaryGodId&&!originIds.includes(state.lineage.secondaryGodId))originIds.push(state.lineage.secondaryGodId);
  const set=effectiveAbilitySet(),effective=[...(set?.passives||[]),...(set?.actives||[])];
  const out=[];
  for(const gid of originIds){
    const g=godById(gid);if(!g)continue;
    let rs=Array.isArray(g.resources)&&g.resources.length?g.resources:(g.resource?[{id:g.resource.id||String(g.resource.name||'recurso').toLowerCase().replace(/[^a-z0-9]+/g,'-'),name:g.resource.name||'Recurso Divino',scope:g.resource.scope||'personal',max:g.resource.max||{type:'described',formula:g.resource.maxFormula||'0'},maxFormula:g.resource.maxFormula||'0'}]:[]);
    for(const original of rs){
      const r={...original,_sourceGodId:gid};
      const linked=!r.sourceAbilityId||effective.some(a=>a.sourceGodId===gid&&a.id===r.sourceAbilityId);
      const ownerPresent=effective.some(a=>a.sourceGodId===gid)||gid===structural;
      if(linked&&ownerPresent&&!out.some(x=>resourceKey(x)===resourceKey(r)))out.push(r);
    }
  }
  return out;
}

function resourceAbilityStake(resource){
  if(!resource?.sourceAbilityId)return 0;
  const set=effectiveAbilitySet(),owner=resource._sourceGodId||god()?.id||state.godId;
  const a=[...(set?.passives||[]),...(set?.actives||[])].find(x=>x.sourceGodId===owner&&x.id===resource.sourceAbilityId);
  return a?stakesOf(a):0;
}
  function resourceMaxFor(resource){
    if(!resource)return 0;
    const m=resource.max||{},type=m.type||'described';
    if(type==='fixed')return Math.max(0,Number(m.value)||0);
    if(type==='levelFormula'){
      const raw=String(m.formula||resource.maxFormula||'0').toLowerCase(),level=Math.max(1,Number(state.level)||1),base=Number((raw.match(/-?\d+(?:\.\d+)?/)||['0'])[0])||0;
      if(raw.includes('floor')&&raw.includes('/10'))return Math.max(0,base+Math.floor(level/10));
      return Math.max(0,base);
    }
    if(type==='stakeProgression'){
      const v=resourceAbilityStake(resource),row=(m.progression||[]).find(x=>v>=Number(x.min||0)&&(x.max==null||v<=Number(x.max)));
      return Math.max(0,Number(row?.value)||0);
    }
    const raw=String(m.formula||resource.maxFormula||'0'),n=Number((raw.match(/-?\d+(?:\.\d+)?/)||['0'])[0]);
    return Math.max(0,Number.isFinite(n)?n:0);
  }

function resourceKey(resource){return `${resource?._sourceGodId||god()?.id||state.godId}:${resource?.id||'resource'}`}
  function resourceValue(resource){const key=resourceKey(resource);return clamp(Number(state.resourceValues?.[key])||0,0,resourceMaxFor(resource))}
  function setResourceValue(resource,next){if(!resource)return;state.resourceValues=state.resourceValues||{};state.resourceValues[resourceKey(resource)]=clamp(Number(next)||0,0,resourceMaxFor(resource))}
  function hudResources(){return divineResources().filter(r=>r.scope==='personal'||r.scope==='collective')}

function abilityResourcesFor(a){return divineResources().filter(r=>r.scope==='ability'&&r.sourceAbilityId===a.id&&(r._sourceGodId||state.godId)===(a.sourceGodId||state.godId))}
  function targetResources(){return divineResources().filter(r=>r.scope==='target')}
  function resourceMax(){const r=hudResources()[0];return r?resourceMaxFor(r):0}
  function divineGranted(){return isMortal()?(state.originSkillChoice?[state.originSkillChoice]:[]):[...(god().grantedSkills||[]),...(state.divineSkillChoice?[state.divineSkillChoice]:[])]}
  function skillAttr(name){return skills.find(s=>s.name===name)?.attr||null}
  function skillId(name){return skills.find(s=>s.name===name)?.id||String(name||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-')}
  function skillNameById(id){return skills.find(s=>s.id===id)?.name||skills.find(s=>skillId(s.name)===id)?.name||id}
  function attrAbbr(k){return ({for:'FOR',des:'DES',con:'CON',int:'INT',fe:'FÉ',car:'CAR'}[k]||String(k||'').toUpperCase())}
  function activeCondition(name){return state.conditions.includes(name)}
  function conditionData(name){return system.conditions.find(c=>c.name===name)}
  function conditionDefenseMod(){return state.conditions.reduce((t,n)=>t+(Number(conditionData(n)?.defenseMod)||0),0)}
  function conditionDexRollMod(){return state.conditions.reduce((t,n)=>t+(Number(conditionData(n)?.dexRollMod)||0),0)}
  function fixedDefense(){const vals=state.conditions.map(n=>conditionData(n)?.fixedDefense).filter(v=>Number.isFinite(v));return vals.length?Math.min(...vals):null}
  function energyRollPenalty(){const max=energyMax();if(max<=0)return 0;const e=system.energy||{},ratio=Number(e.lowThresholdRatio??.5),pen=Number(e.lowPenaltyD20??-1);return state.currentEnergy<=max*ratio?pen:0}
  function exhaustionRollPenalty(){const per=Number(system.exhaustion?.d20PenaltyPerLevel??-2);return per*clamp(Number(state.exhaustion)||0,0,Number(system.exhaustion?.max??6))}
  function globalD20Penalty(){return energyRollPenalty()+exhaustionRollPenalty()}
  function attrRollConditionPenalty(k){return k==='des'?conditionDexRollMod():0}
  function castAttack(){if(isMortal())return state.magic?.enabled?magicCastBonus():0;const k=god().casting;return effectiveAttr(k)+bp()+(hasTalent('mestre-habilidades')?1:0)+globalD20Penalty()+attrRollConditionPenalty(k)}
  function castDT(){if(isMortal())return state.magic?.enabled?magicCastDT():0;return 8+effectiveAttr(god().casting)+bp()}
  function energyValueText(){return energyMax()>0?`${state.currentEnergy}/${energyMax()}`:'—'}
  function castAttackText(){return hasSheetCasting()?`1d20 ${signed(castAttack())}`:'—'}
  function castDtText(){return hasSheetCasting()?String(castDT()):'—'}
  function skillTraining(name){return state.skillTrainings.find(t=>t.name===name)}
  function skillMetaFor(name){
    if(!state.skillMeta||typeof state.skillMeta!=='object')state.skillMeta={};
    if(!state.skillMeta[name])state.skillMeta[name]={proficient:false,expertise:false,source:'extras',detail:''};
    return state.skillMeta[name];
  }
  function basicAutomaticSkillSources(name){
    const out=[];
    if(state.initialSkills.includes(name))out.push('Inicial');
    if(divineGranted().includes(name))out.push(isMortal()?'Origem':'Prole');
    if(talentGrantedSkills().includes(name)||talentExpertSkills().includes(name))out.push('Talento');
    if((skillTraining(name)?.stakes||0)>=30)out.push('Treino');
    return [...new Set(out)];
  }
  function choiceStateKey(a,choice){return `${abilityKey(a)}:choice:${choice.id}`}


function abilityChoiceDefs(a){
  const explicit=Array.isArray(a?.choices)?a.choices:[];if(explicit.length)return explicit;
  const synthetic=[];
  (a?.skillEffects||[]).forEach((e,i)=>{if(!String(e.type||'').startsWith('choose'))return;synthetic.push({id:e.choiceId||`skill-effect-${i}`,label:e.label||'Escolha de perícia',mode:'persistent',choose:Number(e.choose)||1,allowReplace:false,options:Array.isArray(e.options)?e.options.map(id=>({id,label:skillNameById(id)})):[],dynamicOptions:e.dynamicOptions==='alreadyProficientSkills'?{type:'alreadyProficientSkills'}:e.dynamicOptions})});
  return synthetic;
}
function choiceLimit(a,choice){
  let limit=Math.max(1,Number(choice?.choose)||1),axis=choice?.progressionAxis||'stakes',progression=Array.isArray(choice?.progression)?choice.progression:[];
  if(progression.length){
    const value=axis==='characterLevel'?state.level:stakesOf(a);
    for(const step of progression){const min=Number(step.min)||0,max=step.max==null?Infinity:Number(step.max);if(value>=min&&value<=max)limit=Math.max(0,Number(step.count)||limit)}
  }
  return limit;
}
function chosenFor(a,choice){
  const raw=state.abilityChoices?.[choiceStateKey(a,choice)],limit=choiceLimit(a,choice);
  return (Array.isArray(raw)?raw:[]).slice(0,limit);
}
function choiceOptions(a,choice){
  if(choice?.dynamicOptions?.type==='alreadyProficientSkills'||choice?.dynamicOptions==='alreadyProficientSkills'){
    return skills.filter(sk=>skillIsProficient(sk.name)).map(sk=>({id:sk.id||skillId(sk.name),label:sk.name}));
  }
  return Array.isArray(choice?.options)?choice.options.map(o=>typeof o==='string'?({id:o,label:skillNameById(o)}):o):[];
}
function choiceDetailKey(a,choice,optId){return `${choiceStateKey(a,choice)}:detail:${optId}`}
function renderAbilityChoices(a){
  const choices=abilityChoiceDefs(a);if(!choices.length)return '';
  const abilityLocked=a.type==='active'&&state.level<Number(a.level||0);
  return `<div class="ability-choice-zone">${choices.map(choice=>{
    const limit=choiceLimit(a,choice),selected=chosenFor(a,choice),opts=choiceOptions(a,choice);
    const selectedLabels=selected.map(id=>opts.find(o=>(o.id||o.label)===id)?.label||opts.find(o=>(o.id||o.label)===id)?.name||id);
    const progression=Array.isArray(choice.progression)&&choice.progression.length?choice.progression.map(step=>`${step.min}${step.max==null?'+':`–${step.max}`}: ${step.count}`).join(' · '):'';
    return `<section class="ability-choice-block ${selected.length===limit?'choice-complete':''}"><div class="row between ability-choice-head"><div><small>${choice.mode==='persistent'?'ESCOLHA PERSISTENTE':'ESCOLHA DA HABILIDADE'}</small><b>${esc(choice.label||'Escolha')}</b></div><span class="pill ${selected.length===limit?'good':''}">${selected.length}/${limit} escolhida(s)</span></div>${selected.length?`<div class="choice-current"><span>Selecionado</span><b>${selectedLabels.map(esc).join(' · ')}</b></div>`:'<div class="choice-current empty"><span>Seleção</span><b>Nenhuma opção marcada</b></div>'}${progression?`<div class="choice-progression">Limite por ${choice.progressionAxis==='characterLevel'?'nível':'estacas'}: ${esc(progression)}</div>`:''}<div class="ability-choice-options">${opts.map(opt=>{
      const id=opt.id||opt.label,checked=selected.includes(id),disabled=abilityLocked||(!checked&&selected.length>=limit);
      const tierText=Array.isArray(opt.tiers)?opt.tiers.map(t=>`<span><b>${esc(t.label||t.id)}</b> ${esc(t.text||'')}</span>`).join(''):'';
      const detailKey=choiceDetailKey(a,choice,id),detail=state.choiceDetails?.[detailKey]||'';
      return `<label class="ability-choice-option ${checked?'selected':''} ${disabled?'disabled':''}"><input type="checkbox" data-ability-choice="${esc(abilityKey(a))}|${esc(choice.id)}|${esc(id)}" ${checked?'checked':''} ${disabled?'disabled':''}><span><b>${esc(opt.label||opt.name||id)}${checked?'<em>✓ escolhida</em>':''}</b>${opt.text?`<small>${esc(opt.text)}</small>`:''}${tierText?`<div class="ability-choice-tiertext">${tierText}</div>`:''}</span></label>${checked&&opt.subchoice?`<label class="choice-detail-field"><span class="label">Detalhe da escolha</span><input data-choice-detail="${esc(detailKey)}" value="${esc(detail)}" placeholder="${opt.subchoice.type==='knownAbility'?'Habilidade ou magia escolhida…':'Escolha relacionada…'}"></label>`:''}`;
    }).join('')}</div>${abilityLocked?`<p class="muted choice-lock-note">Disponível a partir do nível ${a.level}.</p>`:(choice.allowReplace===false?'<p class="muted choice-lock-note">A escolha fica salva na ficha. Para removê-la manualmente, a ficha pede confirmação.</p>':'')}</section>`;
  }).join('')}</div>`;
}
function renderAbilityResources(a){
  const local=abilityResourcesFor(a);
  const targets=targetResources().filter(r=>r.sourceAbilityId===a.id&&(r._sourceGodId||state.godId)===(a.sourceGodId||state.godId));
  const linked=divineResources().filter(r=>(r.scope==='personal'||r.scope==='collective')&&r.sourceAbilityId===a.id&&(r._sourceGodId||state.godId)===(a.sourceGodId||state.godId));
  const linkedHtml=linked.length?`<div class="ability-linked-resources">${linked.map(r=>{const key=resourceKey(r),max=resourceMaxFor(r),cur=resourceValue(r),marks=Array.isArray(r.thresholds)&&r.thresholds.length?r.thresholds.join(' · '):'';return `<div class="ability-linked-resource"><div><span>${esc(r.name)}${r.scope==='collective'?'<em>coletivo</em>':''}</span>${marks?`<small>marcos ${esc(marks)}</small>`:''}</div><div class="ability-resource-step"><button type="button" data-divine-resource-adjust="${esc(key)}:-1" aria-label="Remover 1 de ${esc(r.name)}">−</button><strong>${cur}/${max}</strong><button type="button" data-divine-resource-adjust="${esc(key)}:1" aria-label="Adicionar 1 em ${esc(r.name)}">+</button></div></div>`}).join('')}</div>`:'';
  const localHtml=local.length?`<div class="ability-local-resources">${local.map(r=>{const key=resourceKey(r),max=resourceMaxFor(r),cur=resourceValue(r);return `<div class="ability-local-resource"><span>${esc(r.name)}</span><div><button type="button" data-divine-resource-adjust="${esc(key)}:-1">−</button><strong>${cur}/${max}</strong><button type="button" data-divine-resource-adjust="${esc(key)}:1">+</button></div></div>`}).join('')}</div>`:'';
  const targetHtml=targets.length?`<div class="ability-target-resources">${targets.map(r=>{const key=resourceKey(r),rows=state.targetResources?.[key]||[];return `<div><span><b>${esc(r.name)}</b> · por alvo</span><strong>${rows.length} alvo(s)</strong><small>Máx. ${resourceMaxFor(r)} por pessoa · gerencie na aba Combate</small></div>`}).join('')}</div>`:'';
  return linkedHtml+localHtml+targetHtml;
}
function resourceByKey(key){return divineResources().find(r=>resourceKey(r)===key)||null}
  function activeAbilitySkillEffects(){
    const prof=new Set(),expert=new Set(),sources=new Map(),expertSources=new Map(),conditional=new Map();
    const addSource=(map,name,label)=>{if(!map.has(name))map.set(name,[]);if(label&&!map.get(name).includes(label))map.get(name).push(label)};
    for(const sk of skills){const name=sk.name;if(basicAutomaticSkillSources(name).length||skillMetaFor(name).proficient)prof.add(name);if(talentExpertSkills().includes(name))expert.add(name)}
    const set=effectiveAbilitySet();
    for(const a of [...(set?.passives||[]),...(set?.actives||[])]){
      for(const e of (a.skillEffects||[])){
        const conditionalEffect=String(e.type||'').startsWith('conditional');
        const ids=e.skills||e.options||(e.skill?[e.skill]:[]),fixedNames=ids.map(skillNameById);
        if(conditionalEffect){for(const name of fixedNames){if(!conditional.has(name))conditional.set(name,[]);conditional.get(name).push(`${a.name}: ${e.condition||'condicional'}`)};continue}
        let selected=[];
        if(String(e.type||'').startsWith('choose')){
          const defs=abilityChoiceDefs(a),choice=defs.find(c=>c.id===e.choiceId)||defs[0];
          selected=choice?chosenFor(a,choice).map(skillNameById):[];
        }else selected=fixedNames;
        for(const name of selected){
          const label=a.name;
          if(e.type==='proficiency'||e.type==='chooseProficiency'){prof.add(name);addSource(sources,name,label)}
          else if(e.type==='expertise'||e.type==='chooseExpertise'){prof.add(name);expert.add(name);addSource(sources,name,label);addSource(expertSources,name,label)}
          else if(e.type==='proficiencyOrExpertise'||e.type==='chooseProficiencyOrExpertise'){
            if(prof.has(name)){expert.add(name);addSource(expertSources,name,label)}else{prof.add(name);addSource(sources,name,label)}
          }
        }
      }
    }
    for(const name of expert){if(prof.has(name))continue;prof.add(name)}
    return {prof,expert,sources,expertSources,conditional};
  }
  function automaticSkillSources(name){
    const out=basicAutomaticSkillSources(name),fx=activeAbilitySkillEffects();
    for(const x of (fx.sources.get(name)||[]))if(!out.includes(x))out.push(x);
    for(const x of (fx.expertSources.get(name)||[]))if(!out.includes(x))out.push(x);
    return out;
  }
  function manualSkillSourceLabel(name){
    const m=skillMetaFor(name);if(!m.proficient)return '';
    return ({prole:'Prole',inicial:'Inicial',treino:'Treino','nivel-20':'Nível 20','nivel-40':'Nível 40',talento:'Talento',extras:'Extras'}[m.source]||'Extras');
  }
  function skillSources(name){const out=automaticSkillSources(name);const manual=manualSkillSourceLabel(name);if(manual&&!out.includes(manual))out.push(manual);return out}
  function skillIsProficient(name){const fx=activeAbilitySkillEffects();return fx.prof.has(name)||automaticSkillSources(name).length>0||!!skillMetaFor(name).proficient}
  function skillHasAutomaticExpertise(name){const fx=activeAbilitySkillEffects();return fx.expert.has(name)||talentExpertSkills().includes(name)}
  function skillHasExpertise(name){return skillIsProficient(name)&&(!!skillMetaFor(name).expertise||skillHasAutomaticExpertise(name))}
  function skillValue(name){
    const a=skillAttr(name),base=a?effectiveAttr(a):0,trained=skillIsProficient(name),expertise=skillHasExpertise(name),fixed=god()?.skillBonuses?.[name]||0;
    let cond=attrRollConditionPenalty(a);
    if(activeCondition('Desorientado')&&(name==='Percepção'||name==='Investigação'))cond+=-2;
    const prof=trained?bp()*(expertise?2:1):0;
    return base+prof+fixed+globalD20Penalty()+cond;
  }
  function canUseInitialSkill(name){return !divineGranted().includes(name)}
  function abilityKey(a){return `${a.sourceGodId||state.godId}:${a.type}:${a.id}`}
  function abilityVisual(a){const raw=state.abilityVisuals?.[abilityKey(a)]||{};return {imageUrl:String(raw.imageUrl||''),summary:String(raw.summary||'')}}
  function abilityVisualState(key){state.abilityVisuals=state.abilityVisuals||{};if(!state.abilityVisuals[key])state.abilityVisuals[key]={imageUrl:'',summary:''};return state.abilityVisuals[key]}
  function abilityInDeck(a){return (state.abilityDeck||[]).includes(abilityKey(a))}
  function abilityDeckSummary(a){
    const manual=abilityVisual(a).summary.trim();if(manual)return manual;
    const st=Math.min(stakesOf(a),magicAbilityStakeMax(a));
    const raw=a.tiers?tierText(a,st):(a.summary||a.extra||'');
    return compactText(cleanAbilityText(raw).replace(/\s+/g,' '),105)||'Abrir para consultar a habilidade completa.';
  }
  function abilityDeckEntries(set=effectiveAbilitySet()){
    const all=[...(set?.passives||[]),...(set?.actives||[])],byKey=new Map(all.map(a=>[abilityKey(a),a]));
    return (state.abilityDeck||[]).slice(0,3).map(k=>byKey.get(k)).filter(Boolean);
  }
  function renderAbilityQuickDeck(set){
    if(isMortal()||!set)return '';
    const picked=abilityDeckEntries(set);
    const cards=picked.map(a=>{
      const key=abilityKey(a),visual=abilityVisual(a),godName=godById(a.sourceGodId||state.godId)?.name||'',cost=a.type==='active'?`${a.cost} EN`:'PASSIVA';
      return `<article class="ability-quick-card ${visual.imageUrl?'has-art':''}" tabindex="0" role="button" data-open-ability="${esc(key)}" aria-label="Abrir ${esc(a.name)}"><div class="ability-quick-art">${visual.imageUrl?`<img src="${esc(visual.imageUrl)}" alt="">`:`<div class="ability-quick-art-empty"><span>✦</span><small>${esc(godName||'Habilidade')}</small></div>`}<div class="ability-quick-art-shade"></div><div class="ability-quick-badges">${a.type==='active'?`<span>Nv ${a.level}</span>`:'<span>Passiva</span>'}<span>${esc(cost)}</span></div></div><div class="ability-quick-copy"><div class="ability-quick-title"><b>${esc(a.name)}</b>${godName?`<small>${esc(godName)}</small>`:''}</div><p data-quick-summary-key="${esc(key)}">${esc(abilityDeckSummary(a))}</p><button type="button" class="ability-quick-open" data-open-ability-button="${esc(key)}">Abrir habilidade <span>→</span></button></div></article>`;
    }).join('');
    return `<section class="ability-quick-deck mechanics-section ${picked.length?'':'is-empty'}" data-theme-component="ability-quick-deck"><div class="ability-quick-deck-head"><div><p class="eyebrow">ACESSO RÁPIDO</p><h3>Baralho de habilidades</h3></div><span class="pill">${picked.length}/3</span></div><p class="muted compact">Fixe até 3 habilidades que você consulta com mais frequência. Clique em uma carta para ir direto à descrição completa.</p>${picked.length?`<div class="ability-quick-track">${cards}</div>`:`<div class="ability-quick-empty"><span>☆</span><div><b>Nenhuma habilidade no baralho</b><p>Abra uma habilidade abaixo e use <strong>☆ Baralho</strong> para fixá-la aqui.</p></div></div>`}</section>`;
  }
  function stakesOf(a){return clamp(Number(state.abilityStakes?.[abilityKey(a)]||0),0,30)}
  function tierName(stakes){return stakes>=30?'30+':stakes>=16?'16–29':'0–15'}
  function tierText(a,stakes){if(!a.tiers)return a.extra||'Sem estacas mecânicas cadastradas.';return stakes>=30?a.tiers.high:stakes>=16?a.tiers.mid:a.tiers.low}
  function material(id){return system.materials.find(m=>m.id===id)||system.materials[0]||{name:'—',attack:0,resistance:0}}
  function materialResistance(item){const m=material(item?.material);if(m.unbreakable)return null;return Math.max(0,Number(m.resistance)||0)+(item?.madeByVulcano?Number(system?.crafting?.divineCraftsmanship?.resistanceBonus??2):0)}
  function toggleVulcanoForging(item,checked){const previous=materialResistance(item);item.madeByVulcano=!!checked;const next=materialResistance(item);if(next===null){item.resistanceCurrent=null;return}item.resistanceCurrent=clamp((Number(item.resistanceCurrent)||0)+(next-(previous??next)),0,next)}
  function armorType(id){return system.armorTypes.find(a=>a.id===id)||system.armorTypes[0]||{name:'—',defense:0,reduction:0}}
  function weaponType(id){return system.weaponTypes.find(w=>w.id===id)||system.weaponTypes[0]||{name:'—',die:8}}
  function armorDefense(){return state.armor?.equipped?(armorType(state.armor.type).defense||0):0}
  function armorReduction(){return state.armor?.equipped?(armorType(state.armor.type).reduction||0):0}
  function shieldDefense(){if(!state.shield?.equipped||Number(state.shield.stakes)<30)return 0;return hasTalent('mestre-escudos')?bp():Math.ceil(bp()/2)}
  function damageReduction(){return armorReduction()+(Number(state.tempMods?.damageReduction)||0)}
  function defenseBonus(){const base=hasTalent('bruto')?effectiveAttr('con'):effectiveAttr('des'),defensor=hasTalent('defensor')?2:0,agil=hasTalent('agil')&&skillIsProficient('Agilidade')?Math.ceil(bp()/2):0;return base+defensor+agil+armorDefense()+shieldDefense()+(Number(state.tempMods?.defense)||0)+globalD20Penalty()+conditionDefenseMod()}
  function initiativeBonus(){return skillValue('Agilidade')}
  function weaponDiceCount(){return state.level>=80?3:state.level>=40?2:1}
  function weaponAttack(w){const a=w.attr||'for',mat=material(w.material),prof=Number(w.stakes)>=30?bp():0;return effectiveAttr(a)+(mat.attack||0)+prof+(Number(w.attackExtra)||0)+globalD20Penalty()+attrRollConditionPenalty(a)}
  function weaponDamageFormula(w){const wt=weaponType(w.type),count=weaponDiceCount(),bonus=effectiveAttr(w.attr||'for')+(Number(w.damageExtra)||0);return `${count}d${wt.die}${bonus===0?'':bonus>0?` + ${bonus}`:` - ${Math.abs(bonus)}`}`}
  function skillTrainingSlots(){return (system.skillTrainingLevels||[21,41,61,81,100]).filter(n=>state.level>=n).length}
  function availableSkillTrainingSlots(){return Math.max(0,skillTrainingSlots()-state.skillTrainings.length)}
  function levelSkillUnlocked(n){return state.level>=Number(n)}
  function levelSkillChoicesFromMeta(n){
    const source=`nivel-${Number(n)}`;
    return Object.entries(state.skillMeta||{}).filter(([,m])=>m?.proficient&&m?.source===source).map(([name])=>name);
  }
  function levelSkillChoice(n){return levelSkillChoicesFromMeta(n)[0]||''}
  function sanityBand(){
    const s=Number(state.currentSanity ?? 100);
    if(s<=0)return {name:'Perdido',cls:'danger-text',text:'Sanidade 0: perda permanente do personagem.'};
    if(s<=20)return {name:'À Beira da Loucura',cls:'warn-text',text:'Falha automática contra efeitos que causariam Abalado/Apavorado. No início do turno, teste de Fé DT 15; em falha, não pode agir. Mantém as penalidades mentais do estágio anterior.'};
    if(s<=40)return {name:'Abalado',cls:'warn-text',text:'−5 INT/CAR e −3 FÉ. Ataques que exploram medo causam dano dobrado de Sanidade.'};
    if(s<=70)return {name:'Instável',cls:'warn-text',text:'−2 INT/CAR e em testes ligados a lógica/concentração.'};
    return {name:'Estável',cls:'good-text',text:'Sem penalidade de Sanidade.'};
  }
  function energyBand(){
    if(energyMax()<=0)return {name:'Sem Energia',cls:'muted',text:isMortal()?'Mortais sem reserva mágica não possuem Energia.':'Sem reserva de Energia disponível.'};
    if(state.currentEnergy<=0)return {name:'0 EN · Inconsciente',cls:'danger-text',text:'Energia 0 causa inconsciência imediata.'};
    if(state.currentEnergy<=energyMax()/2)return {name:'≤50% · Desgastado',cls:'warn-text',text:'−1 em todas as rolagens enquanto a Energia estiver em metade ou menos.'};
    return {name:'Energia estável',cls:'good-text',text:'Sem penalidade por Energia.'};
  }
  function notify(msg){toast.textContent=msg;toast.classList.remove('hidden');clearTimeout(notify.t);notify.t=setTimeout(()=>toast.classList.add('hidden'),2800)}
  let sheetWriteSequence=0;
  let lastRenderedWriteSequence=-1;
  function broadcastSaveStatus(status,error){
    try{window.dispatchEvent(new CustomEvent('duodecima:save-status',{detail:{status,storageKey:STORAGE_KEY,at:state.updatedAt,persistent:window.DUODECIMA_STORAGE_PERSISTENT!==false,error:error?String(error.message||error):''}}))}catch(_){}
  }
  let largeStorageMode=false,largeWriteQueue=Promise.resolve();
  function saveLargeSheet(removeLocal=false){
    const db=window.DUODECIMA_LARGE_SHEETS;
    if(!db){notify('Armazenamento de fichas grandes indisponível. Exporte seu JSON.');return false}
    const snapshot=deepCloneJson(state);
    largeWriteQueue=largeWriteQueue.catch(()=>{}).then(async()=>{
      await db.put(STORAGE_KEY,snapshot);
      if(removeLocal)safeStorage.removeItem(STORAGE_KEY);
      sheetWriteSequence++;
      broadcastSaveStatus('saved');
    });
    window.DUODECIMA_SAVE_PENDING=largeWriteQueue;
    largeWriteQueue.catch(err=>{
      broadcastSaveStatus('error',err);
      console.error('[Ficha] Não foi possível salvar ficha grande no IndexedDB.',err);
      notify('Não foi possível salvar a ficha grande. Exporte seu JSON antes de sair.');
    });
    return true;
  }
  function save(){
    state.schemaVersion=SCHEMA_VERSION;state.updatedAt=new Date().toISOString();
    if(largeStorageMode)return saveLargeSheet();
    try{
      safeStorage.setItem(STORAGE_KEY,JSON.stringify(state));
      sheetWriteSequence++;broadcastSaveStatus(window.DUODECIMA_STORAGE_PERSISTENT===false?'temporary':'saved');
      return true;
    }catch(err){
      if(window.DUODECIMA_LARGE_SHEETS?.isQuotaError(err)){
        largeStorageMode=true;
        return saveLargeSheet(true);
      }
      broadcastSaveStatus('error',err);
      console.error('[Ficha] Falha ao salvar a ficha localmente.',err);
      notify('Não foi possível salvar a ficha. Exporte seu JSON antes de sair.');
      return false;
    }
  }
  window.DUODECIMA_REORDER_DECK=(type,keys)=>{
    if(!Array.isArray(keys)||!keys.length||new Set(keys).size!==keys.length||keys.some(k=>typeof k!=='string'))return false;
    if(type==='abilities'){
      const previous=Array.isArray(state.abilityDeck)?[...state.abilityDeck]:[];
      const visible=[...document.querySelectorAll('#sheetView .ability-quick-track .ability-quick-card[data-open-ability]')].map(el=>el.dataset.openAbility);
      if(visible.length!==keys.length||keys.some(k=>!visible.includes(k)||!previous.includes(k)))return false;
      state.abilityDeck=[...keys,...previous.filter(k=>!keys.includes(k))].slice(0,3);
      if(!save()){state.abilityDeck=previous;return false}
      return true;
    }
    if(type==='equipment'){
      const visible=[...document.querySelectorAll('#sheetView .equipment-deck .equipment-card[data-equipment-key]')].map(el=>el.dataset.equipmentKey);
      if(visible.length!==keys.length||keys.some(k=>!visible.includes(k)))return false;
      const previous=Array.isArray(state.equipmentDeckOrder)?[...state.equipmentDeckOrder]:[];
      // Keep previously ordered but temporarily unequipped items for later.
      state.equipmentDeckOrder=[...keys,...previous.filter(k=>!keys.includes(k))].slice(0,300);
      if(!save()){state.equipmentDeckOrder=previous;return false}
      return true;
    }
    return false;
  };
  function uid(prefix='id'){return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}`}
  function migrate(data){
    const out=Object.assign(defaultState(),data||{});
    out.schemaVersion=SCHEMA_VERSION;
    out.originType=data?.originType==='mortal'?'mortal':'divine';
    out.devotionGodId=typeof data?.devotionGodId==='string'?data.devotionGodId:'';
    out.originSkillChoice=typeof data?.originSkillChoice==='string'?data.originSkillChoice:'';
    out.abilityVisuals=data?.abilityVisuals&&typeof data.abilityVisuals==='object'?Object.fromEntries(Object.entries(data.abilityVisuals).filter(([k])=>typeof k==='string').map(([k,v])=>[k,{imageUrl:typeof v?.imageUrl==='string'?v.imageUrl:'',summary:typeof v?.summary==='string'?v.summary.slice(0,180):''}])):{};
    out.abilityDeck=Array.isArray(data?.abilityDeck)?[...new Set(data.abilityDeck.filter(x=>typeof x==='string'))].slice(0,3):[];
    out.equipmentDeckOrder=Array.isArray(data?.equipmentDeckOrder)?[...new Set(data.equipmentDeckOrder.filter(k=>typeof k==='string'&&k.length<180))].slice(0,300):[];
    out.fortunaBlessing=out.fortunaBlessing===true;
    const fortunaMonth=currentMonthKey();
    if(out.fortunaBlessing&&out.fortunaBlessingMonth&&out.fortunaBlessingMonth!==fortunaMonth)out.fortunaBlessing=false;
    out.fortunaBlessingMonth=out.fortunaBlessing?fortunaMonth:'';
    const normalizeAttrLayer=(src)=>{const outAttrs=emptyAttrs();for(const k of Object.keys(outAttrs)){const n=Number(src?.[k]);outAttrs[k]=clamp(Number.isFinite(n)?Math.abs(n):0,0,5)}return outAttrs};
    // Atributos-base e pontos de nível nunca são negativos. Versões antigas puderam persistir o sinal invertido em alguns saves;
    // normalizamos o valor absoluto aqui para que, por exemplo, -5 volte a ser +5 em vez de contaminar a ficha.
    out.baseAttributes=normalizeAttrLayer(data?.baseAttributes||{});
    out.levelAttributes=normalizeAttrLayer(data?.levelAttributes||{});
    out.attributeExtras=emptyAttrs();
    for(const k of Object.keys(out.attributeExtras)){const n=Number(data?.attributeExtras?.[k]);out.attributeExtras[k]=clamp(Number.isFinite(n)?n:0,-10,10)}
    out.levelSkillChoices=Object.assign({20:'',40:''},data?.levelSkillChoices||{});
    out.skillMeta={};
    if(data?.skillMeta&&typeof data.skillMeta==='object')for(const [name,meta] of Object.entries(data.skillMeta))out.skillMeta[name]=Object.assign({proficient:false,expertise:false,source:'extras',detail:''},meta||{});
    for(const n of [20,40]){const name=data?.levelSkillChoices?.[n];if(name){out.skillMeta[name]=Object.assign({proficient:true,expertise:false,source:`nivel-${n}`,detail:''},out.skillMeta[name]||{}, {proficient:true,source:`nivel-${n}`})}}
    out.levelSkillChoices={20:'',40:''};
    const legacyLineageNaming=!!data?.lineage&&Number(data.lineage.namingVersion||0)<2;
    out.lineage=Object.assign(defaultLineage(),data?.lineage||{});
    if(legacyLineageNaming){
      if(out.lineage.type==='compound')out.lineage.type='direct';
      else if(out.lineage.type==='direct')out.lineage.type='compound';
    }
    out.lineage.namingVersion=2;
    out.lineage.compoundPassiveReplacements=Array.isArray(data?.lineage?.compoundPassiveReplacements)?data.lineage.compoundPassiveReplacements:[];
    out.lineage.compoundActiveSlots=Array.isArray(data?.lineage?.compoundActiveSlots)?data.lineage.compoundActiveSlots.map(Number).filter(n=>n>=1&&n<=5).slice(0,2):[];
    out.lineage.compoundActiveReplacements=Array.isArray(data?.lineage?.compoundActiveReplacements)?data.lineage.compoundActiveReplacements.slice(0,2):[];
    // Migra a seleção antiga por “slot igual” para o novo modelo de substituição livre por nível.
    if(!out.lineage.compoundActiveReplacements.length&&out.lineage.compoundActiveSlots.length){
      const mainSet=abilitiesDb[out.godId],subSet=abilitiesDb[out.lineage.secondaryGodId];
      out.lineage.compoundActiveReplacements=out.lineage.compoundActiveSlots.map(slot=>{const idx=slot-1;return {primaryIndex:idx,secondaryId:subSet?.actives?.[idx]?.id||''}}).filter(r=>mainSet?.actives?.[r.primaryIndex]).slice(0,2);
    }
    out.lineage.directPrimaryPassives=Array.isArray(data?.lineage?.directPrimaryPassives)?data.lineage.directPrimaryPassives:[];
    out.lineage.directSecondaryPassives=Array.isArray(data?.lineage?.directSecondaryPassives)?data.lineage.directSecondaryPassives:[];
    if(out.originType==='mortal')out.lineage=defaultLineage();
    out.magic=Object.assign(defaultMagic(),data?.magic||{});
    out.magic.sacrifices=Object.assign({for:0,des:0,con:0},data?.magic?.sacrifices||{});
    ['for','des','con'].forEach(k=>out.magic.sacrifices[k]=clamp(Number(out.magic.sacrifices[k])||0,0,3));
    out.magic.circle=clamp(Number(out.magic.circle)||1,1,9);
    out.magic.spells=Array.isArray(data?.magic?.spells)?data.magic.spells.map(sp=>Object.assign({id:uid('spell'),name:'',circle:1,components:{v:false,s:false,m:false},concentration:false,ritual:false,source:'',notes:''},sp,{components:Object.assign({v:false,s:false,m:false},sp?.components||{})})):[];
    out.magic.highCircleUsed=Object.assign({6:0,7:0,8:0,9:0},data?.magic?.highCircleUsed||{});
    [6,7,8,9].forEach(c=>out.magic.highCircleUsed[c]=Math.max(0,Number(out.magic.highCircleUsed[c])||0));
    out.inventory=Object.assign(defaultInventory(),data?.inventory||{});
    out.inventory.aureus=Math.max(0,Number(out.inventory.aureus)||0);
    out.inventory.denarius=Math.max(0,Number(out.inventory.denarius)||0);
    out.inventory.items=Array.isArray(data?.inventory?.items)?data.inventory.items.map(it=>Object.assign({id:uid('item'),name:'Item',qty:1,category:'outro',material:'',rune:'',effect:'',notes:'',imageUrl:'',showInDeck:false,isHeritage:false,attackAttr:'for',attackBonus:0,damage:'',range:''},it,{category:normalizeInventoryCategory(it?.category),qty:Math.max(0,Number(it?.qty)||0),showInDeck:!!it?.showInDeck,isHeritage:!!(it?.isHeritage || it?.category==='heranca'),attackBonus:Number(it?.attackBonus)||0,effect:String(it?.effect||it?.rune||'')})):[];
    out.inventory.items.forEach(it=>{for(const [n,a,b] of [['Poção de Cura Superior','8d8+8','8d4+8'],['Poção de Lágrimas de Grifo Suprema','3d8+4','3d4+4']]){if(it.name===n){it.effect=String(it.effect||'').split(a).join(b);it.notes=String(it.notes||'').split(a).join(b);}}});
    out.inventory.notes=typeof data?.inventory?.notes==='string'?data.inventory.notes:(typeof data?.crafting?.notes==='string'?data.crafting.notes:'');
    out.familiars=Object.assign(defaultFamiliars(),data?.familiars||{});
    out.familiars.mountFameClaimed=!!out.familiars.mountFameClaimed;
    out.familiars.entries=Array.isArray(data?.familiars?.entries)?data.familiars.entries.map(f=>{
      const type=['auxiliar','montaria','lendario','companion','narrativo'].includes(f?.type)?f.type:'auxiliar';
      const x=Object.assign(defaultFamiliar(type),f||{},{type});
      x.attributes=emptyAttrs();for(const k of Object.keys(x.attributes))x.attributes[k]=clamp(Number(f?.attributes?.[k])||0,0,5);
      x.skills=Array.isArray(f?.skills)?f.skills.filter(Boolean).slice(0,type==='auxiliar'?1:type==='montaria'?2:type==='companion'?Math.max(0,Math.min(26,Number(f?.companionSkillCount)??2)):6):[];
      x.currentHp=f?.currentHp==null?null:Math.max(0,Number(f.currentHp)||0);x.legendaryHpMax=Math.max(0,Number(f?.legendaryHpMax)||0);
      x.species=String(f?.species||'');
      x.images=Array.from({length:6},(_,i)=>typeof f?.images?.[i]==='string'?f.images[i]:'').filter(Boolean);x.origin=String(f?.origin||'');x.sourceAbility=String(f?.sourceAbility||'');x.collapsed=f?.collapsed!==false;
      x.abilities=Array.isArray(f?.abilities)?f.abilities.slice(0,24).map(a=>({id:a?.id||uid('famab'),name:String(a?.name||'Habilidade'),type:a?.type==='ativa'?'ativa':'passiva',description:String(a?.description||'')})):[];
      x.barding=Object.assign(defaultFamiliarBarding(),f?.barding||{});
      x.barding.enabled=!!x.barding.enabled;x.barding.defense=Math.max(0,Number(x.barding.defense)||0);x.barding.name=String(x.barding.name||'');x.barding.type=String(x.barding.type||'');x.barding.material=String(x.barding.material||'');x.barding.effects=String(x.barding.effects||'');x.barding.equipment=String(x.barding.equipment||'');x.barding.imageUrl=String(x.barding.imageUrl||'');
      x.active=!!f?.active;x.knownVip=!!f?.knownVip;x.staffApproved=!!f?.staffApproved;x.legendaryUsed=!!f?.legendaryUsed;return x;
    }):[];
    out.roma=Object.assign(defaultRoma(),data?.roma||{});
    out.roma.fame=Number(out.roma.fame)||0;
    out.roma.fameEntries=Array.isArray(data?.roma?.fameEntries)?data.roma.fameEntries.map(x=>Object.assign({id:uid('fame'),source:'',discordLink:'',amount:0,notes:''},x,{discordLink:x?.discordLink||'',amount:Number(x?.amount)||0})):[];
    if(!out.roma.fameEntries.length&&out.roma.fame)out.roma.fameEntries.push({id:uid('fame'),source:'Saldo migrado da ficha anterior',discordLink:'',amount:out.roma.fame,notes:''});
    out.roma.rebentoApproved=!!out.roma.rebentoApproved;
    out.roma.affinities=Array.isArray(data?.roma?.affinities)?data.roma.affinities.map(a=>Object.assign({id:uid('aff'),godId:'',value:0,notes:''},a,{value:clamp(Number(a?.value)||0,-100,100)})):[];
    out.roma.affinityEntries=Array.isArray(data?.roma?.affinityEntries)?data.roma.affinityEntries.map(x=>Object.assign({id:uid('affentry'),target:'',source:'',discordLink:'',amount:0,notes:''},x,{discordLink:x?.discordLink||'',amount:Number(x?.amount)||0})):[];
    if(!out.roma.affinityEntries.length&&out.roma.affinities.length){for(const a of out.roma.affinities){const gn=godById(a.godId)?.name||a.godId||'Afinidade migrada';out.roma.affinityEntries.push({id:uid('affentry'),target:gn,source:'Registro migrado da ficha anterior',discordLink:'',amount:Number(a.value)||0,notes:a.notes||''})}}
    out.roma.jobSalary=Math.max(0,Number(out.roma.jobSalary)||0);
    out.roma.legionYears=Math.max(0,Number(out.roma.legionYears)||0);out.roma.serviceMarks=Math.max(0,Number(out.roma.serviceMarks)||0);out.roma.retired=!!out.roma.retired;
    out.roma.titles=Array.isArray(out.roma.titles)?out.roma.titles.map(x=>typeof x==='string'?{id:uid('title'),name:x,source:'',notes:''}:Object.assign({id:uid('title'),name:'',source:'',notes:''},x)):[];
    out.roma.permissions=Array.isArray(out.roma.permissions)?out.roma.permissions.map(x=>typeof x==='string'?{id:uid('perm'),name:x,source:'',notes:''}:Object.assign({id:uid('perm'),name:'',source:'',notes:''},x)):[];
    out.roma.deeds=Array.isArray(out.roma.deeds)?out.roma.deeds.map(x=>typeof x==='string'?{id:uid('deed'),name:x,fame:0,notes:''}:Object.assign({id:uid('deed'),name:'',fame:0,notes:''},x,{fame:Number(x?.fame)||0})):[];
    out.talents=Array.isArray(data?.talents)?data.talents.map(t=>typeof t==='string'?{id:uid('talent'),talentId:t,extra:false,params:{},notes:''}:Object.assign({id:uid('talent'),talentId:'',extra:false,params:{},notes:''},t)) : [];
    out.abilityStakes=Object.assign({},data?.abilityStakes||{});
    out.resourceValues=Object.assign({},data?.resourceValues||{});
    out.targetResources=(data?.targetResources&&typeof data.targetResources==='object')?JSON.parse(JSON.stringify(data.targetResources)):{};
    out.abilityChoices=(data?.abilityChoices&&typeof data.abilityChoices==='object')?JSON.parse(JSON.stringify(data.abilityChoices)):{};
    out.choiceDetails=Object.assign({},data?.choiceDetails||{});
    out.abilityUses=Object.assign({},data?.abilityUses||{});
    const migrateGodId=out.godId,migrateGod=godById(migrateGodId),firstLegacy=(migrateGod?.resources||[])[0]||migrateGod?.resource;if(firstLegacy&&Object.keys(out.resourceValues).length===0&&Number(data?.resourceCurrent)>0){const rid=firstLegacy.id||String(firstLegacy.name||'resource').toLowerCase().replace(/[^a-z0-9]+/g,'-');out.resourceValues[`${migrateGodId}:${rid}`]=Number(data.resourceCurrent)||0;}
    out.conditions=Array.isArray(data?.conditions)?data.conditions:[];
    out.exhaustion=clamp(Number(data?.exhaustion)||0,0,6);
    out.death=Object.assign(defaultDeath(),data?.death||{});
    out.tempMods=Object.assign(defaultTempMods(),data?.tempMods||{});
    out.skillTrainings=Array.isArray(data?.skillTrainings)?data.skillTrainings.map(t=>({id:t.id||uid('skill'),name:t.name||'',stakes:clamp(Number(t.stakes)||0,0,30)})):[];
    out.weapons=Array.isArray(data?.weapons)?data.weapons.map(w=>Object.assign({id:uid('weapon'),name:'Arma',type:'corpo-a-corpo',attr:'for',material:'ferro-aco',stakes:0,resistanceCurrent:3,madeByVulcano:false,attackExtra:0,damageExtra:0,equipped:true,imageUrl:'',isHeritage:false,notes:''},w,{isHeritage:!!w?.isHeritage,madeByVulcano:!!w?.madeByVulcano})):[];
    out.armor=Object.assign(defaultArmor(),data?.armor||{});
    out.shield=Object.assign(defaultShield(),data?.shield||{});
    out.activeTab=(data?.activeTab==='abilities'?'combat':(['status','combat','inventory','familiars','roma','magic','history','notes'].includes(data?.activeTab)?data.activeTab:(data?.activeTab==='crafting'?'inventory':'status')));
    const legacyTheme=data?.theme||'';
    const legacyAppearance=legacyTheme==='parchment'?{mode:'light',palette:'sepia',special:'none'}:legacyTheme==='obsidian'?{mode:'dark',palette:'blue',special:'none'}:legacyTheme==='emerald'?{mode:'dark',palette:'green',special:'none'}:{mode:'dark',palette:'red',special:'none'};
    out.appearance=Object.assign(legacyAppearance,data?.appearance||{});
    out.appearance.mode=out.appearance.mode==='light'?'light':'dark';
    out.appearance.palette=THEME_PALETTES[out.appearance.palette]?out.appearance.palette:'red';
    out.appearance.special=['fire','snow'].includes(out.appearance.special)?out.appearance.special:'none';
    out.appearance.exclusiveThemeId=normalizeExclusiveThemeId(out.appearance.exclusiveThemeId||'');
    out.history=Object.assign({summary:'',goals:'',relationships:'',milestones:'',origin:'',age:'',affiliation:'',description:'',tagline:'',birth:'',residence:'',portraitUrl:'',bannerUrl:'',bannerSourceUrl:'',bannerPositionX:50,bannerPositionY:50,bannerScale:100},data?.history||{});
    if(!out.history.bannerSourceUrl&&out.history.bannerUrl)out.history.bannerSourceUrl=out.history.bannerUrl;
    out.history.bannerPositionX=clamp(Number(out.history.bannerPositionX)||50,0,100);
    out.history.bannerPositionY=clamp(Number(out.history.bannerPositionY)||50,0,100);
    out.history.bannerScale=clamp(Number(out.history.bannerScale)||100,100,220);
    out.notes=typeof data?.notes==='string'?data.notes:'';
    return out;
  }
  async function load(){
    try{
      if(window.__DUODECIMA_PRELOAD__){
        const previousRaw=safeStorage.getItem(STORAGE_KEY);
        if(previousRaw){try{await storeSheetBackup(JSON.parse(previousRaw),'Antes de criar outra ficha',true)}catch(_){ }}
        state=migrate(window.__DUODECIMA_PRELOAD__);if(state.tempMods)state.tempMods.rolls=0;save();return;
      }
      let raw=safeStorage.getItem(STORAGE_KEY);
      if(!raw&&window.DUODECIMA_LARGE_SHEETS){
        const stored=await window.DUODECIMA_LARGE_SHEETS.get(STORAGE_KEY);
        if(stored){
          largeStorageMode=true;
          state=migrate(stored);
          if(state.tempMods)state.tempMods.rolls=0;
          save();
          return;
        }
      }
      if(!raw && STORAGE_KEY === 'duodecima_universal_stage4_v24'){for(const k of LEGACY_KEYS){raw=safeStorage.getItem(k);if(raw)break}}
      if(!raw)return;
      state=migrate(JSON.parse(raw));if(state.tempMods)state.tempMods.rolls=0;save();
    }catch(e){console.warn(e)}
  }
  function syncCurrentCaps(){
    const fortunaMonth=currentMonthKey();
    if(state.fortunaBlessing&&state.fortunaBlessingMonth&&state.fortunaBlessingMonth!==fortunaMonth){state.fortunaBlessing=false;state.fortunaBlessingMonth='';}
    else if(state.fortunaBlessing&&!state.fortunaBlessingMonth)state.fortunaBlessingMonth=fortunaMonth;
    const h=hpMax(),e=energyMax();
    if(state.currentHp==null)state.currentHp=h;else state.currentHp=clamp(Number(state.currentHp)||0,0,h);
    if(state.currentEnergy==null)state.currentEnergy=e;else state.currentEnergy=clamp(Number(state.currentEnergy)||0,0,e);
    state.currentSanity=clamp(Number(state.currentSanity ?? 100),0,100);
    state.resourceValues=state.resourceValues||{};
    for(const r of divineResources())setResourceValue(r,resourceValue(r));
    const legacy=hudResources()[0];state.resourceCurrent=legacy?resourceValue(legacy):0;
    state.targetResources=state.targetResources||{};
    for(const r of targetResources())for(const t of (state.targetResources[resourceKey(r)]||[]))t.current=clamp(Number(t.current)||0,0,resourceMaxFor(r));
    (state.familiars?.entries||[]).forEach(f=>{const mx=familiarHpMax(f);if(f.currentHp==null)f.currentHp=mx;else f.currentHp=clamp(Number(f.currentHp)||0,0,mx)});
  }

  function setHp(next,{countReturn=true}={}){
    const old=Number(state.currentHp)||0;
    if(state.death.dead&&next>0){notify('O personagem está marcado como morto. Use “Intervenção narrativa” para restaurá-lo.');return;}
    state.currentHp=clamp(Number(next)||0,0,hpMax());
    if(old>0&&state.currentHp===0){state.death.successes=0;state.death.failures=0;state.death.stable=false;state.death.dead=false;state.death.atZero=true;state.death.lastRoll=null;}
    if(old===0&&state.currentHp>0&&state.death.atZero){if(countReturn)state.death.returnCount=(state.death.returnCount||0)+1;state.death.successes=0;state.death.failures=0;state.death.stable=false;state.death.dead=false;state.death.atZero=false;state.death.lastRoll=null;}
  }
  function setEnergy(next){state.currentEnergy=clamp(Number(next)||0,0,energyMax())}
  function setSanity(next){state.currentSanity=clamp(Number(next)||0,0,100)}

  function secondaryGod(){return isMortal()?null:godById(state.lineage?.secondaryGodId)}
  function eligibleLegacyGods(){return isMortal()?[]:gods.filter(g=>g.id!==state.godId&&!isTriumvir(g.id))}
  function resetLineage(type='normal'){state.lineage=defaultLineage();state.lineage.type=type;if(type!=='normal'&&eligibleLegacyGods()[0])state.lineage.secondaryGodId=eligibleLegacyGods()[0].id;if(type==='direct')state.lineage.structureGodId=state.godId;if(type==='compound')initializeDirectSelections()}
  function initializeDirectSelections(){const a=baseAbilitySet(state.godId),b=baseAbilitySet(state.lineage?.secondaryGodId);if(a)state.lineage.directPrimaryPassives=a.passives.slice(0,4).map(x=>x.id);if(b)state.lineage.directSecondaryPassives=b.passives.slice(0,3).map(x=>x.id)}
  function effectiveAbilitySet(){
    if(isMortal())return {passives:[],actives:[]};
    const main=baseAbilitySet(state.godId);if(!main)return null;
    const type=state.lineage?.type||'normal';if(type==='normal'||isTriumvir(state.godId))return {passives:main.passives.map(a=>({...a,sourceGodId:state.godId})),actives:main.actives.map(a=>({...a,sourceGodId:state.godId}))};
    const sid=state.lineage?.secondaryGodId,sub=baseAbilitySet(sid);if(!sub)return {passives:main.passives.map(a=>({...a,sourceGodId:state.godId})),actives:main.actives.map(a=>({...a,sourceGodId:state.godId}))};
    if(type==='direct'){
      const passives=main.passives.map(a=>({...a,sourceGodId:state.godId}));
      (state.lineage.compoundPassiveReplacements||[]).slice(0,3).forEach(r=>{const idx=Number(r.primaryIndex),rep=sub.passives.find(x=>x.id===r.secondaryId);if(Number.isInteger(idx)&&idx>=0&&idx<passives.length&&rep)passives[idx]={...rep,sourceGodId:sid,legacyFrom:sid}});
      const actives=main.actives.map(a=>({...a,sourceGodId:state.godId}));
      (state.lineage.compoundActiveReplacements||[]).slice(0,2).forEach(r=>{
        const idx=Number(r.primaryIndex),target=main.actives[idx],rep=sub.actives.find(x=>x.id===r.secondaryId);
        if(Number.isInteger(idx)&&idx>=0&&idx<5&&target&&rep&&Number(rep.level)<=Number(target.level)){
          // A habilidade herdada ocupa a vaga mecânica da ativa substituída.
          // Conteúdo/origem vêm do Legado; nível, slot e custo vêm da vaga principal.
          actives[idx]={
            ...rep,
            sourceGodId:sid,
            legacyFrom:sid,
            legacyOriginalLevel:rep.level,
            legacyOriginalSlot:rep.slot,
            legacyOriginalCost:rep.cost,
            legacyReplacedAbilityId:target.id,
            level:target.level,
            slot:target.slot,
            cost:target.cost
          };
        }
      });
      return {passives,actives};
    }
    if(type==='compound'){
      const pa=new Set(state.lineage.directPrimaryPassives||[]),pb=new Set(state.lineage.directSecondaryPassives||[]);
      return {passives:[...main.passives.filter(a=>pa.has(a.id)).map(a=>({...a,sourceGodId:state.godId})),...sub.passives.filter(a=>pb.has(a.id)).map(a=>({...a,sourceGodId:sid}))],actives:[...main.actives.slice(0,5).map(a=>({...a,sourceGodId:state.godId})),...sub.actives.slice(0,5).map(a=>({...a,sourceGodId:sid}))]};
    }
    return main;
  }
  function attrName(k){return ATTRS.find(a=>a[0]===k)?.[2]||k}
  function bonusText(g){const xs=ATTRS.filter(a=>g.bonuses?.[a[0]]).map(a=>`+${g.bonuses[a[0]]} ${a[1]}`),sk=Object.entries(g.skillBonuses||{}).map(([n,v])=>`+${v} em ${n}`);return [...xs,...sk].join(' · ')||'—'}
  function groupedGodOptions(selectedId=state.godId,list=gods){
    const groups={};list.forEach(g=>(groups[groupOf(g)]??=[]).push(g));
    const ordered=[...GROUP_ORDER,...Object.keys(groups).filter(x=>!GROUP_ORDER.includes(x))];
    return ordered.filter(group=>groups[group]?.length).map(group=>`<optgroup label="${GROUP_LABEL[group]||group}">${groups[group].map(g=>`<option value="${g.id}" ${selectedId===g.id?'selected':''}>${g.name}</option>`).join('')}</optgroup>`).join('');
  }
  function attrCard(k,abbr,label,creation=false){
    const divine=isMortal()?0:Math.max(0,Number(god()?.bonuses?.[k])||0),lvl=Math.max(0,Number(state.levelAttributes[k])||0),base=Math.max(0,Number(state.baseAttributes[k])||0),tal=Math.max(0,talentAttributeBonus(k)),raw=base+lvl+tal+divine,capped=Math.min(CORE_ATTR_MAX,raw),extra=attributeExtraBonus(k),sacrifice=magicSacrifice(k),total=capped+extra-sacrifice,pen=sanityAttrPenalty(k),eff=total+pen,overflow=Math.max(0,raw-CORE_ATTR_MAX),incDisabled=raw>=CORE_ATTR_MAX||(!state.isCreated&&sum(state.baseAttributes)>=creationPointLimit());
    return `<div class="attr"><div class="attr-name">${abbr} · ${label}</div><div class="attr-total">${total}</div><div class="attr-break">base ${base} · nível +${lvl}${tal?` · talento +${tal}`:''} ${!isMortal()?` · divino +${divine}`:''}${extra?` · extra +${extra}`:''}${sacrifice?` · magia −${sacrifice}`:''}${overflow?` · excedente padrão ${overflow} ignorado pelo limite ${CORE_ATTR_MAX}`:''}${pen?` · penalidade de sanidade ${pen} (efetivo ${eff})`:''}</div>${creation?`<div class="stepper"><button data-base-dec="${k}">−</button><span class="base">${base}</span><button data-base-inc="${k}" ${incDisabled?'disabled':''}>+</button></div>`:''}</div>`;
  }

  function renderCreationLineage(){
    if(isTriumvir(state.godId))return `<div class="legacy-creation-box"><p class="eyebrow">LINHAGEM</p><div class="notice">${primaryGod().name} é um Triúnviro. Triúnviros usam o kit próprio e não participam da mistura por Legado.</div></div>`;
    const type=state.lineage?.type||'normal',eligible=eligibleLegacyGods(),sub=secondaryGod();
    const directStructure=state.lineage.structureGodId||state.godId;
    const normalRule=lineageRules.normal||{},compoundRule=lineageRules.compound||{},directRule=lineageRules.direct||{};
    return `<div class="legacy-creation-box">
      <div class="section-title"><div><p class="eyebrow">LINHAGEM</p><h3>Origem divina do personagem</h3></div>${type!=='normal'?'<span class="pill good">2 origens</span>':'<span class="pill">1 origem</span>'}</div>
      <div class="lineage-definition-grid">
        <div class="subcard lineage-definition ${type==='compound'?'selected':''}"><span class="label">${esc(compoundRule.formula||'LEGADO + LEGADO')}</span><b>${esc(compoundRule.label||'Legado Composto')}</b><p>${esc(compoundRule.description||'É filho de semideuses e carrega duas heranças divinas próximas.')}</p></div>
        <div class="subcard lineage-definition ${type==='direct'?'selected':''}"><span class="label">${esc(directRule.formula||'DEUS + LEGADO')}</span><b>${esc(directRule.label||'Legado Direto')}</b><p>${esc(directRule.description||'É filho direto de um deus, mas também carrega uma herança divina secundária.')}</p></div>
      </div>
      <div class="grid two">
        <label><span class="label">Tipo de linhagem</span><select id="creationLineageType"><option value="normal" ${type==='normal'?'selected':''}>Prole direta · um deus</option><option value="compound" ${type==='compound'?'selected':''}>LEGADO + LEGADO · Legado Composto</option><option value="direct" ${type==='direct'?'selected':''}>DEUS + LEGADO · Legado Direto</option></select></label>
        ${type!=='normal'?`<label><span class="label">Segunda origem divina</span><select id="creationSecondaryGod">${groupedGodOptions(state.lineage.secondaryGodId,eligible)}</select></label>`:`<div class="subcard compact"><b>${esc(normalRule.label||'Sem Legado')}</b><br><span class="muted">${esc(normalRule.description||'A ficha usa somente o kit da divindade principal.')}</span></div>`}
      </div>
      ${type!=='normal'&&sub?`<div class="legacy-pair-preview"><div><span class="label">Origem principal</span><b>${primaryGod().name}</b><small>${GROUP_LABEL[groupOf(primaryGod())]||groupOf(primaryGod())}</small></div><span class="legacy-plus">+</span><div><span class="label">Segunda origem</span><b>${sub.name}</b><small>${GROUP_LABEL[groupOf(sub)]||groupOf(sub)}</small></div></div>`:''}
      ${type==='direct'?`<div class="notice"><b>DEUS + LEGADO · Legado Direto:</b> ${esc(directRule.description||'É filho direto de um deus, mas também carrega uma herança divina secundária.')} Mantém o kit do deus principal e, na <b>Configuração de Legado</b>, pode substituir até 3 passivas e até 2 das cinco primeiras ativas pelas da segunda origem. HP inicial, atributos e perícia inicial seguem o deus principal.</div>`:''}
      ${type==='compound'&&sub?`<div class="notice"><b>LEGADO + LEGADO · Legado Composto:</b> ${esc(compoundRule.description||'É filho de semideuses e carrega duas heranças divinas próximas.')} A ficha usa 4 passivas de uma origem + 3 da outra e as cinco primeiras ativas dos dois kits; nenhuma habilidade 6+ entra. Para a criação, usa o menor HP inicial entre as duas origens e permite escolher um bônus de +2, um de +1 e uma perícia inicial entre ambas.</div>`:''}
    </div>`;
  }
  function canFinishCreation(){
    if(sum(state.baseAttributes)!==creationPointLimit()||state.initialSkills.length!==initialSkillLimit())return false;
    if(isMortal())return !!state.originSkillChoice;
    const g=god(),type=state.lineage?.type||'normal',sub=secondaryGod();
    const lineageOk=type==='normal'||(!isTriumvir(state.godId)&&!!sub&&sub.id!==state.godId);
    return lineageOk&&(!g.skillChoice?.length||!!state.divineSkillChoice);
  }
  function renderCreation(){
    const g=god(),spent=sum(state.baseAttributes),left=creationPointLimit()-spent,isMort=isMortal();
    const granted=isMort?(state.originSkillChoice?[state.originSkillChoice]:[]):g.grantedSkills||[];
    const customGranted=granted.filter(s=>!skills.some(x=>x.name===s));
    const sourceClass=!isMort&&g.source.startsWith('Atualizado')?'good':!isMort&&g.source.startsWith('Provisório')?'warn':'';
    const freeSkillLabel=isMort?'origem':'divina';
    const finishHelp=isMort
      ?`Para concluir: distribua exatamente ${creationPointLimit()} pontos, escolha 1 perícia de origem e ${initialSkillLimit()} perícias por INT.`
      :`Para concluir: distribua exatamente ${creationPointLimit()} pontos, escolha ${initialSkillLimit()} perícias por INT e preencha a escolha divina quando o kit exigir.`;
    creationView.innerHTML=`
      <article class="card stack">
        <div class="section-title"><div><p class="eyebrow">1 · IDENTIDADE & ORIGEM</p><h2>Criação</h2></div><span class="pill ${sourceClass}">${isMort?'Mortal da Névoa':g.source}</span></div>
        <div class="grid two"><label><span class="label">Personagem</span><input id="nameInput" value="${esc(state.name)}" placeholder="Nome do personagem"></label><label><span class="label">Player</span><input id="playerInput" value="${esc(state.player)}" placeholder="Nome do player"></label></div>
        <label><span class="label">Origem do personagem</span><select id="originType"><option value="divine" ${!isMort?'selected':''}>Prole Divina</option><option value="mortal" ${isMort?'selected':''}>Mortal da Névoa</option></select></label>
        ${isMort
          ?`<div class="mortal-creation-box">
              <div class="subcard compact"><div class="row between"><strong>Mortal da Névoa</strong><span class="pill">MORTAL</span></div><p class="muted">Sem ascendência divina, sem poderes divinos e sem Energia natural.</p><p><b>HP:</b> 10 + CON · <b>por 10 níveis:</b> +3 + CON</p><p><b>Magia:</b> se despertar, recebe +15 EN a cada 10 níveis; cada ponto físico sacrificado ainda concede +${magicRules.sacrificeEnergyEach||25} EN.</p></div>
              <label><span class="label">Perícia de origem · gratuita</span><select id="originSkillChoice"><option value="">Escolha qualquer perícia…</option>${skills.map(s=>`<option value="${esc(s.name)}" ${state.originSkillChoice===s.name?'selected':''}>${esc(s.name)} · ${attrAbbr(s.attr)}</option>`).join('')}</select></label>
              <div class="notice">A perícia de origem não consome as escolhas de <b>2 + INT</b>. Mortais não recebem bônus divinos de atributos nem acesso a Legado.</div>
            </div>`
          :`<label><span class="label">Divindade principal / primeira origem</span><select id="godSelect">${groupedGodOptions()}</select></label>${renderCreationLineage()}
            <div class="subcard compact"><div class="row between"><strong>${g.name}${state.lineage?.type==='direct'?' · kit estrutural':''}</strong><span class="pill">${GROUP_LABEL[groupOf(g)]||groupOf(g)}</span></div><p class="muted">Conjuração: <b>${attrName(g.casting)}</b> · HP: <b>${g.hpBase} + CON</b> · por 10 níveis: <b>+${g.hpPerDecade} + CON</b></p><p><span class="label">Bônus divinos</span>${bonusText(g)}</p>${granted.length?`<p><span class="label">Perícia(s) divina(s)</span>${granted.join(', ')}</p>`:''}${g.skillChoice?.length?`<label><span class="label">Escolha divina (não gasta escolhas por Inteligência)</span><select id="divineSkillChoice"><option value="">Selecione…</option>${g.skillChoice.map(s=>`<option ${state.divineSkillChoice===s?'selected':''}>${s}</option>`).join('')}</select></label>`:''}${customGranted.length?`<div class="notice">Atenção: ${customGranted.join(', ')} não existe na lista-base atual de perícias. Mantive como veio da fonte.</div>`:''}${(g.notes||[]).map(n=>`<div class="notice">${n}</div>`).join('')}</div>`}
        ${!isMort?`<div class="subcard rebento-successor-creation"><label class="rebento-toggle-line"><span><b>Sucessor de Rebento</b><small>9 pontos iniciais e +25 de Energia máxima permanente.</small></span><input id="rebentoSuccessorToggle" type="checkbox" ${state.roma?.successorOfRebento?'checked':''}></label></div>`:''}<div><div class="row between"><span class="label">${creationPointLimit()} pontos de atributos</span><b>${left} restante(s)</b></div><div class="progress"><i style="width:${clamp(spent/Math.max(1,creationPointLimit())*100,0,100)}%"></i></div></div>
        <div class="attrs">${ATTRS.map(a=>attrCard(...a,true)).join('')}</div><p class="dev-note">O limite normal é ${CORE_ATTR_MAX} considerando pontos da criação, progressão e talentos comuns${isMort?'.':' e bônus divinos.'} Só efeitos que digam explicitamente ultrapassar o limite podem levar o atributo acima de ${CORE_ATTR_MAX}.</p>
      </article>
      <aside class="card stack"><div><p class="eyebrow">2 · PERÍCIAS INICIAIS</p><h2>Escolhas por Inteligência</h2><p class="muted">A ficha usa <b>2 + INT inicial</b>. A perícia ${isMort?'de origem':'divina'} não consome essas escolhas.</p></div><div class="row between"><span class="pill">Limite: ${initialSkillLimit()}</span><span class="pill">Escolhidas: ${state.initialSkills.length}</span></div><div class="skills">${skills.map(s=>{const free=divineGranted().includes(s.name),checked=state.initialSkills.includes(s.name),disabled=free||(!checked&&state.initialSkills.length>=initialSkillLimit());return `<label class="skill-check ${disabled?'disabled':''}"><input type="checkbox" data-skill="${esc(s.name)}" ${checked?'checked':''} ${disabled?'disabled':''}><span>${s.name}<small class="muted"> · ${attrAbbr(s.attr)}${free?` · ${freeSkillLabel}`:''}</small></span></label>`}).join('')}</div><button id="finishBtn" class="primary" ${canFinishCreation()?'':'disabled'}>Criar ficha de teste</button>${!canFinishCreation()?`<p class="notice">${finishHelp}</p>`:''}</aside>`;
    bindCreation();
  }
  function bindCreation(){
    const successorToggle=byId('rebentoSuccessorToggle');if(successorToggle)successorToggle.onchange=e=>{const selected=e.target.checked;if(!selected&&sum(state.baseAttributes)>CORE_ATTR_START){e.target.checked=true;notify('Distribua no máximo 8 pontos de atributos para desativar Sucessor. Use os botões −; nenhum reset é necessário.');return;}state.roma=state.roma||{};state.roma.successorOfRebento=selected;state.currentEnergy=null;syncCurrentCaps();save();renderCreation()};
    byId('nameInput').oninput=e=>{state.name=e.target.value;save()};byId('playerInput').oninput=e=>{state.player=e.target.value;save()};
    const origin=byId('originType');if(origin)origin.onchange=e=>{
      state.originType=e.target.value==='mortal'?'mortal':'divine';
      state.currentHp=null;state.currentEnergy=null;state.initialSkills=[];state.resourceCurrent=0;state.resourceValues={};state.targetResources={};state.abilityChoices={};state.choiceDetails={};state.abilityUses={};
      if(isMortal()){state.divineSkillChoice='';resetLineage('normal')}else state.originSkillChoice='';
      syncCurrentCaps();save();renderCreation();
    };
    const mortalSkill=byId('originSkillChoice');if(mortalSkill)mortalSkill.onchange=e=>{state.originSkillChoice=e.target.value;state.initialSkills=state.initialSkills.filter(s=>s!==e.target.value);save();renderCreation()};
    const godSelect=byId('godSelect');if(godSelect)godSelect.onchange=e=>{state.godId=e.target.value;state.divineSkillChoice='';state.initialSkills=[];state.resourceCurrent=0;state.resourceValues={};state.targetResources={};state.abilityChoices={};state.choiceDetails={};state.abilityUses={};if(isTriumvir(state.godId))resetLineage('normal');else if(state.lineage?.type!=='normal'&&state.lineage.secondaryGodId===state.godId)resetLineage(state.lineage.type);else if(state.lineage?.type==='direct')state.lineage.structureGodId=state.godId;save();renderCreation()};
    const lineageType=byId('creationLineageType');if(lineageType)lineageType.onchange=e=>{const type=e.target.value;if(type!=='normal'&&isTriumvir(state.godId)){notify('Triúnviros não participam da mistura de kits por Legado.');resetLineage('normal')}else resetLineage(type);state.divineSkillChoice='';state.initialSkills=[];save();renderCreation()};
    const lineageSecondary=byId('creationSecondaryGod');if(lineageSecondary)lineageSecondary.onchange=e=>{state.lineage.secondaryGodId=e.target.value;if(state.lineage.type==='direct')state.lineage.structureGodId=state.godId;if(state.lineage.type==='compound')initializeDirectSelections();state.divineSkillChoice='';state.initialSkills=[];save();renderCreation()};
    const d=byId('divineSkillChoice');if(d)d.onchange=e=>{state.divineSkillChoice=e.target.value;state.initialSkills=state.initialSkills.filter(s=>s!==e.target.value);save();renderCreation()};
    document.querySelectorAll('[data-base-inc]').forEach(b=>b.onclick=()=>changeBase(b.dataset.baseInc,1));document.querySelectorAll('[data-base-dec]').forEach(b=>b.onclick=()=>changeBase(b.dataset.baseDec,-1));document.querySelectorAll('[data-skill]').forEach(c=>c.onchange=()=>toggleInitialSkill(c.dataset.skill,c.checked));byId('finishBtn').onclick=finishCreation;
  }
  function changeBase(k,delta){const cur=state.baseAttributes[k]||0;if(delta>0&&ordinaryAttrRaw(k)>=CORE_ATTR_MAX)return;if(delta>0&&!state.isCreated&&sum(state.baseAttributes)>=creationPointLimit())return;if(delta<0&&cur<=0)return;state.baseAttributes[k]=cur+delta;const limit=initialSkillLimit();if(state.initialSkills.length>limit)state.initialSkills=state.initialSkills.slice(0,limit);syncCurrentCaps();save();state.isCreated?renderSheet():renderCreation()}
  function toggleInitialSkill(name,on){if(!canUseInitialSkill(name))return;if(on&&!state.initialSkills.includes(name)&&state.initialSkills.length<initialSkillLimit())state.initialSkills.push(name);if(!on)state.initialSkills=state.initialSkills.filter(s=>s!==name);save();renderCreation()}
  function finishCreation(){if(!canFinishCreation())return;state.isCreated=true;state.createdAt=state.createdAt||new Date().toISOString();syncCurrentCaps();save();render();notify('Ficha criada.')}

  function renderTabs(){
    const tabs=[['status','Visão geral'],['combat','Combate & Poderes'],['inventory','Inventário'],['familiars','Familiares'],['roma','Roma'],['magic','Magia'],['history','História'],['notes','Notas']];
    return `<nav class="sheet-tabs" data-theme-component="tabs" aria-label="Seções da ficha"><button class="sheet-tab-edge sheet-tab-edge--left" type="button" data-tab-scroll="-1" aria-label="Mostrar abas anteriores">‹</button><div class="sheet-tab-scroll">${tabs.map(([id,label],idx)=>`<button type="button" data-tab="${id}" data-theme-tab="${id}" aria-current="${state.activeTab===id?'page':'false'}" class="${state.activeTab===id?'active':''}"><span>${String(idx+1).padStart(2,'0')}</span>${label}</button>`).join('')}</div><button class="sheet-tab-edge sheet-tab-edge--right" type="button" data-tab-scroll="1" aria-label="Mostrar próximas abas">›</button><button class="sheet-global-search-trigger" type="button" data-global-search aria-label="Busca rápida na ficha" title="Busca rápida · Ctrl + K"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10.8" cy="10.8" r="6.6"></circle><path d="m16 16 5 5"></path></svg></button></nav>`;
  }
  function resourceAdjustBox(kind,label,current,max,quick,context='status',showBand=false){
    const inputId=`${context}-${kind}Manual`;
    const quickButtons=quick.map(v=>`<button type="button" data-${kind}="${v}">${Number(v)>0?'+':''}${v}</button>`).join('');
    const full=kind==='en'?'<button type="button" data-en-full="1">Máx.</button>':'';
    const band=showBand&&kind==='san'?sanityBand():null;
    const ratio=max?clamp((Number(current)||0)/Number(max)*100,0,100):0;
    return `<div class="resource-chip resource-${kind}" ${themeResourceAttrs(kind)} data-theme-frame="resource"><div class="row between"><span>${themeIconSlot(kind)}<span class="theme-resource-label">${label}</span></span><strong>${current}/${max}</strong></div><div class="resource-meter"><i style="width:${ratio}%"></i></div><div class="mini-actions">${quickButtons}${full}</div><div class="resource-manual"><input id="${inputId}" data-resource-manual-input="${kind}" type="number" step="1" placeholder="Ex.: -37 ou 20"><button type="button" data-manual-resource="${kind}" data-manual-input="${inputId}">Aplicar</button></div>${band?`<div class="status-line ${band.cls}"><b>${band.name}</b><span>${band.text}</span></div>`:''}</div>`;
  }
  function renderDivineResourceCore(r,context='status'){
    const current=resourceValue(r),max=resourceMaxFor(r),ratio=max?clamp(current/max*100,0,100):0,key=resourceKey(r),inputId=`${context}-divine-${String(r.id).replace(/[^a-z0-9_-]/gi,'-')}`;
    const scopeLabel=r.scope==='collective'?'COLETIVO':r.scope==='personal'?'PESSOAL':'RECURSO';
    return `<div class="core-stat core-resource divine-resource-card" ${themeResourceAttrs('divine',r.id||'',key)} data-resource-scope="${esc(r.scope||'personal')}" data-theme-frame="resource"><div class="core-stat-label">${themeIconSlot('divine')}<span class="theme-resource-label">${esc(r.name)}</span> <small>${scopeLabel}</small></div><div class="core-stat-value">${current}<small>/${max}</small></div><div class="core-stat-meter"><i style="width:${ratio}%"></i></div>${r.thresholds?.length?`<div class="core-stat-caption">limiares ${r.thresholds.join(' · ')}</div>`:''}<div class="core-stat-adjust"><input id="${inputId}" data-divine-resource-input="${esc(key)}" type="number" step="1" placeholder="+/−"><button type="button" data-divine-resource-apply="${esc(key)}" data-manual-input="${inputId}" title="Aplicar">↵</button></div></div>`;
  }
  function renderResourceDock(){
    const band=sanityBand(),hasEnergy=energyMax()>0;
    const core=(kind,label,current,max,extra='')=>{const inputId=`status-${kind}Manual`,ratio=max?clamp((Number(current)||0)/Number(max)*100,0,100):0;return `<div class="core-stat core-${kind}" ${themeResourceAttrs(kind)} data-theme-frame="resource"><div class="core-stat-label">${themeIconSlot(kind)}<span class="theme-resource-label">${label}</span></div><div class="core-stat-value">${current}<small>/${max}</small></div><div class="core-stat-meter"><i style="width:${ratio}%"></i></div>${extra}<div class="core-stat-adjust"><input id="${inputId}" data-resource-manual-input="${kind}" type="number" step="1" placeholder="+/−"><button type="button" data-manual-resource="${kind}" data-manual-input="${inputId}" title="Aplicar">↵</button></div></div>`};
    const noEnergy=`<div class="core-stat core-en mortal-no-energy" ${themeResourceAttrs('en')} data-theme-frame="resource"><div class="core-stat-label">${themeIconSlot('en')}<span class="theme-resource-label">Energia</span></div><div class="core-stat-value">—</div><div class="core-stat-caption">sem reserva de EN</div></div>`;
    return `<section class="status-core-strip" data-theme-component="resource-strip">
      ${core('hp','HP',state.currentHp,hpMax())}
      ${core('san','Sanidade',state.currentSanity,100,`<div class="core-stat-caption">${band.name}</div>`)}
      <div class="core-stat core-defense" ${themeResourceAttrs('defense')} data-theme-frame="resource"><div class="core-stat-label">${themeIconSlot('defense')}<span class="theme-resource-label">Defesa</span></div><div class="core-stat-value">${signed(defenseBonus())}</div><div class="core-stat-caption">1d20 ${signed(defenseBonus())}</div><div class="core-stat-caption muted-mini">DES + equipamento</div></div>
      ${hasEnergy?core('en','Energia',state.currentEnergy,energyMax()):noEnergy}
      ${hudResources().map(r=>renderDivineResourceCore(r,'status')).join('')}
      <div class="core-stat core-cast" ${themeResourceAttrs('cast')} data-theme-frame="resource"><div class="core-stat-label">${themeIconSlot('cast')}<span class="theme-resource-label">Conjuração</span></div><div class="core-stat-value">${hasSheetCasting()?signed(castAttack()):'—'}</div><div class="core-stat-caption">${hasSheetCasting()?`DT ${castDT()} · ${attrName(sheetCastingAttr())}`:'sem conjuração'}</div></div>
    </section>`;
  }
  function renderCombatResourceDock(){
    const g=god(),fDef=fixedDefense(),hasEnergy=energyMax()>0;
    const mini=(kind,label,current,max)=>{const inputId=`combat-${kind}Manual`,ratio=max?clamp((Number(current)||0)/Number(max)*100,0,100):0;return `<div class="combat-resource-chip resource-${kind}" ${themeResourceAttrs(kind)} data-theme-frame="resource"><span>${themeIconSlot(kind)}<span class="theme-resource-label">${label}</span></span><strong>${current}<small>/${max}</small></strong><div class="combat-mini-meter"><i style="width:${ratio}%"></i></div><div class="combat-resource-adjust"><input id="${inputId}" data-resource-manual-input="${kind}" type="number" step="1" placeholder="+/−"><button type="button" data-manual-resource="${kind}" data-manual-input="${inputId}" title="Aplicar">↵</button></div></div>`};
    const divine=r=>{const current=resourceValue(r),max=resourceMaxFor(r),ratio=max?clamp(current/max*100,0,100):0,key=resourceKey(r),inputId=`combat-divine-${String(r.id).replace(/[^a-z0-9_-]/gi,'-')}`;return `<div class="combat-resource-chip resource-divine" ${themeResourceAttrs('divine',r.id||'',key)} data-theme-frame="resource"><span>${themeIconSlot('divine')}<span class="theme-resource-label">${esc(r.name)}</span> ${r.scope==='collective'?'<em>COLETIVO</em>':''}</span><strong>${current}<small>/${max}</small></strong><div class="combat-mini-meter"><i style="width:${ratio}%"></i></div><div class="combat-resource-adjust"><input id="${inputId}" data-divine-resource-input="${esc(key)}" type="number" step="1" placeholder="+/−"><button type="button" data-divine-resource-apply="${esc(key)}" data-manual-input="${inputId}">↵</button></div></div>`};
    const readOnly=(kind,label,value,caption='')=>{const resourceKind=kind==='dock-defense'?'defense':kind==='dock-dt'?'dt':kind;return `<div class="combat-resource-chip combat-readonly ${kind}" ${themeResourceAttrs(resourceKind)} data-theme-frame="resource"><span>${themeIconSlot(resourceKind)}<span class="theme-resource-label">${label}</span></span><strong>${value}</strong>${caption?`<small>${caption}</small>`:''}</div>`};
    return `<section class="combat-resource-dock" data-theme-component="combat-resource-dock" aria-label="Recursos de combate">
      ${mini('hp','HP',state.currentHp,hpMax())}
      ${hasEnergy?mini('en','Energia',state.currentEnergy,energyMax()):`<div class="combat-resource-chip resource-en combat-readonly mortal-no-energy" ${themeResourceAttrs('en')} data-theme-frame="resource"><span>${themeIconSlot('en')}<span class="theme-resource-label">Energia</span></span><strong>—</strong><small>sem reserva de EN</small></div>`}
      ${mini('san','Sanidade',state.currentSanity,100)}
      ${hudResources().map(divine).join('')}
      ${readOnly('dock-defense','Defesa',fDef!==null?fDef:signed(defenseBonus()),Number(state.tempMods?.defense)?`ajuste manual ${signed(state.tempMods.defense)}`:'valor atual')}
      ${readOnly('dock-dt','DT',castDtText(),hasSheetCasting()?`${attrName(sheetCastingAttr())} · ataque ${signed(castAttack())}`:'sem conjuração')}
    </section>`;
  }
  function renderResourceSummaryPanel(){
    const g=god(),band=sanityBand(),energy=energyBand();
    return `<article class="card resource-summary-card"><p class="eyebrow">FOCO DO SISTEMA</p><h2>Combate rápido</h2><div class="resource-summary-grid">
      <div class="stat compact-stat" ${themeResourceAttrs('hp')} data-theme-frame="resource"><span>${themeIconSlot('hp')}<span class="theme-resource-label">HP</span></span><strong>${state.currentHp}/${hpMax()}</strong><small>${Math.round((state.currentHp/Math.max(1,hpMax()))*100)}%</small></div>
      <div class="stat compact-stat" ${themeResourceAttrs('en')} data-theme-frame="resource"><span>${themeIconSlot('en')}<span class="theme-resource-label">Energia</span></span><strong>${energyValueText()}</strong><small>${energy.name}</small></div>
      <div class="stat compact-stat" ${themeResourceAttrs('san')} data-theme-frame="resource"><span>${themeIconSlot('san')}<span class="theme-resource-label">Sanidade</span></span><strong>${state.currentSanity}/100</strong><small>${band.name}</small></div>
      <div class="stat compact-stat" ${themeResourceAttrs('defense')} data-theme-frame="resource"><span>${themeIconSlot('defense')}<span class="theme-resource-label">Defesa base</span></span><strong>${signed(defenseBonus())}</strong><small>DES + armadura + escudo</small></div>
      <div class="stat compact-stat" ${themeResourceAttrs('cast')} data-theme-frame="resource"><span>${themeIconSlot('cast')}<span class="theme-resource-label">Conjuração</span></span><strong>${hasSheetCasting()?signed(castAttack()):'—'}</strong><small>${hasSheetCasting()?`DT ${castDT()} · ${attrName(sheetCastingAttr())}`:'sem conjuração'}</small></div>
      ${hudResources().map(r=>{const key=resourceKey(r);return `<div class="stat compact-stat" ${themeResourceAttrs('divine',r.id||'',key)} data-theme-frame="resource"><span>${themeIconSlot('divine')}<span class="theme-resource-label">${esc(r.name)}</span></span><strong>${resourceValue(r)}/${resourceMaxFor(r)}</strong><small>${r.scope==='collective'?'coletivo':'pessoal'}</small></div>`}).join('')}
    </div><div class="subcard compact" style="margin-top:12px"><b>Estado mental:</b> ${band.name}. ${band.text}</div></article>`;
  }
  function renderCompactActiveConditions(){
    const active=(state.conditions||[]).map(name=>conditionData(name)).filter(Boolean);
    const available=system.conditions.filter(c=>!activeCondition(c.name));
    return `<article class="card compact-conditions-card" data-theme-component="conditions" data-theme-frame="section"><div class="section-title"><div><p class="eyebrow">CONDIÇÕES</p><h3>Em evidência</h3></div><span class="pill">${active.length} ativa(s)</span></div><div class="row condition-adder"><select id="conditionSelect"><option value="">Adicionar condição…</option>${available.map(c=>`<option value="${c.name}">${c.name}</option>`).join('')}</select><button id="addConditionBtn" type="button">Adicionar</button></div><div class="active-condition-list">${active.length?active.map(c=>`<div class="active-condition-item"><div><b>${c.name}</b><small>${c.mechanic}</small></div><button type="button" data-remove-condition="${c.name}" class="danger">Remover</button></div>`).join(''):'<div class="notice">Nenhuma condição ativa.</div>'}</div></article>`;
  }

  function familiarTypeRule(type){if(type==='narrativo')return {name:'Narrativo',hpBase:0,hpPerTen:0,attributePoints:0,skillCount:0};if(type==='companion')return {name:'Companion',hpBase:0,hpPerTen:0,attributePoints:5,skillCount:2};return familiarRules.types?.[type]||familiarRules.types?.auxiliar||{name:'Auxiliar',hpBase:15,hpPerTen:5,attributePoints:5,skillCount:1}}
  function familiarHpMax(f){if(f?.type==='narrativo')return 0;if(f?.type==='companion'){const cap=Math.max(1,Math.floor(hpMax()/2));return f.companionHpMax==null?cap:clamp(Math.floor(Number(f.companionHpMax)||1),1,cap)}const rule=familiarTypeRule(f?.type);if(rule.legendary)return Math.max(1,Number(f?.legendaryHpMax)||1);return Number(rule.hpBase||0)+Math.floor(state.level/10)*Number(rule.hpPerTen||0)}
  function familiarAttrSpent(f){return sum(f?.attributes||{})}
  function familiarSkillLimit(f){return f?.type==='companion'?clamp(Math.floor(Number(f.companionSkillCount)||0),0,26):Number(familiarTypeRule(f?.type)?.skillCount||0)}
  function familiarActiveCommons(){return (state.familiars?.entries||[]).filter(f=>f.active&&f.type!=='lendario'&&f.type!=='companion'&&f.type!=='narrativo')}
  function familiarActiveLegendaries(){return (state.familiars?.entries||[]).filter(f=>f.active&&f.type==='lendario')}
  function mountRouteOk(f){return !!f?.knownVip||fameTotal()>=50}
  function mountEligible(f){return mountRouteOk(f)&&!!f?.staffApproved}
  function canActivateFamiliar(f){
    if(f.type==='lendario'||f.type==='companion'||f.type==='narrativo')return true;
    const current=familiarActiveCommons().filter(x=>x.id!==f.id);
    if(current.length>=2)return false;
    if(current.length===1&&f.type==='auxiliar'&&current[0].type==='auxiliar')return false;
    return true;
  }
  function validationIssues(){
    const issues=[];
    const add=(level,text)=>issues.push({level,text});
    if(!isMortal()&&!godById(state.godId))add('error','Deus principal não encontrado no banco de dados.');
    if(sum(state.baseAttributes)!==8)add(state.isCreated?'warn':'error',`Atributos-base somam ${sum(state.baseAttributes)}/8. A edição após a criação é livre para permitir correções, mas confira se o total final deveria continuar em 8.`);
    if(state.initialSkills.length!==initialSkillLimit())add('warn',`Perícias iniciais: ${state.initialSkills.length}/${initialSkillLimit()} escolhas por Inteligência inicial.`);
    if(isMortal()&&!state.originSkillChoice)add('warn','Mortal da Névoa ainda não possui uma perícia de origem selecionada.');
    const lvl20Skills=levelSkillChoicesFromMeta(20),lvl40Skills=levelSkillChoicesFromMeta(40);
    if(state.level>=20&&lvl20Skills.length===0)add('warn','Falta marcar uma perícia treinada com origem Nível 20.');
    if(state.level>=40&&lvl40Skills.length===0)add('warn','Falta marcar uma perícia treinada com origem Nível 40.');
    if(lvl20Skills.length>1)add('warn','Há mais de uma perícia marcada com origem Nível 20.');
    if(lvl40Skills.length>1)add('warn','Há mais de uma perícia marcada com origem Nível 40.');
    if(spentLevelPoints()>earnedLevelPoints())add('error',`Há ${spentLevelPoints()} pontos de nível gastos para ${earnedLevelPoints()} disponíveis.`);
    ATTRS.forEach(([k,,label])=>{if(ordinaryAttrRaw(k)>5)add('warn',`${label} recebe ${ordinaryAttrRaw(k)} por fontes normais, mas está corretamente limitado a 5 antes de ajustes excepcionais.`)});
    if(standardTalentsUsed()>talentSlotsEarned())add('warn',`Há ${standardTalentsUsed()} talentos padrão para ${talentSlotsEarned()} slots por nível.`);
    if(state.skillTrainings.length>skillTrainingSlots())add('warn',`Há ${state.skillTrainings.length} perícias em treinamento para ${skillTrainingSlots()} vagas liberadas.`);
    const l=state.lineage||defaultLineage();
    if(!isMortal()&&l.type!=='normal'&&(!l.secondaryGodId||l.secondaryGodId===state.godId))add('error','Legado precisa de dois deuses diferentes.');
    if(!isMortal()&&l.type!=='normal'&&(isTriumvir(state.godId)||isTriumvir(l.secondaryGodId)))add('error','Triúnviros não participam da mistura de kits por Legado.');
    if(!isMortal()&&l.type==='direct'){
      if((l.compoundPassiveReplacements||[]).length>3)add('error','Legado Direto excedeu 3 trocas de passivas.');
      if((l.compoundActiveReplacements||[]).length>2)add('error','Legado Direto excedeu 2 trocas de ativas.');
      const main=abilitiesDb[state.godId],sub=abilitiesDb[l.secondaryGodId];
      for(const r of l.compoundActiveReplacements||[]){const a=main?.actives?.[Number(r.primaryIndex)],b=sub?.actives?.find(x=>x.id===r.secondaryId);if(a&&b&&Number(b.level)>Number(a.level))add('error',`Troca de Legado inválida: ${b.name} exige nível maior que ${a.name}.`)}
    }
    if(!isMortal()&&l.type==='compound'){
      if((l.directPrimaryPassives||[]).length!==4)add('warn','Legado Composto deve selecionar 4 passivas da primeira origem.');
      if((l.directSecondaryPassives||[]).length!==3)add('warn','Legado Composto deve selecionar 3 passivas da segunda origem.');
    }
    const common=familiarActiveCommons();
    if(common.length>2)add('error','Mais de 2 familiares comuns estão ativos na missão.');
    if(common.length===2&&common.every(f=>f.type==='auxiliar'))add('error','Com 2 familiares comuns ativos, pelo menos um precisa ser Montaria ou superior.');
    (state.familiars?.entries||[]).filter(f=>f.active&&f.type==='montaria').forEach(f=>{if(!mountEligible(f))add('warn',`${f.name||'Montaria'} está ativa, mas os requisitos sociais/aprovação ainda não estão marcados como cumpridos.`)});
    if(state.magic?.enabled&&magicSacrificeTotal()>Number(magicRules.maxSacrifices||3))add('error','Sacrifícios mágicos excedem o limite de 3 pontos.');
    return issues;
  }
  function renderDiagnostics(){const issues=validationIssues();const errors=issues.filter(x=>x.level==='error').length,warns=issues.filter(x=>x.level==='warn').length;return `<article class="card mechanics-section"><div class="section-title"><div><p class="eyebrow">REVISÃO MECÂNICA</p><h2>Diagnóstico da ficha</h2></div><span class="pill ${errors?'warn':warns?'warn':'good'}">${errors?`${errors} erro(s)`:warns?`${warns} aviso(s)`:'Tudo consistente'}</span></div>${issues.length?`<div class="diagnostic-list">${issues.map(x=>`<div class="diagnostic ${x.level}"><b>${x.level==='error'?'Corrigir':'Conferir'}</b><span>${esc(x.text)}</span></div>`).join('')}</div>`:'<div class="notice success-note">Nenhuma inconsistência estrutural detectada. Isso não substitui regras narrativas ou aprovação da staff.</div>'}<p class="muted compact" style="margin-top:10px">Esta checagem procura limites, vagas, Legados, progressão e familiares. Efeitos narrativos continuam manuais.</p></article>`}

  function renderMiniDeath(){
    const d=state.death||defaultDeath(),active=state.currentHp===0;
    const dots=(value,kind)=>`<span class="death-dot-line ${kind}">${[1,2,3].map(n=>`<i class="${value>=n?'filled':''}"></i>`).join('')}</span>`;
    return `<section class="rail-death ${active?'active':''} ${d.dead?'dead':''}" data-theme-component="death">
      <div class="rail-death-head"><div><span class="rail-label">TESTES CONTRA A MORTE</span><b>${d.dead?'Morto':d.stable?'Estável':active?'Ativo':'Inativo'}</b></div><span class="rail-hp">HP ${state.currentHp}</span></div>
      <div class="rail-death-counters"><span>Sucessos ${dots(d.successes,'success')}</span><span>Falhas ${dots(d.failures,'failure')}</span></div>
      ${active&&!d.dead&&!d.stable?`<button id="rollDeath" class="primary rail-death-roll">Rolar teste</button><div class="rail-death-actions"><button id="deathSuccessManual">+ sucesso</button><button id="deathFailureManual">+ falha</button><button id="deathDamage">dano</button><button id="deathCrit">crítico</button><button id="medicineStabilize">medicina</button></div>`:''}
      ${d.stable&&!d.dead?`<button id="stableRecover">Recuperar 1 HP</button>`:''}${d.dead?`<button id="narrativeRestore">Intervenção narrativa</button>`:''}
      <details><summary>regra rápida · ${d.returnCount||0} retorno(s)</summary><p>10+ sucesso · 1 natural = 2 falhas · 20 natural = 1 HP. Retornar à consciência após 0 HP não aplica penalidade cumulativa.</p></details>
    </section>`;
  }

  function renderCharacterRail(g){
    const h=state.history||{},band=sanityBand(),energy=energyBand();
    const profileBits=[h.age?`${esc(h.age)} anos`:'',state.roma?.cohort?esc(state.roma.cohort):'',h.origin?esc(h.origin):'',state.roma?.citizenship?esc(state.roma.citizenship):''].filter(Boolean);
    let mobileProfileExpanded=false;
    try{mobileProfileExpanded=sessionStorage.getItem('duodecima_mobile_profile_expanded')==='1'}catch(_){}
    return `<aside class="character-rail card" data-theme-component="profile" data-theme-frame="profile" data-mobile-expanded="${mobileProfileExpanded?'true':'false'}">
      <div class="rail-brandline"><span>LEG · XII · FULMINATA</span><b>${GROUP_LABEL[groupOf(g)]||groupOf(g)}</b></div>
      <div class="rail-mobile-summary" aria-label="Resumo rápido do personagem">
        <div class="rail-mobile-summary-head">
          <div class="rail-mobile-summary-copy"><small>${esc(g.name)}${!isMortal()&&state.lineage?.type!=='normal'?' · LEGADO':''}</small><strong>${esc(state.name||'Sem nome')}</strong></div>
          <div class="rail-mobile-summary-badges"><span>Nv ${state.level}</span><span>BP ${signed(bp())}</span></div>
        </div>
        <div class="rail-mobile-summary-vitals">
          <div><span>HP</span><b>${state.currentHp}/${hpMax()}</b></div>
          <div><span>EN</span><b>${energyValueText()}</b></div>
          <div><span>SAN</span><b>${state.currentSanity}/100</b></div>
          <div><span>DEF</span><b>${signed(defenseBonus())}</b></div>
        </div>
      </div>
      <button id="railMobileProfileToggle" class="rail-mobile-profile-toggle ghost" type="button" aria-expanded="${mobileProfileExpanded?'true':'false'}">${mobileProfileExpanded?'Ocultar perfil':'Ver perfil completo'}</button>
      <div class="rail-portrait-wrap"><div class="rail-portrait-badges"><label class="rail-orb rail-orb-level" data-theme-component="orb" data-orb="level" data-theme-frame="orb"><span>Nível</span><input id="levelOrbInput" type="number" min="${CORE_LEVEL_MIN}" max="${CORE_LEVEL_MAX}" value="${state.level}"></label><div class="rail-orb rail-orb-bp" data-theme-component="orb" data-orb="bp" data-theme-frame="orb"><span>BP</span><strong>${signed(bp())}</strong></div></div><div class="rail-portrait ${h.portraitUrl?'has-image':''}"${h.portraitUrl?` style="background-image:url('${esc(h.portraitUrl)}')"`:''}>${h.portraitUrl?'':esc(initials(state.name||g.name))}</div><button id="heroPortraitUploadBtn" class="rail-photo-button" type="button">Trocar retrato</button></div>
      <div class="rail-identity"><p class="eyebrow">${esc(g.name)}${!isMortal()&&state.lineage?.type!=='normal'?' · LEGADO':''}</p><h2>${esc(state.name||'Sem nome')}</h2>${h.tagline?`<p class="rail-tagline">${esc(h.tagline)}</p>`:''}<div class="rail-meta">${profileBits.length?profileBits.map(x=>`<span>${x}</span>`).join(''):'<span>Perfil sem detalhes adicionais</span>'}</div></div>
      <div class="rail-level-row" data-theme-component="profile-stats"><div class="rail-defense-stat" ${themeResourceAttrs('defense')}><span>${themeIconSlot('defense')}<span class="theme-resource-label">Defesa</span></span><strong>${signed(defenseBonus())}</strong><label class="rail-defense-adjust" title="Bônus ou penalidade manual de Defesa">manual <input id="railDefenseAdjust" type="number" value="${Number(state.tempMods.defense)||0}"></label></div><div ${themeResourceAttrs('dt')}><span>${themeIconSlot('dt')}<span class="theme-resource-label">DT</span></span><strong>${castDtText()}</strong></div></div>
      <div class="rail-vitals" data-theme-component="profile-vitals"><div ${themeResourceAttrs('hp')}><span>${themeIconSlot('hp')}<span class="theme-resource-label">HP</span></span><b>${state.currentHp}/${hpMax()}</b></div><div ${themeResourceAttrs('en')}><span>${themeIconSlot('en')}<span class="theme-resource-label">EN</span></span><b>${energyValueText()}</b><small>${energy.name}</small></div><div ${themeResourceAttrs('san')}><span>${themeIconSlot('san')}<span class="theme-resource-label">SAN</span></span><b>${state.currentSanity}/100</b><small>${band.name}</small></div>${hudResources().slice(0,2).map(r=>{const key=resourceKey(r);return `<div ${themeResourceAttrs('divine',r.id||'',key)}><span>${themeIconSlot('divine')}<span class="theme-resource-label">${esc(r.name)}</span>${r.scope==='collective'?'<small>COLETIVO</small>':''}</span><b>${resourceValue(r)}/${resourceMaxFor(r)}</b></div>`}).join('')}</div>
      <button id="fortunaBlessingToggle" class="${fortunaBlessingIsCurrent()?'primary':'ghost'} small-btn wide-button" type="button" aria-pressed="${fortunaBlessingIsCurrent()?'true':'false'}" title="Bênção mensal de Fortuna: +10 no HP máximo enquanto estiver ativa; reseta automaticamente na virada do mês">${fortunaBlessingIsCurrent()?'✓ Bênção de Fortuna ativa · +10 HP máximo':'Bênção de Fortuna · +10 HP máximo'}<small style="display:block">Reseta automaticamente no fim do mês</small></button>
      ${renderMiniDeath()}
      <details class="rail-editor"><summary>Editar perfil</summary><div class="stack">
        <label><span class="label">Personagem</span><input id="sheetNameInput" value="${esc(state.name)}"></label>
        <div class="grid two compact-fields"><label><span class="label">Player</span><input id="sheetPlayerInput" value="${esc(state.player)}"></label><label><span class="label">Nível</span><input id="levelInput" type="number" min="${CORE_LEVEL_MIN}" max="${CORE_LEVEL_MAX}" value="${state.level}"></label></div>
        <label><span class="label">Frase / subtítulo</span><input data-history="tagline" value="${esc(h.tagline||'')}" placeholder="Ex.: Centurião da Segunda Coorte"></label>
        <div class="grid two compact-fields"><label><span class="label">Idade</span><input data-history="age" value="${esc(h.age||'')}"></label><label><span class="label">Nascimento</span><input data-history="birth" value="${esc(h.birth||'')}"></label></div>
        <div class="grid two compact-fields"><label><span class="label">Origem</span><input data-history="origin" value="${esc(h.origin||'')}"></label><label><span class="label">Residência</span><input data-history="residence" value="${esc(h.residence||h.affiliation||'')}"></label></div>
        <label><span class="label">URL do retrato</span><input data-history="portraitUrl" value="${esc(h.portraitUrl||'')}"></label><div class="row"><button id="uploadPortraitBtn" type="button">Upload do retrato</button></div>
        <input id="portraitUploadInput" type="file" accept="image/*" hidden>
      </div></details>
      <button id="backCreation" class="ghost rail-back">Voltar à criação</button>
    </aside>`;
  }

  function renderTalentsCompact(){
    const earned=talentSlotsEarned(),used=standardTalentsUsed(),eligible=talentsDb,preview=talentDef(state.talentDraftId);
    const owned=(state.talents||[]).map(inst=>{const def=talentDef(inst.talentId)||{name:'Talento desconhecido',description:'',manual:true};return `<div class="talent-compact-item" data-theme-component="talent"><div class="row between"><div><b>${def.name}</b><small>${inst.extra?'Extra':'Padrão'}${def.minLevel>1?` · Nv ${def.minLevel}+`:''}${def.repeatable===false?' · único':''}</small></div><button class="danger icon-danger" data-remove-talent="${inst.id}" title="Remover">×</button></div><p>${def.description}</p>${def.params?.length?`<div class="talent-params compact-fields">${talentParameterHtml(inst,def)}</div>`:''}<input class="talent-note-mini" data-talent-notes="${inst.id}" value="${esc(inst.notes||'')}" placeholder="nota / origem"></div>`}).join('');
    return `<article class="card talents-compact-card"><div class="section-title"><div><p class="eyebrow">TALENTOS</p><h3>Talentos atuais</h3></div><span class="pill">${used}/${earned}</span></div><div class="row" style="justify-content:space-between;margin:0 0 8px"><span class="muted compact">Banco carregado: <b>${eligible.length}</b> talentos</span><span class="muted compact">Escolhas padrão: níveis 1, 30, 60 e 90</span></div><div class="talent-compact-list">${owned||'<p class="muted compact">Nenhum talento selecionado.</p>'}</div><details open class="compact-disclosure talent-add"><summary>Adicionar ou consultar talento</summary><div class="talent-picker"><select id="newTalentDef"><option value="">Escolha um talento…</option>${eligible.map(t=>`<option value="${t.id}" ${state.talentDraftId===t.id?'selected':''}>${t.name}${t.minLevel>1?` · Nv ${t.minLevel}+${state.level<t.minLevel?' · bloqueado':''}`:''}</option>`).join('')}</select><div id="talentPreview">${talentPreviewHtml(preview)}</div><div class="row"><button id="addStandardTalent" class="primary" ${used>=earned||!preview||(preview&&state.level<preview.minLevel)?'disabled':''}>Adicionar padrão</button><button id="addExtraTalent" ${!preview||(preview&&state.level<preview.minLevel)?'disabled':''}>Adicionar extra</button></div></div></details>${hasTalent('pau-toda-obra')?`<div class="notice compact">Pau pra Toda Obra: +${talentCount('pau-toda-obra')}d4 em Testes de Perícia.</div>`:''}</article>`;
  }

  function renderStatusQuickCard(g){
    const l=state.lineage||defaultLineage(),energy=energyBand(),casting=hasSheetCasting();
    const originFact=isMortal()?'Mortal da Névoa':(l.type==='normal'?'Direta':l.type==='compound'?'Legado composto':'Legado direto');
    const originDetails=isMortal()
      ?`<b>Origem:</b> Mortal da Névoa<br><b>HP:</b> 10 + CON; +3 + CON a cada 10 níveis.<br><b>Energia:</b> nenhuma naturalmente${state.magic?.enabled?'; com Magia, +15 EN a cada 10 níveis + sacrifícios.':'.'}<br><b>Perícia de origem:</b> ${esc(state.originSkillChoice||'—')}<br><b>Bônus divinos:</b> nenhum.`
      :`<b>Kit:</b> ${esc(g.source)}<br><b>HP:</b> ${g.hpBase} + CON; +${g.hpPerDecade} + CON a cada 10 níveis.<br><b>Bônus divinos:</b> ${bonusText(g)}<br><b>Perícias divinas:</b> ${divineGranted().join(', ')||'—'}`;
    return `<article class="card status-quick-card"><p class="eyebrow">REFERÊNCIA RÁPIDA</p><h3>Ficha mecânica</h3><div class="quick-fact-list">
      <div><span>Iniciativa</span><b>1d20 ${signed(initiativeBonus())}</b></div><div><span>Conjuração</span><b>${casting?castAttackText():'—'}</b></div><div><span>DT</span><b>${castDtText()}</b></div><div><span>RD</span><b>${damageReduction()}</b></div><div><span>Energia</span><b>${energy.name}</b></div><div><span>Exaustão</span><b>${state.exhaustion}/6</b></div><div><span>Fama</span><b>${signed(fameTotal())}</b></div><div><span>${isMortal()?'Origem':'Linhagem'}</span><b>${originFact}</b></div>
    </div><div class="divider"></div><div class="status-line ${energy.cls}"><b>Estado atual</b><span>Energia ${energy.name} · Exaustão ${state.exhaustion}/6 · Retornos ${state.death?.returnCount||0}</span></div><details class="compact-disclosure"><summary>Origem dos valores</summary><p class="compact">${originDetails}</p></details></article>`;
  }

  function renderStatusTab(g){
    return `<section class="tab-pane ${state.activeTab==='status'?'':'hidden'}" data-pane="status" data-theme-zone="status">
      ${renderResourceDock()}
      <section class="overview-grid">
        <article class="card attribute-sidebar"><div class="section-title"><div><p class="eyebrow">ATRIBUTOS</p><h3>Base</h3></div><b class="level-point-count">${remainingLevelPoints()}/${earnedLevelPoints()}</b></div><div class="attrs vertical-attrs">${ATTRS.map(a=>attrCard(...a,true)).join('')}</div><div class="level-point-mini">${(system.attributeIncreaseLevels||[20,40,60,80,100]).map(n=>`<span class="${state.level>=n?'earned':''}">${n}</span>`).join('')}</div>${remainingLevelPoints()>0?`<div class="attr-level-buttons">${ATTRS.map(([k,a])=>`<button data-lvl-inc="${k}" ${ordinaryAttrRaw(k)>=CORE_ATTR_MAX?'disabled':''}>+ ${a}</button>`).join('')}</div>`:''}${spentLevelPoints()>0?`<div class="attr-level-buttons minus">${ATTRS.filter(([k])=>state.levelAttributes[k]>0).map(([k,a])=>`<button data-lvl-dec="${k}">− ${a}</button>`).join('')}</div>`:''}</article>
        <div class="overview-skills">${renderSkillMatrix()}<details class="compact-disclosure training-disclosure"><summary>Treinamento de novas perícias · ${availableSkillTrainingSlots()} vaga(s)</summary>${renderSkillTrainingCard()}</details></div>
        <div class="overview-aux overview-side-stack"><div class="overview-talents">${renderTalentsCompact()}</div><div class="overview-quick">${renderStatusQuickCard(g)}<details class="card compact-config"><summary>Ajustes excepcionais</summary><p class="muted compact">Use apenas quando um efeito disser explicitamente que pode ultrapassar o limite normal.</p><div class="grid two compact-fields">${ATTRS.map(([k,a])=>`<label><span class="label">${a} extra</span><input type="number" min="-10" max="10" value="${Number(state.attributeExtras[k])||0}" data-attr-extra="${k}"></label>`).join('')}</div></details><details class="card compact-config"><summary>Diagnóstico mecânico</summary>${renderDiagnostics()}</details></div></div>
      </section>
      <div class="lineage-config-visible">${renderLegacySection()}</div>
    </section>`;
  }
  function inventoryCategoryIcon(id){
    return ({'arma-corpo':'⚔','arma-distancia':'🏹','consumivel':'✚','item-magico':'✦','municao':'➶','outro':'◈'})[id]||'◈';
  }
  function equipmentCardLabel(kind,id=''){
    if(kind==='armor')return {icon:'🛡',label:'ARMADURA'};
    if(kind==='shield')return {icon:'⛨',label:'ESCUDO'};
    if(kind==='weapon')return {icon:id==='distancia'?'🏹':'⚔',label:'ARMA'};
    return {icon:inventoryCategoryIcon(id),label:(inventoryCategoryLabel(id)||'Item').toUpperCase()};
  }
  function compactText(text,limit=120){const clean=String(text||'').replace(/\s+/g,' ').trim();if(!clean)return '';return clean.length>limit?clean.slice(0,limit-1)+'…':clean}

  function libraryItemById(id){return ITEM_LIBRARY.find(x=>x.id===id)||null}
  function libraryOptions(){
    const byGroup={};
    ITEM_LIBRARY.forEach(item=>{(byGroup[item.group]||(byGroup[item.group]=[])).push(item)});
    return Object.entries(byGroup).map(([group,items])=>`<optgroup label="${esc(group)}">${items.map(item=>`<option value="${item.id}">${esc(item.name)}${item.kind==='weapon'?' · arma':item.kind==='armor'?' · armadura':item.kind==='shield'?' · escudo':''}${item.material?` · ${esc((system.materials||[]).find(m=>m.id===item.material)?.name||item.material)}`:''}</option>`).join('')}</optgroup>`).join('');
  }
  function createInventoryItemFromLibrary(template){
    const item={id:uid('item'),name:template.name||'Item',qty:Math.max(0,Number(template.qty)||1),category:normalizeInventoryCategory(template.category||'outro'),material:String(template.material||''),rune:'',effect:String(template.effect||''),notes:String(template.notes||''),imageUrl:'',showInDeck:!!template.showInDeck,isHeritage:false,attackAttr:String(template.attackAttr||'for'),attackBonus:Number(template.attackBonus)||0,damage:String(template.damage||''),range:String(template.range||'')};
    if(template.ask==='elemental'){
      const picked=(window.prompt('Qual elemento / tipo de dano essa poção vai resistir?','Fogo')||'').trim();
      if(picked){item.effect=`Resistência a ${picked}`;item.notes=`Concede resistência temporária a ${picked}.`;item.material=picked;}
    }
    if(template.ask==='animal'){
      const picked=(window.prompt('Com qual tipo de animal essa poção permite falar?','Pássaros')||'').trim();
      if(picked){item.effect=`Comunicação com ${picked} por 1 hora`;item.notes=`Permite compreender e se comunicar com ${picked} por 1 hora.`;item.material=picked;}
    }
    return item;
  }
  function applyLibraryTemplate(template){
    if(!template)return false;
    if(template.kind==='inventory'){
      state.inventory.items.push(createInventoryItemFromLibrary(template));
      return true;
    }
    if(template.kind==='weapon'){
      const m=material(template.material);
      state.weapons.push({id:uid('weapon'),name:template.name||'Nova arma',type:template.type||'corpo-a-corpo',attr:template.attr||'for',material:template.material||'ferro-aco',stakes:0,resistanceCurrent:m.unbreakable?0:m.resistance,attackExtra:Number(template.attackExtra)||0,damageExtra:Number(template.damageExtra)||0,equipped:template.equipped!==false,imageUrl:'',isHeritage:false,notes:template.notes||''});
      return true;
    }
    if(template.kind==='armor'){
      const m=material(template.material),atype=armorType(template.type||'leve');
      state.armor={...state.armor,equipped:template.equipped!==false,name:template.name||'Armadura',type:atype.id,material:m.id,resistanceCurrent:m.unbreakable?0:m.resistance,imageUrl:'',isHeritage:false,notes:template.notes||''};
      return true;
    }
    if(template.kind==='shield'){
      const m=material(template.material);
      state.shield={...state.shield,equipped:template.equipped!==false,name:template.name||'Escudo',material:m.id,stakes:0,resistanceCurrent:m.unbreakable?0:m.resistance,imageUrl:'',isHeritage:false,notes:template.notes||''};
      return true;
    }
    return false;
  }

  function equipmentCardVisual(imageUrl,glyph){
    return imageUrl?`<div class="equipment-card-media"><img src="${esc(imageUrl)}" alt=""></div>`:`<div class="equipment-card-glyph">${glyph}</div>`;
  }
  function renderEquippedDeck(){
    const cards=[];
    const a=state.armor,t=armorType(a.type),am=material(a.material),sh=state.shield,sm=material(sh.material);
    const card=(cls,editKey,badge,metaLabels,visual,title,subtitle,description,stats,extra='')=>{
      const desc=compactText(description||'',180);
      const metas=(metaLabels||[]).filter(Boolean);
      return `<article class="equipment-card equipment-card--ornate ${cls}" data-theme-component="equipment-card" data-equipment-kind="${esc(String(cls).split(' ')[0]||'item')}" data-equipment-key="${esc(editKey)}" data-equipment-active="true" data-theme-selectable="true" data-theme-selected="false" data-theme-frame="equipment" tabindex="0" aria-pressed="false"><div class="equipment-card-frame"><div class="equipment-card-topline"><span class="equipment-card-topbadge equipment-card-topbadge--left"><i>${badge.icon}</i><span>${esc(badge.label)}</span></span></div><div class="equipment-card-visual-shell">${visual}<button class="equipment-card-edit" data-edit-equipment="${esc(editKey)}" type="button">Editar</button></div><div class="equipment-card-divider" aria-hidden="true"><span></span></div><div class="equipment-card-copy centered"><h4 class="equipment-card-title" title="${esc(title)}">${esc(title)}</h4>${subtitle?`<div class="equipment-card-subtitle">${esc(subtitle)}</div>`:''}${metas.length?`<div class="equipment-card-meta">${metas.map(m=>`<span class="equipment-card-metabadge">${esc(m)}</span>`).join('')}</div>`:''}${desc?`<p class="equipment-card-description">${esc(desc)}</p>`:''}</div><div class="equipment-card-stats">${stats.map(x=>`<span class="equipment-card-stat">${x}</span>`).join('')}</div>${extra}</div></article>`;
    };
    if(a.equipped){
      const badge=equipmentCardLabel('armor');
      cards.push(card('armor','armor',badge,[String(am.name||'').toUpperCase(),a.isHeritage?'HERANÇA':''],equipmentCardVisual(a.imageUrl,'◈'),a.name||'Armadura',String(t.name||'').toUpperCase(),a.notes,[`DEF +${t.defense}`,`RD ${t.reduction}`]));
    }
    if(sh.equipped){
      const badge=equipmentCardLabel('shield');
      cards.push(card('shield','shield',badge,[String(sm.name||'').toUpperCase(),sh.isHeritage?'HERANÇA':''],equipmentCardVisual(sh.imageUrl,'⬡'),sh.name||'Escudo','ESCUDO PADRÃO',sh.notes,[`DEF +${shieldDefense()}`,`${Number(sh.stakes)||0}/30 ESTACAS`]));
    }
    (state.weapons||[]).filter(w=>w.equipped!==false).forEach(w=>{
      const wm=material(w.material),badge={icon:w.type==='distancia'?'🏹':'⚔',label:w.type==='distancia'?'À DISTÂNCIA':'CORPO A CORPO'};
      cards.push(card('weapon',`weapon:${w.id}`,badge,[String(wm.name||'').toUpperCase(),w.isHeritage?'HERANÇA':''],equipmentCardVisual(w.imageUrl,'✦'),w.name||'Arma',w.attr==='des'?'DESTREZA':'FORÇA',w.notes,[`ATQ ${signed(weaponAttack(w))}`,weaponDamageFormula(w)]));
    });
    (state.inventory?.items||[]).filter(it=>it.showInDeck).forEach(it=>{
      const base=equipmentCardLabel('item',it.category),badge={icon:base.icon,label:inventoryCategoryLabel(it.category).replace(/^Arma \(|\)$/g,'').toUpperCase()},isWeapon=it.category==='arma-corpo'||it.category==='arma-distancia';
      const description=it.effect||it.rune||it.notes||'';
      const subtitle=isWeapon?`${it.attackAttr==='des'?'DESTREZA':'FORÇA'}${it.material?` · ${String(it.material).toUpperCase()}`:''}`:(it.material?String(it.material).toUpperCase():inventoryCategoryLabel(it.category).toUpperCase());
      const stats=isWeapon?[`ATQ ${signed(Number(it.attackBonus)||0)}`,esc(it.damage||'dano livre')]:[`QTD ${Math.max(0,Number(it.qty)||0)}`,compactText(it.effect||it.rune||'CONSULTA',26)];
      const meta=[it.material?String(it.material).toUpperCase():'',it.isHeritage?'HERANÇA':'',(it.effect||it.rune)&&it.category!=='consumivel'?'ATIVO':''];
      const extra=it.category==='consumivel'?`<button class="equipment-consume-btn" data-consume-item="${it.id}" ${Math.max(0,Number(it.qty)||0)<=0?'disabled':''}>Consumir 1</button>`:'';
      cards.push(card(`item ${it.category}`,`item:${it.id}`,badge,meta,equipmentCardVisual(it.imageUrl,'✧'),it.name||'Item',subtitle,description,stats,extra));
    });
    if(!cards.length)return `<div class="equipment-deck-empty"><span>✦</span><b>Seu baralho está vazio</b><p>Equipe armas, armadura ou escudo, ou fixe itens do inventário para vê-los aqui.</p><button type="button" data-go-tab="inventory" class="primary">Abrir inventário</button></div>`;
    const priority=new Map((state.equipmentDeckOrder||[]).map((key,index)=>[key,index]));
    const ordered=cards.map((html,index)=>{
      const key=html.match(/data-equipment-key="([^"]+)"/)?.[1]||'';
      return {html,index,key};
    }).sort((a,b)=>(priority.get(a.key)??Infinity)-(priority.get(b.key)??Infinity)||a.index-b.index);
    return `<div class="equipment-deck upgraded-equipment-deck">${ordered.map(x=>x.html).join('')}</div>`;
  }
  function renderCombatEquipmentSummary(){
    const a=state.armor,t=armorType(a.type),s=state.shield,eqWeapons=(state.weapons||[]).filter(w=>w.equipped!==false);
    return `<article class="card equipment-summary-card" data-theme-component="equipment-deck" data-theme-frame="section"><div class="section-title"><div><p class="eyebrow">EQUIPAMENTO EM USO</p><h3>Baralho de combate</h3></div><button type="button" data-go-tab="inventory">Abrir Inventário</button></div>${renderEquippedDeck()}<div class="equipment-inline-summary"><span>${a.equipped?`Armadura +${t.defense} DEF / ${t.reduction} RD`:'Sem armadura'}</span><span>${s.equipped?`Escudo +${shieldDefense()} DEF`:'Sem escudo'}</span><span>${eqWeapons.length?`${eqWeapons.length} arma(s) equipada(s)`:'Sem arma equipada'}</span></div></article>`;
  }

  function targetResourceRows(resource){
    const key=resourceKey(resource),rows=state.targetResources?.[key]||[],max=resourceMaxFor(resource);
    return rows.map((t,i)=>`<div class="target-resource-row"><span class="target-resource-index">${i+1}</span><input data-target-resource-name="${esc(key)}:${esc(t.id)}" value="${esc(t.name||`Alvo ${i+1}`)}" aria-label="Nome do alvo ${i+1}"><div class="target-resource-step"><button type="button" data-target-resource-adjust="${esc(key)}:${esc(t.id)}:-1" aria-label="Remover 1 ponto">−</button><strong>${clamp(Number(t.current)||0,0,max)}/${max}</strong><button type="button" data-target-resource-adjust="${esc(key)}:${esc(t.id)}:1" aria-label="Adicionar 1 ponto">+</button></div><button type="button" class="danger target-remove" data-target-resource-remove="${esc(key)}:${esc(t.id)}" aria-label="Remover alvo">×</button></div>`).join('');
  }
  function renderTargetResourceTrackers(){
    const rs=targetResources();if(!rs.length)return '';
    return `<section class="target-resource-zone mechanics-section">${rs.map(r=>{const key=resourceKey(r),rows=state.targetResources?.[key]||[];return `<article class="card target-resource-card"><div class="section-title target-resource-title"><div><p class="eyebrow">RECURSO POR ALVO</p><h3>${esc(r.name)}</h3></div><span class="pill ${rows.length?'good':''}">${rows.length} alvo(s)</span></div><p class="muted compact">Cada pessoa mantém um contador separado de <b>0 a ${resourceMaxFor(r)}</b>. Adicione uma linha para cada alvo afetado.</p><div class="target-resource-actions"><button type="button" class="primary" data-target-resource-add="${esc(key)}">+ Adicionar alvo</button>${rows.length?`<button type="button" class="ghost" data-target-resource-clear="${esc(key)}">Limpar lista</button>`:''}</div><div class="target-resource-list">${targetResourceRows(r)||'<div class="notice">Nenhum alvo acompanhado ainda.</div>'}</div></article>`}).join('')}</section>`;
  }

  function renderCombatTab(fDef,set){
    const san=sanityBand(),energy=energyBand();
    return `<section class="tab-pane ${state.activeTab==='combat'?'':'hidden'}" data-pane="combat" data-theme-zone="combat">
      ${renderCombatResourceDock()}
      ${renderTargetResourceTrackers()}
      ${renderAbilityQuickDeck(set)}
      <section class="combat-command-grid mechanics-section">
        <article class="card combat-essentials-card"><div class="section-title"><div><p class="eyebrow">COMBATE</p><h3>Referência imediata</h3></div><button id="rollDefense" class="primary">Rolar Defesa</button></div><div class="combat-quick-values"><div><span>Defesa</span><b>${fDef!==null?fDef:`1d20 ${signed(defenseBonus())}`}</b></div><div><span>Iniciativa</span><b>1d20 ${signed(initiativeBonus())}</b></div><div><span>RD</span><b>${damageReduction()}</b></div><div><span>Conjuração</span><b>${castAttackText()}</b></div><div><span>DT</span><b>${castDtText()}</b></div><div><span>Sanidade</span><b>${san.name}</b></div></div><div class="compact-fields"><label><span class="label">Ajuste manual de Defesa</span><input id="tempDefense" type="number" value="${state.tempMods.defense}"></label></div>${state.lastRoll?`<div class="roll-result compact-roll"><span>${esc(state.lastRoll.label)}</span><b>${state.lastRoll.total}</b><small>d20 ${state.lastRoll.die}${state.lastRoll.modifier!==undefined?` ${signed(state.lastRoll.modifier)}`:''}</small></div>`:''}</article>
        ${renderCompactActiveConditions()}
        <article class="card combat-rest-card"><p class="eyebrow">DESCANSOS & MODS</p><div class="row"><button id="shortRest" class="primary">Descanso curto</button><button id="longRest">Longo</button><button id="resetAbilityUses" type="button">Resetar usos</button></div><div class="grid two compact-fields"><label><span class="label">RD temporária</span><input id="tempReduction" type="number" value="${state.tempMods.damageReduction}"></label><label><span class="label">Exaustão</span><select id="combatExhaustionSelect">${[0,1,2,3,4,5,6].map(n=>`<option value="${n}" ${state.exhaustion===n?'selected':''}>${n}</option>`).join('')}</select></label></div><div class="subcard compact"><b>Energia:</b> ${energy.name}<br><b>Curto:</b> +25 HP${energyMax()>0?' / +150 EN':''} · <b>Longo:</b> HP${energyMax()>0?' e EN':''} completos.</div></article>
      </section>
      <section class="mechanics-section">${renderCombatEquipmentSummary()}</section>
      ${isMortal()?`<section class="mechanics-section"><article class="card mortal-power-empty"><p class="eyebrow">PODERES DIVINOS</p><h2>Sem poderes divinos</h2><p class="muted">Mortais da Névoa não possuem kit divino, estacas de habilidades ou recursos de uma divindade.</p>${state.magic?.enabled?'<div class="notice">Este personagem possui Magia. As magias conhecidas e a conjuração ficam na aba <b>Magia</b>.</div>':'<div class="notice">Caso desperte Magia, a conjuração passa a existir separadamente dos poderes divinos.</div>'}</article></section>`:set?renderAbilities(set):'<div class="notice mechanics-section">Nenhum conjunto de habilidades carregado.</div>'}
    </section>`;
  }
  function magicCircleRule(circle){return magicRules.circles.find(c=>Number(c.circle)===Number(circle))||null}
  function maxMagicCircleByLevel(){let max=1;for(const c of magicRules.circles||[]){if(state.level>=c.minLevel)max=Math.max(max,c.circle)}return max}
  function magicSpellCost(circle,ritual=false){if(Number(circle)===0)return 0;const base=Number(magicCircleRule(circle)?.cost)||0;if(!ritual)return base;return Math.ceil((base/2)/5)*5}
  function highCircleRemaining(circle){const max=Number(magicRules.highCircleUses?.[circle]||0);if(!max)return null;return Math.max(0,max-(Number(state.magic?.highCircleUsed?.[circle])||0))}
  function magicCastBonus(){const k=state.magic?.castingAttr||'fe';return effectiveAttr(k)+bp()+globalD20Penalty()+attrRollConditionPenalty(k)}
  function magicCastDT(){const k=state.magic?.castingAttr||'fe';return 8+effectiveAttr(k)+bp()}
  function magicSacrificeAvailable(k){
    const perAttrMax=Number(magicRules.maxSacrifices||3);
    if(magicRules.sacrificeCanGoBelowZero!==false)return Math.max(0,perAttrMax-magicSacrifice(k));
    return Math.max(0,basePlusLevel(k)-magicSacrifice(k));
  }
  function magicComponentsText(sp){const xs=[];if(sp.components?.v)xs.push('V');if(sp.components?.s)xs.push('S');if(sp.components?.m)xs.push('M');return xs.length?xs.join(' / '):'—'}
  function ensureMagicStarters(){
    if((state.magic.spells||[]).length)return;
    for(let i=1;i<=Number(magicRules.startingCantrips||2);i++)state.magic.spells.push({id:uid('spell'),name:`Truque ${i}`,circle:0,components:{v:false,s:false,m:false},concentration:false,ritual:false,source:'Inicial',notes:''});
    for(let i=1;i<=Number(magicRules.startingSpells||3);i++)state.magic.spells.push({id:uid('spell'),name:`Magia inicial ${i}`,circle:1,components:{v:false,s:false,m:false},concentration:false,ritual:false,source:'Inicial',notes:''});
  }
  function renderMagicSpell(sp){
    const circle=Number(sp.circle)||0,cost=magicSpellCost(circle,false),ritualCost=magicSpellCost(circle,true),rule=magicCircleRule(circle),circleAllowed=circle===0||circle<=state.magic.circle,levelAllowed=circle===0||state.level>=(rule?.minLevel||999),remaining=highCircleRemaining(circle),highBlocked=remaining!==null&&remaining<=0,canCast=circleAllowed&&levelAllowed&&!highBlocked;
    const conc=state.magic.concentrationSpellId===sp.id;
    return `<div class="spell-card ${!canCast?'ability-locked':''}" data-theme-component="spell" data-theme-frame="spell" data-spell-id="${esc(sp.id)}"><div class="row between"><div><b>${esc(sp.name||'Magia sem nome')}</b><div class="muted compact">${circle===0?'Truque':`${circle}º círculo`} · ${circle===0?'0 EN':`${cost} EN`} · componentes ${magicComponentsText(sp)}${sp.concentration?' · Concentração':''}${sp.ritual?' · Ritual':''}</div></div><button class="danger" data-remove-spell="${sp.id}">Remover</button></div><div class="spell-grid"><label><span class="label">Nome</span><input data-spell-field="${sp.id}:name" value="${esc(sp.name||'')}"></label><label><span class="label">Círculo</span><select data-spell-field="${sp.id}:circle"><option value="0" ${circle===0?'selected':''}>Truque</option>${(magicRules.circles||[]).map(c=>`<option value="${c.circle}" ${circle===c.circle?'selected':''}>${c.circle}º · Nv ${c.minLevel}+ · ${c.cost} EN</option>`).join('')}</select></label><label><span class="label">Fonte</span><input data-spell-field="${sp.id}:source" value="${esc(sp.source||'')}" placeholder="Inicial, grimório, ensinada..."></label></div><div class="row spell-flags"><label class="toggle-inline"><input type="checkbox" data-spell-flag="${sp.id}:v" ${sp.components?.v?'checked':''}> V</label><label class="toggle-inline"><input type="checkbox" data-spell-flag="${sp.id}:s" ${sp.components?.s?'checked':''}> S</label><label class="toggle-inline"><input type="checkbox" data-spell-flag="${sp.id}:m" ${sp.components?.m?'checked':''}> M</label><label class="toggle-inline"><input type="checkbox" data-spell-bool="${sp.id}:concentration" ${sp.concentration?'checked':''}> Concentração</label><label class="toggle-inline"><input type="checkbox" data-spell-bool="${sp.id}:ritual" ${sp.ritual?'checked':''}> Pode ser ritual</label></div><label><span class="label">Notas / efeito</span><textarea data-spell-field="${sp.id}:notes" rows="3" placeholder="Descrição resumida, alcance, alvo, efeito...">${esc(sp.notes||'')}</textarea></label><div class="row between spell-actions"><div class="row">${canCast?`<button class="primary" data-cast-spell="${sp.id}" data-ritual="0">Conjurar${cost?` · −${cost} EN`:''}</button>`:`<span class="locked">${highBlocked?'Usos altos esgotados':!levelAllowed?`Nível mínimo ${rule?.minLevel||'—'}`:`Círculo ${circle} ainda não concedido`}</span>`}${sp.ritual&&circle>0&&circle<=state.magic.circle&&levelAllowed?`<button data-cast-spell="${sp.id}" data-ritual="1" ${highBlocked?'disabled':''}>Ritual · 10 min · −${ritualCost} EN</button>`:''}</div><div class="row">${remaining!==null?`<span class="pill ${remaining>0?'good':'warn'}">${remaining}/${magicRules.highCircleUses[circle]} uso(s) restantes</span>`:''}${conc?'<span class="pill good">Concentração ativa</span>':''}</div></div></div>`;
  }
  function renderMagicTab(){
    const m=state.magic||defaultMagic(),maxByLevel=maxMagicCircleByLevel(),sacTotal=magicSacrificeTotal(),conc=(m.spells||[]).find(sp=>sp.id===m.concentrationSpellId),damage=Number(m.concentrationDamage)||0,concDt=Math.max(10,damage/2);
    if(!m.enabled)return `<section class="tab-pane ${state.activeTab==='magic'?'':'hidden'}" data-pane="magic" data-theme-zone="magic"><article class="card magic-off"><p class="eyebrow">MAGIA</p><h2>Personagem não despertado para Magia</h2><p class="muted">Ative somente quando o personagem realmente possuir acesso ao sistema de Magia. Isso habilita círculos, feitiços, concentração, rituais e sacrifícios físicos.</p><div class="notice">${isMortal()?'<b>Mortal da Névoa:</b> ao despertar, mantém a progressão de HP em +3 + CON a cada 10 níveis e passa a ganhar <b>+15 EN a cada 10 níveis</b>. Além disso, pode sacrificar até 3 pontos entre FOR, DES e CON; cada ponto sacrificado concede +25 EN máxima.':'Ao despertar, a Energia máxima ganha +20 e +5 a cada 5 níveis (Jano, Libitina, Trívia e Somnium ganham ainda +20 e +7 a cada 5 níveis), e o HP passa a ser o de mago: 20 inicial e +3 a cada 10 níveis, mais a CON, contado desde o nível 1. É possível sacrificar até 3 pontos entre FOR, DES e CON; cada ponto reduz o atributo em 1 e pode levá-lo abaixo de 0. Bônus divinos não são pontos sacrificáveis. Cada ponto sacrificado concede +25 de Energia máxima.'}</div><button id="enableMagic" class="primary">Ativar Magia neste personagem</button>${hasTalent('iniciado-magia')?'<div class="notice">Iniciado em Magia está na ficha: o talento concede 2 truques simples mesmo sem despertar todo o sistema mágico.</div>':''}</article></section>`;
    return `<section class="tab-pane ${state.activeTab==='magic'?'':'hidden'}" data-pane="magic" data-theme-zone="magic"><div class="grid two"><article class="card"><div class="row between"><div><p class="eyebrow">DESPERTAR MÁGICO</p><h2>Estrutura de conjuração</h2></div><button id="disableMagic" class="danger">Desativar Magia</button></div><div class="grid two"><label><span class="label">Atributo de conjuração mágica</span><select id="magicCastingAttr">${['int','fe','car'].map(k=>`<option value="${k}" ${m.castingAttr===k?'selected':''}>${attrName(k)}</option>`).join('')}</select></label><label><span class="label">Círculo concedido</span><select id="magicCircle">${(magicRules.circles||[]).map(c=>`<option value="${c.circle}" ${m.circle===c.circle?'selected':''} ${c.circle>maxByLevel?'disabled':''}>${c.circle}º círculo · mínimo Nv ${c.minLevel}</option>`).join('')}</select></label></div><div class="row magic-summary"><span class="pill">Ataque mágico ${signed(magicCastBonus())}</span><span class="pill">DT ${magicCastDT()}</span><span class="pill">Círculo ${m.circle}/9</span><span class="pill">Energia máx. ${energyMax()}</span></div><div class="notice">Nível apenas define o mínimo possível; a progressão de círculo depende da concessão narrativa. Magias conhecidas não têm limite fixo.</div></article><article class="card"><p class="eyebrow">SACRIFÍCIO NO DESPERTAR</p><div class="row between"><h2>Pontos físicos</h2><span class="pill ${sacTotal>=magicRules.maxSacrifices?'warn':''}">${sacTotal}/${magicRules.maxSacrifices}</span></div><p class="muted compact">Cada ponto sacrificado reduz em 1 o atributo físico e concede +${magicRules.sacrificeEnergyEach} Energia máxima. <b>FOR, DES e CON podem ficar negativos.</b> ${isMortal()?'Mortais não possuem bônus divinos para sacrificar.':'Bônus divinos continuam sendo bônus e não são pontos sacrificáveis.'}</p>${['for','des','con'].map(k=>`<div class="subcard magic-sac-row"><div><b>${attrName(k)}</b><small class="muted">antes do sacrifício ${ordinaryAttrCapped(k)+attributeExtraBonus(k)} · sacrifício −${magicSacrifice(k)} · final ${structuralAttr(k)}</small></div><div class="row"><button data-magic-sac="${k}:-1" ${magicSacrifice(k)<=0?'disabled':''}>−</button><strong>${magicSacrifice(k)}</strong><button data-magic-sac="${k}:1" ${sacTotal>=magicRules.maxSacrifices||magicSacrificeAvailable(k)<=0?'disabled':''}>+</button></div></div>`).join('')}<div class="subcard compact">${isMortal()?`<b>Estrutura mortal:</b> o HP continua progredindo em +3 + CON por 10 níveis. Magia concede +15 EN por 10 níveis, além dos sacrifícios. HP atual máximo: <b>${hpMax()}</b>.`:`<b>Fragilidade mágica:</b> a progressão de HP por 10 níveis é reduzida em 2. HP atual máximo: <b>${hpMax()}</b>.`}</div></article></div><div class="grid two mechanics-section"><article class="card"><p class="eyebrow">CONCENTRAÇÃO</p><h2>${conc?esc(conc.name):'Nenhuma magia mantida'}</h2>${conc?'<button id="endConcentration">Encerrar concentração</button>':'<p class="muted">Conjurar outra magia de concentração substitui a atual.</p>'}<label><span class="label">Dano recebido para conferir teste</span><input id="concentrationDamage" type="number" min="0" step="1" value="${damage}"></label><div class="subcard">Resistência de CON: <b>DT ${concDt}</b><br><span class="muted compact">Use o maior valor entre 10 e metade do dano recebido. A rolagem continua podendo ser feita no Discord.</span></div></article><article class="card"><p class="eyebrow">REGRAS RÁPIDAS</p><h2>Uso em mesa</h2><div class="stack compact"><div class="subcard">1 magia de círculo por turno; normalmente usa 1 ação.</div><div class="subcard">Ritual: 10 minutos e metade do custo, arredondado para cima até múltiplo de 5.</div><div class="subcard">Componentes: Verbal (V), Somático (S) e Material (M); um foco pode substituir componentes quando a regra permitir.</div><div class="subcard">6º e 7º círculos: 2 usos cada por descanso longo. 8º e 9º: 1 uso cada.</div>${isMortal()?'<div class="subcard">Mortais da Névoa não possuem habilidades divinas; Magia funciona como seu sistema sobrenatural separado.</div>':'<div class="subcard">Personagens mágicos normalmente ficam limitados à segunda estaca (29). Jano, Libitina, Trívia e Somnium mantêm suas passivas e as quatro primeiras habilidades até a estaca 30.</div>'}</div></article></div><section class="mechanics-section"><div class="section-title"><div><p class="eyebrow">GRIMÓRIO / MAGIAS CONHECIDAS</p><h2>Feitiços & truques</h2></div><button id="addSpell" class="primary">Adicionar magia</button></div><p class="muted">No despertar, a referência inicial é 2 truques + 3 magias. Depois disso, novas magias entram conforme forem adquiridas narrativamente.</p><div class="spell-list">${(m.spells||[]).length?(m.spells||[]).map(renderMagicSpell).join(''):'<div class="notice">Nenhuma magia cadastrada.</div>'}</div></section><article class="card mechanics-section"><label><span class="label">Notas de Magia</span><textarea id="magicNotes" rows="6" placeholder="Foco, grimório, professor, peculiaridades, permissões da staff...">${esc(m.notes||'')}</textarea></label></article></section>`;
  }
  function castMagicSpell(id,ritual){
    const sp=state.magic.spells.find(x=>x.id===id);if(!sp)return;const circle=Number(sp.circle)||0,rule=magicCircleRule(circle);if(circle>0&&(circle>state.magic.circle||state.level<(rule?.minLevel||999))){notify('Este círculo ainda não está disponível.');return}
    const remaining=highCircleRemaining(circle);if(remaining!==null&&remaining<=0){notify('Usos deste círculo esgotados até o próximo descanso longo.');return}
    const cost=magicSpellCost(circle,ritual);if(state.currentEnergy<cost){notify('Energia insuficiente.');return}
    setEnergy(state.currentEnergy-cost);if(remaining!==null)state.magic.highCircleUsed[circle]=(Number(state.magic.highCircleUsed[circle])||0)+1;if(sp.concentration)state.magic.concentrationSpellId=sp.id;save();renderSheet();notify(`${ritual?'Ritual':'Magia'} registrado${cost?`: −${cost} EN`:''}.`)
  }
  function bindMagic(){
    const enable=byId('enableMagic');if(enable)enable.onclick=()=>{const wasWithoutEnergy=energyMax()<=0,maxAntes=rawEnergyMax();state.magic.enabled=true;state.magic.castingAttr=state.magic.castingAttr||'fe';ensureMagicStarters();const ganho=rawEnergyMax()-maxAntes;if(isMortal()&&wasWithoutEnergy)state.currentEnergy=rawEnergyMax();else if(ganho>0&&state.currentEnergy!=null&&!state.magic.awakeningEnergyGiven)state.currentEnergy=Number(state.currentEnergy)+ganho;/* o primeiro despertar também enche a Energia atual com o que ganhou; desativar e reativar não repete */state.magic.awakeningEnergyGiven=true;syncCurrentCaps();save();renderSheet();notify(ganho>0?`Sistema de Magia ativado: +${ganho} de Energia máxima.`:'Sistema de Magia ativado.')};
    const disable=byId('disableMagic');if(disable)disable.onclick=()=>{if(!confirm('Desativar Magia? As magias cadastradas serão preservadas, mas os modificadores mágicos deixam de valer.'))return;state.magic.enabled=false;state.magic.concentrationSpellId='';syncCurrentCaps();save();renderSheet()};
    const ca=byId('magicCastingAttr');if(ca)ca.onchange=e=>{state.magic.castingAttr=e.target.value;save();renderSheet()};
    const ci=byId('magicCircle');if(ci)ci.onchange=e=>{state.magic.circle=clamp(Number(e.target.value)||1,1,maxMagicCircleByLevel());save();renderSheet()};
    document.querySelectorAll('[data-magic-sac]').forEach(b=>b.onclick=()=>{const [k,ds]=b.dataset.magicSac.split(':'),d=Number(ds),total=magicSacrificeTotal(),cur=magicSacrifice(k),perAttrMax=Number(magicRules.maxSacrifices||3);if(d>0&&(total>=magicRules.maxSacrifices||cur>=perAttrMax))return;state.magic.sacrifices[k]=clamp(cur+d,0,perAttrMax);syncCurrentCaps();save();renderSheet()});
    const cd=byId('concentrationDamage');if(cd)cd.oninput=e=>{state.magic.concentrationDamage=Math.max(0,Number(e.target.value)||0);save();renderSheet()};
    const ec=byId('endConcentration');if(ec)ec.onclick=()=>{state.magic.concentrationSpellId='';save();renderSheet()};
    const add=byId('addSpell');if(add)add.onclick=()=>{state.magic.spells.push({id:uid('spell'),name:'Nova magia',circle:1,components:{v:false,s:false,m:false},concentration:false,ritual:false,source:'',notes:''});save();renderSheet()};
    document.querySelectorAll('[data-remove-spell]').forEach(b=>b.onclick=()=>{const id=b.dataset.removeSpell;state.magic.spells=state.magic.spells.filter(x=>x.id!==id);if(state.magic.concentrationSpellId===id)state.magic.concentrationSpellId='';save();renderSheet()});
    document.querySelectorAll('[data-spell-field]').forEach(el=>el.onchange=()=>{const [id,field]=el.dataset.spellField.split(':'),sp=state.magic.spells.find(x=>x.id===id);if(!sp)return;sp[field]=field==='circle'?clamp(Number(el.value)||0,0,9):el.value;save();renderSheet()});
    document.querySelectorAll('[data-spell-flag]').forEach(el=>el.onchange=()=>{const [id,flag]=el.dataset.spellFlag.split(':'),sp=state.magic.spells.find(x=>x.id===id);if(!sp)return;sp.components[flag]=el.checked;save();renderSheet()});
    document.querySelectorAll('[data-spell-bool]').forEach(el=>el.onchange=()=>{const [id,field]=el.dataset.spellBool.split(':'),sp=state.magic.spells.find(x=>x.id===id);if(!sp)return;sp[field]=el.checked;save();renderSheet()});
    document.querySelectorAll('[data-cast-spell]').forEach(b=>b.onclick=()=>castMagicSpell(b.dataset.castSpell,b.dataset.ritual==='1'));
    const notes=byId('magicNotes');if(notes)notes.oninput=e=>{state.magic.notes=e.target.value;save()};
  }

  function inventoryCategoryLabel(id){return INVENTORY_CATEGORIES.find(x=>x[0]===id)?.[1]||'Geral'}
  function inventoryCategoryOptions(current){return INVENTORY_CATEGORIES.map(([id,label])=>`<option value="${id}" ${current===id?'selected':''}>${label}</option>`).join('')}
  function imageEditorPreview(imageUrl,label='Imagem'){
    return `<div class="inventory-image-preview ${imageUrl?'has-image':''}">${imageUrl?`<img src="${esc(imageUrl)}" alt="${esc(label)}">`:'<span>sem imagem</span>'}</div>`;
  }
  function renderInventoryItem(it){
    const isConsumable=it.category==='consumivel',isWeapon=it.category==='arma-corpo'||it.category==='arma-distancia',isRanged=it.category==='arma-distancia';
    return `<article class="subcard inventory-item inventory-item-large" data-theme-component="inventory-item" data-theme-frame="inventory-item" data-item-card="${it.id}" data-inventory-kind="${it.category}" data-inventory-name="${esc(String(it.name||'').toLowerCase())}" data-inventory-heritage="${it.isHeritage?'1':'0'}"><div class="inventory-item-head inventory-item-head-large">${imageEditorPreview(it.imageUrl,it.name||'Item')}<div class="inventory-item-title"><div class="row between"><div><span class="inventory-kind-kicker">${inventoryCategoryIcon(it.category)} ${esc(inventoryCategoryLabel(it.category))}</span><input class="weapon-name" data-item-field="${it.id}:name" value="${esc(it.name||'Item')}"></div><button class="danger" data-remove-item="${it.id}">Remover</button></div><div class="row inventory-image-actions"><button type="button" data-upload-item-image="${it.id}">Adicionar imagem</button>${it.imageUrl?`<button type="button" data-clear-item-image="${it.id}">Remover imagem</button>`:''}<label class="toggle-inline"><input type="checkbox" data-item-deck="${it.id}" ${it.showInDeck?'checked':''}> mostrar no baralho</label>${isConsumable?`<button type="button" class="primary" data-consume-item="${it.id}" ${Math.max(0,Number(it.qty)||0)<=0?'disabled':''}>Consumir 1</button>`:''}</div></div></div><div class="grid four compact-fields inventory-item-grid"><label><span class="label">Categoria</span><select data-item-field="${it.id}:category">${inventoryCategoryOptions(it.category)}</select></label><label><span class="label">Quantidade</span><input type="number" min="0" step="1" data-item-field="${it.id}:qty" value="${Math.max(0,Number(it.qty)||0)}"></label>${isWeapon?`<label><span class="label">Atributo da arma</span><select data-item-field="${it.id}:attackAttr"><option value="for" ${it.attackAttr==='for'?'selected':''}>Força</option><option value="des" ${it.attackAttr==='des'?'selected':''}>Destreza</option></select></label><label><span class="label">Metal da arma</span><input data-item-field="${it.id}:material" value="${esc(it.material||'')}" placeholder="Ex.: bronze celestial"></label>`:`<label><span class="label">Material / composição</span><input data-item-field="${it.id}:material" value="${esc(it.material||'')}" placeholder="Opcional"></label><div class="inventory-heritage-box"><span class="label">Herança</span><label class="toggle-inline heritage-inline"><input type="checkbox" data-item-check="${it.id}:isHeritage" ${it.isHeritage?'checked':''}> é herança</label></div>`}</div>${isWeapon?`<div class="grid four compact-fields weapon-item-details"><label><span class="label">Bônus de ataque</span><input type="number" data-item-field="${it.id}:attackBonus" value="${Number(it.attackBonus)||0}"></label><label><span class="label">Dano</span><input data-item-field="${it.id}:damage" value="${esc(it.damage||'')}" placeholder="Ex.: 1d8 + 6"></label>${isRanged?`<label><span class="label">Alcance</span><input data-item-field="${it.id}:range" value="${esc(it.range||'')}" placeholder="Ex.: 24 m"></label>`:'<div></div>'}<div class="inventory-heritage-box"><span class="label">Herança</span><label class="toggle-inline heritage-inline"><input type="checkbox" data-item-check="${it.id}:isHeritage" ${it.isHeritage?'checked':''}> é herança</label></div></div>`:''}<label><span class="label">Efeito curto / informação crucial</span><input data-item-field="${it.id}:effect" value="${esc(it.effect||it.rune||'')}" placeholder="O que deve aparecer no baralho"></label><label><span class="label">Descrição completa do item</span><textarea rows="5" data-item-field="${it.id}:notes" placeholder="Descrição, história, regras completas, observações...">${esc(it.notes||'')}</textarea></label></article>`;
  }

  function renderInventoryTab(){
    const inv=state.inventory,totalDn=(Number(inv.aureus)||0)*100+(Number(inv.denarius)||0);
    return `<section class="tab-pane ${state.activeTab==='inventory'?'':'hidden'}" data-pane="inventory" data-theme-zone="inventory"><section class="inventory-toolbar-card card"><div><p class="eyebrow">NOVO ITEM</p><h2>Adicionar ao inventário</h2><p class="muted compact">A biblioteca de itens fica em destaque logo abaixo. O preenchimento manual continua disponível como opção secundária.</p></div><div class="inventory-toolbar-grid inventory-toolbar-grid--priority"><article class="inventory-import-card"><p class="eyebrow">BIBLIOTECA</p><details class="inventory-library-picker"><summary>Importar item</summary><div class="inventory-library-panel"><p class="muted compact">Escolha um modelo pronto da biblioteca. Depois de adicionar, nome, imagem, notas, quantidade e exibição no baralho continuam editáveis.</p><div class="inventory-library-controls"><select id="inventoryLibrarySelect"><option value="">Escolha um item…</option>${libraryOptions()}</select><button id="addInventoryFromLibrary" class="primary">Adicionar à ficha</button></div></div></details></article><article class="inventory-manual-card"><p class="eyebrow">MANUAL</p><div class="inventory-manual-row"><select id="inventoryAddKind"><option value="weapon-melee">⚔ Arma (corpo a corpo)</option><option value="weapon-ranged">🏹 Arma (à distância)</option><option value="consumivel">✚ Consumível</option><option value="item-magico">✦ Item mágico</option><option value="municao">➶ Munição</option><option value="outro">◈ Outro</option></select><button id="addInventoryByKind" class="ghost">+ Adicionar</button></div><p class="muted compact">Use esta opção quando quiser criar um item do zero.</p></article></div><div class="inventory-filter-row"><input id="inventorySearch" placeholder="Buscar item pelo nome..."><select id="inventoryFilter"><option value="all">Todos</option><option value="weapons">Armas</option><option value="consumivel">Consumíveis</option><option value="item-magico">Itens mágicos</option><option value="heritage">Heranças</option><option value="municao">Munições</option><option value="outro">Outros</option></select></div></section><div class="grid two mechanics-section inventory-ledger"><article class="card"><p class="eyebrow">MOEDAS</p><h2>Aureus & Denários</h2><div class="coin-pair"><label class="coin-card"><span class="label">Aureus</span><input id="invAureus" type="number" min="0" step="1" value="${Number(inv.aureus)||0}"><small>1 aureus = 100 dn</small></label><label class="coin-card"><span class="label">Denários</span><input id="invDenarius" type="number" min="0" step="1" value="${Number(inv.denarius)||0}"><small>Total equivalente: ${totalDn} dn</small></label></div></article><article class="card"><p class="eyebrow">ACERVO</p><h2>Como o inventário funciona</h2><p class="muted">No inventário, os cards ficam maiores e guardam a explicação completa. No <b>baralho de combate</b>, aparecem imagem, categoria, título, metadados curtos e informações cruciais.</p><label><span class="label">Notas gerais de inventário</span><textarea id="inventoryNotes" rows="4" placeholder="Baú, itens emprestados, materiais reservados...">${esc(inv.notes||'')}</textarea></label></article></div><section class="mechanics-section"><div class="section-title"><div><p class="eyebrow">PROTEÇÃO</p><h2>Armadura & escudo</h2></div></div><div class="grid two inventory-filter-target" data-inventory-kind="protection">${renderArmorCard()}${renderShieldCard()}</div></section><article class="card mechanics-section inventory-filter-target" data-inventory-kind="weapons"><div class="section-title"><div><p class="eyebrow">ARMAS</p><h2>Armas & treinamento</h2></div><span class="pill">${state.weapons.length} cadastrada(s)</span></div><p class="muted">Aqui ficam as armas que usam cálculo automático de ataque, dano, material e estacas. Marque uma arma como equipada para ela entrar no baralho de combate.</p><div class="weapon-list">${state.weapons.length?state.weapons.map(renderWeapon).join(''):'<div class="notice">Nenhuma arma cadastrada ainda.</div>'}</div></article><section class="mechanics-section"><div class="section-title"><div><p class="eyebrow">DEMAIS ITENS</p><h2>Consumíveis, itens mágicos, munições & outros</h2></div><span class="pill">${inv.items.length} item(ns)</span></div><div class="inventory-grid inventory-grid-large" style="margin-top:12px">${inv.items.length?inv.items.map(renderInventoryItem).join(''):'<div class="notice wide">Nenhum item cadastrado ainda.</div>'}</div></section></section>`;
  }

  function consumeInventoryItem(id){const inv=state.inventory||defaultInventory(),it=inv.items.find(x=>x.id===id);if(!it||it.category!=='consumivel')return;const qty=Math.max(0,Number(it.qty)||0);if(qty<=0)return;if(qty===1){inv.items=inv.items.filter(x=>x.id!==id);notify(`${it.name||'Consumível'} consumido e removido do inventário.`)}else{it.qty=qty-1;notify(`${it.name||'Consumível'} consumido · ${it.qty} restante(s).`)}save();render();}

  function bindInventory(){
    const inv=state.inventory;
    const au=byId('invAureus');if(au)au.onchange=e=>{inv.aureus=Math.max(0,Number(e.target.value)||0);save();renderSheet()};
    const dn=byId('invDenarius');if(dn)dn.onchange=e=>{inv.denarius=Math.max(0,Number(e.target.value)||0);save();renderSheet()};
    const notes=byId('inventoryNotes');if(notes)notes.oninput=e=>{inv.notes=e.target.value;save()};
    const add=byId('addInventoryByKind');if(add)add.onclick=()=>{const kind=byId('inventoryAddKind')?.value||'outro';if(kind==='weapon-melee'||kind==='weapon-ranged'){const m=material('ferro-aco');state.weapons.push({id:uid('weapon'),name:'Nova arma',type:kind==='weapon-ranged'?'distancia':'corpo-a-corpo',attr:'for',material:'ferro-aco',stakes:0,resistanceCurrent:m.resistance,madeByVulcano:false,attackExtra:0,damageExtra:0,equipped:true,imageUrl:'',isHeritage:false,notes:''})}else{inv.items.push({id:uid('item'),name:kind==='consumivel'?'Novo consumível':kind==='item-magico'?'Novo item mágico':kind==='municao'?'Nova munição':'Novo item',qty:1,category:kind,material:'',rune:'',effect:'',notes:'',imageUrl:'',showInDeck:false,isHeritage:false,attackAttr:'for',attackBonus:0,damage:'',range:''})}save();renderSheet()};
    document.querySelectorAll('[data-remove-item]').forEach(b=>b.onclick=()=>{inv.items=inv.items.filter(x=>x.id!==b.dataset.removeItem);save();renderSheet()});
    document.querySelectorAll('[data-item-field]').forEach(el=>{const handler=()=>{const [id,field]=el.dataset.itemField.split(':'),it=inv.items.find(x=>x.id===id);if(!it)return;let value=el.value;if(field==='qty')value=Math.max(0,Number(value)||0);if(field==='attackBonus')value=Number(value)||0;if(field==='category')value=normalizeInventoryCategory(value);it[field]=value;if(field==='effect')it.rune=value;save();if(['category','qty'].includes(field))renderSheet()};el.onchange=handler;if(el.tagName==='TEXTAREA'||['name','material','effect','notes','damage','range'].includes((el.dataset.itemField||'').split(':')[1]))el.oninput=handler});
    document.querySelectorAll('[data-item-check]').forEach(el=>el.onchange=()=>{const [id,field]=el.dataset.itemCheck.split(':'),it=inv.items.find(x=>x.id===id);if(!it)return;it[field]=el.checked;save();renderSheet()});
    document.querySelectorAll('[data-item-deck]').forEach(el=>el.onchange=()=>{const it=inv.items.find(x=>x.id===el.dataset.itemDeck);if(!it)return;it.showInDeck=el.checked;save();renderSheet()});
    document.querySelectorAll('[data-upload-item-image]').forEach(b=>b.onclick=()=>{const it=inv.items.find(x=>x.id===b.dataset.uploadItemImage);if(!it)return;chooseStoredImage(url=>{const previous=it.imageUrl;it.imageUrl=url;if(!save()){it.imageUrl=previous;return}renderSheet();notify('Imagem do item atualizada.')})});
    document.querySelectorAll('[data-clear-item-image]').forEach(b=>b.onclick=()=>{const it=inv.items.find(x=>x.id===b.dataset.clearItemImage);if(!it)return;it.imageUrl='';save();renderSheet()});
    const libraryBtn=byId('addInventoryFromLibrary');if(libraryBtn)libraryBtn.onclick=()=>{const tpl=libraryItemById(byId('inventoryLibrarySelect')?.value||'');if(!tpl){notify('Escolha um modelo da biblioteca.');return;}applyLibraryTemplate(tpl);save();renderSheet();notify(`Modelo importado: ${tpl.name}.`)};
    const search=byId('inventorySearch'),filter=byId('inventoryFilter');const applyFilter=()=>{const q=String(search?.value||'').trim().toLowerCase(),f=filter?.value||'all';document.querySelectorAll('[data-item-card]').forEach(card=>{const item=inv.items.find(x=>x.id===card.dataset.itemCard),name=String(item?.name||'').toLowerCase();const typeOk=f==='all'||f===item?.category||(f==='heritage'&&item?.isHeritage);card.classList.toggle('hidden',!(typeOk&&(!q||name.includes(q))))});const weaponSection=document.querySelector('[data-inventory-kind="weapons"]');if(weaponSection)weaponSection.classList.toggle('hidden',!(f==='all'||f==='weapons'||f==='heritage'));document.querySelectorAll('[data-weapon-card]').forEach(card=>{const w=state.weapons.find(x=>x.id===card.dataset.weaponCard),name=String(w?.name||'').toLowerCase(),ok=(f==='all'||f==='weapons'||(f==='heritage'&&w?.isHeritage))&&(!q||name.includes(q));card.classList.toggle('hidden',!ok)})};if(search)search.oninput=applyFilter;if(filter)filter.onchange=applyFilter;
    bindArmor();bindShield();bindWeapons();
  }

  function familiarImageSlot(f,index){
    const src=String(f.images?.[index]||''),label=`Foto ${index+1}`;
    return `<div class="familiar-photo-slot ${src?'has-image':''}">${src?`<img src="${esc(src)}" alt="${esc((f.name||'Familiar')+' · '+label)}">`:`<div class="familiar-photo-empty"><span>✦</span><b>${label}</b><small>adicione uma imagem</small></div>`}<div class="familiar-photo-actions"><button type="button" data-familiar-image="${f.id}:${index}">${src?'Alterar':'Adicionar'}</button>${src?`<button type="button" class="danger" data-clear-familiar-image="${f.id}:${index}" aria-label="Remover ${label}">×</button>`:''}</div></div>`;
  }
  function renderFamiliarSkillRows(f,skillLimit){
    if(!skillLimit)return `<div class="familiar-empty-state"><b>Perícias definidas pela staff</b><span>Este tipo de familiar não possui escolhas automáticas de perícia na regra atual.</span></div>`;
    return Array.from({length:skillLimit},(_,i)=>`<label class="familiar-skill-row"><span><b>Perícia ${i+1}</b><small>${i+1}/${skillLimit}</small></span><select data-familiar-skill="${f.id}:${i}"><option value="">Escolha…</option>${skills.map(sk=>`<option ${f.skills?.[i]===sk.name?'selected':''}>${sk.name}</option>`).join('')}</select></label>`).join('');
  }
  function renderFamiliarAbilityGroup(f,type,label){
    const rows=(f.abilities||[]).filter(a=>a.type===type);
    return `<section class="familiar-ability-group" data-ability-kind="${type}"><div class="familiar-panel-heading"><div><b>${label}</b></div><span class="pill">${rows.length}</span></div><div class="familiar-ability-list">${rows.length?rows.map(a=>`<article class="familiar-ability-card"><div class="familiar-ability-title"><input data-familiar-ability-field="${f.id}:${a.id}:name" value="${esc(a.name||'Habilidade')}" aria-label="Nome da habilidade"><select data-familiar-ability-field="${f.id}:${a.id}:type" aria-label="Tipo da habilidade"><option value="passiva" ${a.type==='passiva'?'selected':''}>Passiva</option><option value="ativa" ${a.type==='ativa'?'selected':''}>Ativa</option></select><button type="button" class="danger" data-remove-familiar-ability="${f.id}:${a.id}" aria-label="Remover habilidade">×</button></div><textarea rows="6" class="familiar-ability-description" data-familiar-ability-field="${f.id}:${a.id}:description" placeholder="Descrição, alcance, custo ou efeito…">${esc(a.description||'')}</textarea></article>`).join(''):`<div class="familiar-empty-state"><span>Nenhuma ${label.toLowerCase()} cadastrada.</span></div>`}</div></section>`;
  }
  function renderFamiliarBarding(f){
    const b=Object.assign(defaultFamiliarBarding(),f.barding||{}),src=String(b.imageUrl||'');
    return `<section class="familiar-barding"><div class="familiar-barding-heading"><div><span class="familiar-kicker">MONTARIA</span><h3>Armadura da Montaria <small>· Barda</small></h3></div><label class="toggle-inline"><input type="checkbox" data-familiar-barding-enabled="${f.id}" ${b.enabled?'checked':''}> barda equipada</label></div><div class="familiar-barding-grid"><div class="familiar-barding-media">${src?`<img src="${esc(src)}" alt="Barda de ${esc(f.name||'montaria')}">`:`<div class="familiar-photo-empty"><span>◇</span><b>Imagem da barda</b><small>opcional</small></div>`}<div class="familiar-photo-actions"><button type="button" data-upload-familiar-barding="${f.id}">${src?'Alterar':'Adicionar imagem'}</button>${src?`<button type="button" class="danger" data-clear-familiar-barding="${f.id}">Remover</button>`:''}</div></div><div class="familiar-barding-fields"><div class="grid two compact-fields"><label><span class="label">Nome da barda</span><input data-familiar-barding-field="${f.id}:name" value="${esc(b.name)}" placeholder="Ex.: Barda de Prata Lunar"></label><label><span class="label">Tipo</span><input data-familiar-barding-field="${f.id}:type" value="${esc(b.type)}" placeholder="Leve, pesada, personalizada…"></label><label><span class="label">Defesa / CA</span><input type="number" min="0" data-familiar-barding-field="${f.id}:defense" value="${Number(b.defense)||0}"></label><label><span class="label">Material</span><input data-familiar-barding-field="${f.id}:material" value="${esc(b.material)}" placeholder="Material principal"></label></div><label><span class="label">Efeitos</span><textarea rows="3" data-familiar-barding-field="${f.id}:effects" placeholder="Bônus, resistências, propriedades especiais…">${esc(b.effects)}</textarea></label><label><span class="label">Sela / equipamento</span><textarea rows="2" data-familiar-barding-field="${f.id}:equipment" placeholder="Sela, alforjes, arreios e outros equipamentos da montaria…">${esc(b.equipment)}</textarea></label></div></div></section>`;
  }
  function renderFamiliarCard(f){
    const rule=familiarTypeRule(f.type),mx=familiarHpMax(f),spent=familiarAttrSpent(f),skillLimit=familiarSkillLimit(f),mount=f.type==='montaria',legend=f.type==='lendario',companion=f.type==='companion',attrLimit=companion?clamp(Number(f.companionAttributePoints)||0,0,60):Number(rule.attributePoints||5),current=clamp(Number(f.currentHp)||0,0,mx),hpPct=mx?clamp(current/mx*100,0,100):0;
    const route=fameTotal()>=50?'Fama ≥50':f.knownVip?'Conhecido + VIP':'rota social pendente';
    const narrative=f.type==='narrativo',photoCount=(f.images||[]).filter(Boolean).length,showCount=Math.min(6,Math.max(1,photoCount));
    return `<article class="familiar-card familiar-sheet ${f.active?'active':''}" data-theme-component="familiar" data-theme-frame="familiar" data-familiar-id="${esc(f.id)}" data-narrative="${narrative}"><details class="familiar-fold" ${f.collapsed?"":"open"}><summary class="familiar-summary"><span class="familiar-summary-image">${f.images?.[0]?`<img src="${esc(f.images[0])}" alt="">`:"✦"}</span><span class="familiar-summary-info"><b>${esc(f.name||"Novo familiar")}</b><small>${esc(f.origin||rule.name)}${narrative?" · sem estatísticas":` · ${current}/${mx} HP`}</small></span><span class="familiar-summary-arrow" aria-hidden="true">⌄</span></summary><div class="familiar-fold-body"><div class="familiar-sheet-toolbar"><div><span class="familiar-kicker">FICHA DO FAMILIAR</span><span class="pill ${f.active?'good':''}">${esc(rule.name)}${f.active?' · em missão':''}</span></div><button class="danger familiar-remove" type="button" data-remove-familiar="${f.id}">Remover familiar</button></div><div class="familiar-sheet-head"><section class="familiar-identity-panel"><div class="familiar-name-grid"><label><span class="label">Nome do familiar</span><input class="weapon-name familiar-name" data-familiar-field="${f.id}:name" value="${esc(f.name||'Familiar')}"></label><label><span class="label">Espécie / descrição</span><input data-familiar-field="${f.id}:species" value="${esc(f.species||'')}" placeholder="Ex.: Alicórnio, lobo, corvo…"></label></div><div class="grid two compact-fields familiar-type-grid"><label><span class="label">Categoria</span><select data-familiar-field="${f.id}:type"><option value="auxiliar" ${f.type==='auxiliar'?'selected':''}>Auxiliar</option><option value="montaria" ${f.type==='montaria'?'selected':''}>Montaria</option><option value="lendario" ${f.type==='lendario'?'selected':''}>Lendário</option><option value="companion" ${f.type==='companion'?'selected':''}>Companion</option><option value="narrativo" ${narrative?'selected':''}>Familiar narrativo</option></select></label><label><span class="label">Na missão</span><select data-familiar-field="${f.id}:active"><option value="0" ${!f.active?'selected':''}>Não</option><option value="1" ${f.active?'selected':''}>Sim</option></select></label><label><span class="label">Origem / Prole</span><select data-familiar-field="${f.id}:origin"><option value="" ${!f.origin?"selected":""}>Comum / outra</option><option value="Silvano" ${f.origin==="Silvano"?"selected":""}>Silvano</option><option value="Ceres" ${f.origin==="Ceres"?"selected":""}>Ceres</option><option value="Recompensa" ${f.origin==="Recompensa"?"selected":""}>Recompensa</option><option value="Outra habilidade" ${f.origin==="Outra habilidade"?"selected":""}>Outra habilidade</option></select></label><label><span class="label">Habilidade de origem</span><input data-familiar-field="${f.id}:sourceAbility" value="${esc(f.sourceAbility||"")}" placeholder="Nome da habilidade"></label></div>${companion?`<div class="familiar-panel" style="margin-top:12px"><div class="familiar-panel-heading"><div><span class="familiar-kicker">COMPANION</span><b>Configuração mecânica</b></div></div><p class="muted compact">O HP máximo não pode ultrapassar metade do HP máximo do personagem principal (${Math.floor(hpMax()/2)}). Atributos, perícias e referências de combate são configuráveis conforme as regras concedidas ao personagem.</p><div class="grid two compact-fields"><label><span class="label">HP máximo (até ${Math.floor(hpMax()/2)})</span><input type="number" min="1" max="${Math.max(1,Math.floor(hpMax()/2))}" data-companion-field="${f.id}:companionHpMax" value="${mx}"></label><label><span class="label">Pontos de atributos disponíveis</span><input type="number" min="0" max="60" data-companion-field="${f.id}:companionAttributePoints" value="${attrLimit}"></label><label><span class="label">Quantidade de perícias</span><input type="number" min="0" max="26" data-companion-field="${f.id}:companionSkillCount" value="${skillLimit}"></label><label><span class="label">Ações por turno</span><input type="number" min="0" max="10" data-companion-field="${f.id}:companionActions" value="${Number(f.companionActions)??1}"></label><label><span class="label">Bônus de acerto</span><input type="number" min="-50" max="50" data-companion-field="${f.id}:companionAttackBonus" value="${Number(f.companionAttackBonus)||0}"></label><label><span class="label">Dado de dano</span><input data-companion-field="${f.id}:companionDamageDie" value="${esc(f.companionDamageDie||'1d6')}" placeholder="Ex.: 1d8 + Força"></label></div><label><span class="label">Observações mecânicas</span><textarea rows="2" data-companion-field="${f.id}:companionNotes" placeholder="Regras de ação, acerto, dano ou treinamento...">${esc(f.companionNotes||'')}</textarea></label></div>`:''}${legend?`<label class="familiar-legendary-hp"><span class="label">HP máximo definido pela staff</span><input type="number" min="1" data-familiar-field="${f.id}:legendaryHpMax" value="${Number(f.legendaryHpMax)||0}"></label>`:''}<div class="familiar-hp-hero"><div class="familiar-hp-number"><span>HP</span><strong>${current}</strong><small>/ ${mx}</small></div><div class="familiar-hp-control"><div class="familiar-hp-track" aria-label="HP ${current} de ${mx}"><i style="width:${hpPct}%"></i></div><div class="familiar-hp-actions"><button data-familiar-hp="${f.id}:-5">−5</button><button data-familiar-hp="${f.id}:-1">−1</button><button data-familiar-hp="${f.id}:1">+1</button><button data-familiar-hp="${f.id}:5">+5</button><input type="number" data-familiar-hp-manual="${f.id}" placeholder="± HP" aria-label="Ajuste manual de HP"><button data-familiar-hp-apply="${f.id}">Aplicar</button></div>${!legend?companion?`<small>Limite: metade do HP máximo do personagem principal (${Math.floor(hpMax()/2)})</small>`:`<small>${rule.hpBase} base + ${rule.hpPerTen} a cada 10 níveis do dono</small>`:'<small>Valor máximo definido pela staff.</small>'}</div></div></section><section class="familiar-gallery-panel"><div class="familiar-panel-heading"><div><span class="familiar-kicker">GALERIA</span><b>Referências visuais</b></div><span class="muted compact">${photoCount}/6 fotos</span></div><div class="familiar-gallery familiar-gallery-count-${showCount}">${Array.from({length:showCount},(_,i)=>familiarImageSlot(f,i)).join("")}</div>${photoCount<6?`<button type="button" class="familiar-add-photo" data-familiar-image="${f.id}:${photoCount}">+ Adicionar imagem</button>`:""}</section></div><div class="familiar-sheet-body"><aside class="familiar-sheet-left">${!legend?`<section class="familiar-panel"><div class="familiar-panel-heading"><div><span class="familiar-kicker">STATUS</span><b>Atributos</b></div><span class="pill ${spent>attrLimit?'warn':''}">${spent}/${attrLimit} pts</span></div><div class="familiar-attribute-list">${ATTRS.map(([k,a,label])=>`<div class="familiar-attribute-row"><div><b>${a}</b><small>${label}</small></div><strong>${Number(f.attributes?.[k])||0}</strong><div class="familiar-attribute-stepper"><button data-familiar-attr="${f.id}:${k}:-1" aria-label="Diminuir ${a}">−</button><button data-familiar-attr="${f.id}:${k}:1" ${(spent>=attrLimit||Number(f.attributes?.[k])>=5)?'disabled':''} aria-label="Aumentar ${a}">+</button></div></div>`).join('')}</div></section><section class="familiar-panel"><div class="familiar-panel-heading"><div><span class="familiar-kicker">TREINO</span><b>Perícias</b></div><span class="pill">${skillLimit}</span></div><div class="familiar-skill-list">${renderFamiliarSkillRows(f,skillLimit)}</div></section>`:`<section class="familiar-panel"><div class="familiar-panel-heading"><div><span class="familiar-kicker">LENDÁRIO</span><b>Estatísticas da staff</b></div></div><div class="notice">Familiares Lendários têm estatísticas definidas pela staff, <b>2 ações</b> e uso normalmente limitado a uma missão/ocasião. A ficha preserva essa regra e não inventa atributos para eles.</div><label><span class="label">Ocasião / condição de uso</span><input data-familiar-field="${f.id}:legendaryOccasion" value="${esc(f.legendaryOccasion||'')}"></label><label class="toggle-inline familiar-used-toggle"><input type="checkbox" data-familiar-legendary-used="${f.id}" ${f.legendaryUsed?'checked':''}> uso desta ocasião já consumido</label></section>`}</aside><section class="familiar-sheet-right"><section class="familiar-panel familiar-abilities-panel"><div class="familiar-panel-heading"><div><span class="familiar-kicker">PODERES</span><b>Habilidades</b></div><button type="button" class="primary small-btn" data-add-familiar-ability="${f.id}">+ Adicionar habilidade</button></div><div class="familiar-ability-columns">${renderFamiliarAbilityGroup(f,'passiva','Passivas')}${renderFamiliarAbilityGroup(f,'ativa','Ativas')}</div></section>${companion?`<section class="familiar-panel"><div class="familiar-panel-heading"><div><span class="familiar-kicker">REFERÊNCIA RÁPIDA</span><b>Combate do Companion</b></div></div><div class="quick-fact-list"><div><span>HP</span><b>${current} / ${mx}</b></div><div><span>Ações por turno</span><b>${Number(f.companionActions)??1}</b></div><div><span>Bônus de acerto</span><b>${Number(f.companionAttackBonus)>=0?'+':''}${Number(f.companionAttackBonus)||0}</b></div><div><span>Dado de dano</span><b>${esc(f.companionDamageDie||'1d6')}</b></div><div><span>Atributos</span><b>${spent}/${attrLimit}</b></div><div><span>Perícias</span><b>${(f.skills||[]).filter(Boolean).length}/${skillLimit}</b></div></div></section>`:''}<section class="familiar-panel familiar-notes-panel"><div class="familiar-panel-heading"><div><span class="familiar-kicker">REGISTRO</span><b>Aparência, vínculo & notas</b></div></div><textarea rows="5" data-familiar-field="${f.id}:notes" placeholder="Temperamento, vínculo com o dono, aparência, comandos, observações de mesa…">${esc(f.notes||'')}</textarea></section></section></div>${mount?renderFamiliarBarding(f):''}</div></details></article>`;
  }
  function renderFamiliarsTab(){
    const fs=state.familiars||defaultFamiliars(),commons=familiarActiveCommons(),legs=familiarActiveLegendaries(),hasMount=(fs.entries||[]).some(f=>f.type==='montaria'),companionSection=fs.activeSection==='companion';
    return `<section class="tab-pane ${state.activeTab==='familiars'?'':'hidden'}" data-pane="familiars" data-theme-zone="familiars"><div class="section-title"><div><p class="eyebrow">FAMILIARES</p><h2>Companheiros, montarias & lendários</h2></div><div class="row"><span class="pill ${commons.length<=2?'good':'warn'}">Comuns em missão ${commons.length}/2</span><span class="pill">Lendários ativos ${legs.length}</span>${companionSection?'<button id="addCompanion" class="primary">+ Companion</button>':'<button id="addFamiliar" class="primary">+ Familiar</button>'}</div></div><nav class="row mechanics-section" aria-label="Categorias de familiares" style="margin:14px 0 4px;gap:10px"><button type="button" class="${!companionSection?'primary':''}" data-familiar-section="familiars" aria-pressed="${!companionSection}">Familiares</button><button type="button" class="${companionSection?'primary':''}" data-familiar-section="companion" aria-pressed="${companionSection}">Companion</button>${[["all","Todos"],["montaria","Montarias"],["auxiliar","Auxiliares"],["prole","Prole"],["lendario","Lendários"],["narrativo","Narrativos"]].map(([k,label])=>`<button type="button" class="${fs.activeSection===k?"primary":""}" data-familiar-filter="${k}" aria-pressed="${fs.activeSection===k}">${label}</button>`).join("")}</nav><div class="notice" style="margin-top:12px">${companionSection?'Companions possuem HP máximo limitado à metade do personagem principal. Configure manualmente atributos, perícias, ações, acerto e dano conforme a concessão da mesa.':'Até 2 familiares comuns podem acompanhar uma missão; se houver dois, pelo menos um deve ser Montaria ou superior. Lendários ficam fora desse limite comum. Auxiliares: 15 HP +5/10 níveis, 5 pontos de atributo, 1 perícia. Montarias: 40 HP +5/10 níveis, 5 pontos, 2 perícias e agem logo após o dono.'}</div>${!companionSection&&hasMount&&!fs.mountFameClaimed?`<article class="card mechanics-section"><div class="row between"><div><p class="eyebrow">FAMA DE MONTARIA</p><h3>+10 Fama por possuir uma Montaria</h3><p class="muted compact">Use uma única vez quando a concessão for confirmada. A ficha não retira Fama automaticamente se a montaria deixar de acompanhar uma missão.</p></div><button id="claimMountFame" class="primary">Registrar +10 Fama</button></div></article>`:!companionSection&&hasMount&&fs.mountFameClaimed?'<div class="pill good mechanics-section">+10 Fama de Montaria já registrada</div>':''}<div class="familiar-list mechanics-section">${fs.entries.filter(f=>fs.activeSection==='all'||fs.activeSection==='familiars'?true:fs.activeSection==='prole'?!!f.origin&&['Silvano','Ceres','Outra habilidade'].includes(f.origin):fs.activeSection==='companion'?f.type==='companion':f.type===fs.activeSection).length?fs.entries.filter(f=>fs.activeSection==='all'||fs.activeSection==='familiars'?true:fs.activeSection==='prole'?!!f.origin&&['Silvano','Ceres','Outra habilidade'].includes(f.origin):fs.activeSection==='companion'?f.type==='companion':f.type===fs.activeSection).map(renderFamiliarCard).join(''):'<div class="notice">Nenhum familiar cadastrado.</div>'}</div><article class="card mechanics-section"><label><span class="label">Notas gerais de Familiares</span><textarea id="familiarsNotes" rows="5" placeholder="Regras especiais, cuidados, alojamento, permissões...">${esc(fs.notes||'')}</textarea></label></article></section>`;
  }
  function bindFamiliars(){
    const fs=state.familiars;
    document.querySelectorAll('[data-familiar-section]').forEach(btn=>btn.onclick=()=>{fs.activeSection=btn.dataset.familiarSection==='companion'?'companion':'all';save();renderSheet()});
    document.querySelectorAll('.familiar-fold').forEach(el=>el.ontoggle=()=>{const id=el.closest('[data-familiar-id]')?.dataset.familiarId,f=fs.entries.find(x=>x.id===id);if(f){f.collapsed=!el.open;save()}});
    document.querySelectorAll('[data-companion-field]').forEach(el=>{const handler=()=>{const [id,key]=el.dataset.companionField.split(':'),f=fs.entries.find(x=>x.id===id);if(!f)return;let v=el.value;if(key==='companionHpMax')v=clamp(Math.floor(Number(v)||1),1,Math.max(1,Math.floor(hpMax()/2)));else if(key==='companionAttributePoints')v=clamp(Math.floor(Number(v)||0),0,60);else if(key==='companionSkillCount'){v=clamp(Math.floor(Number(v)||0),0,26);f.skills=(f.skills||[]).slice(0,v)}else if(key==='companionActions')v=clamp(Math.floor(Number(v)||0),0,10);else if(key==='companionAttackBonus')v=clamp(Number(v)||0,-50,50);f[key]=v;syncCurrentCaps();save();renderSheet()};el.onchange=handler;if(el.tagName==='TEXTAREA'||el.dataset.companionField.endsWith('DamageDie'))el.oninput=()=>{const [id,key]=el.dataset.companionField.split(':'),f=fs.entries.find(x=>x.id===id);if(f){f[key]=el.value;save()}}});
    document.querySelectorAll('[data-familiar-filter]').forEach(b=>b.onclick=()=>{fs.activeSection=b.dataset.familiarFilter;save();renderSheet()});
    const add=byId('addFamiliar');if(add)add.onclick=()=>{fs.entries.push(defaultFamiliar('auxiliar'));syncCurrentCaps();save();renderSheet()};
    const addCompanion=byId('addCompanion');if(addCompanion)addCompanion.onclick=()=>{fs.entries.push(defaultFamiliar('companion'));syncCurrentCaps();save();renderSheet()};
    const claim=byId('claimMountFame');if(claim)claim.onclick=()=>{if(fs.mountFameClaimed)return;state.roma.fameEntries=state.roma.fameEntries||[];state.roma.fameEntries.push({id:uid('fame'),source:'Posse de Montaria',discordLink:'',amount:10,notes:'Bônus de Fama por possuir uma Montaria.'});state.roma.fame=fameTotal();fs.mountFameClaimed=true;save();renderSheet();notify('+10 Fama de Montaria registrada no histórico.')};
    document.querySelectorAll('[data-remove-familiar]').forEach(b=>b.onclick=()=>{if(!confirm('Remover este familiar da ficha? Esta ação não pode ser desfeita.'))return;fs.entries=fs.entries.filter(f=>f.id!==b.dataset.removeFamiliar);save();renderSheet()});
    document.querySelectorAll('[data-familiar-field]').forEach(el=>{const handler=()=>{const [id,field]=el.dataset.familiarField.split(':'),f=fs.entries.find(x=>x.id===id);if(!f)return;let v=el.value;if(field==='active'){v=v==='1';if(v&&!canActivateFamiliar(f)){notify('Limite: dois comuns, e dois Auxiliares não podem ficar ativos juntos.');el.value='0';return}}if(field==='type'){if(!['auxiliar','montaria','lendario','companion','narrativo'].includes(v))v='auxiliar';if(f.active&&v!=='lendario'&&v!=='companion'&&!canActivateFamiliar({...f,type:v})){notify('Essa troca deixaria a missão com familiares comuns acima do limite ou com dois Auxiliares ativos.');el.value=f.type;return}f.skills=(f.skills||[]).slice(0,v==='auxiliar'?1:v==='montaria'?2:v==='companion'?clamp(Number(f.companionSkillCount)||0,0,26):v==='narrativo'?0:6)}if(field==='origin'&&v==='Ceres'){f.type='narrativo';f.active=false}else if(field==='origin'&&v==='Silvano'&&f.type==='narrativo'){f.type='auxiliar'}if(field==='type'&&v==='narrativo')f.active=false;if(field==='legendaryHpMax')v=Math.max(0,Number(v)||0);f[field]=v;syncCurrentCaps();save();renderSheet()};el.onchange=handler;if(el.tagName==='TEXTAREA'||['name','species','legendaryOccasion'].includes(fieldFrom(el)))el.oninput=()=>{const [id,field]=el.dataset.familiarField.split(':'),f=fs.entries.find(x=>x.id===id);if(f){f[field]=el.value;save()}}});
    document.querySelectorAll('[data-familiar-attr]').forEach(b=>b.onclick=()=>{const [id,k,d]=b.dataset.familiarAttr.split(':'),f=fs.entries.find(x=>x.id===id);if(!f)return;const delta=Number(d),rule=familiarTypeRule(f.type),limit=f.type==='companion'?clamp(Number(f.companionAttributePoints)||0,0,60):Number(rule.attributePoints||5);if(delta>0&&(familiarAttrSpent(f)>=limit||Number(f.attributes[k])>=5))return;if(delta<0&&Number(f.attributes[k])<=0)return;f.attributes[k]=clamp((Number(f.attributes[k])||0)+delta,0,5);save();renderSheet()});
    document.querySelectorAll('[data-familiar-skill]').forEach(el=>el.onchange=()=>{const [id,i]=el.dataset.familiarSkill.split(':'),f=fs.entries.find(x=>x.id===id);if(!f)return;f.skills=f.skills||[];f.skills[Number(i)]=el.value;f.skills=[...new Set(f.skills.filter(Boolean))];save();renderSheet()});
    document.querySelectorAll('[data-familiar-hp]').forEach(b=>b.onclick=()=>{const i=b.dataset.familiarHp.lastIndexOf(':'),id=b.dataset.familiarHp.slice(0,i),delta=Number(b.dataset.familiarHp.slice(i+1)),f=fs.entries.find(x=>x.id===id);if(!f)return;f.currentHp=clamp((Number(f.currentHp)||0)+delta,0,familiarHpMax(f));save();renderSheet()});
    document.querySelectorAll('[data-familiar-hp-apply]').forEach(b=>{const apply=()=>{const id=b.dataset.familiarHpApply,f=fs.entries.find(x=>x.id===id),inp=document.querySelector(`[data-familiar-hp-manual="${id}"]`);if(!f||!inp)return;const v=Number(inp.value);if(!Number.isFinite(v))return;f.currentHp=clamp((Number(f.currentHp)||0)+v,0,familiarHpMax(f));inp.value='';save();renderSheet()};b.onclick=apply;const inp=document.querySelector(`[data-familiar-hp-manual="${b.dataset.familiarHpApply}"]`);if(inp)inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();apply()}}});
    document.querySelectorAll('[data-familiar-image]').forEach(b=>b.onclick=()=>{const [id,i]=b.dataset.familiarImage.split(':'),f=fs.entries.find(x=>x.id===id);if(!f)return;chooseStoredImage(url=>{f.images=Array.from({length:6},(_,n)=>String(f.images?.[n]||''));const previous=f.images[Number(i)]||'';f.images[Number(i)]=url;if(!save()){f.images[Number(i)]=previous;return}renderSheet();notify('Foto do familiar atualizada.')},560,110000)});
    document.querySelectorAll('[data-clear-familiar-image]').forEach(b=>b.onclick=()=>{const [id,i]=b.dataset.clearFamiliarImage.split(':'),f=fs.entries.find(x=>x.id===id);if(!f)return;f.images=Array.from({length:6},(_,n)=>String(f.images?.[n]||''));f.images.splice(Number(i),1);f.images=f.images.filter(Boolean);save();renderSheet()});
    document.querySelectorAll('[data-add-familiar-ability]').forEach(b=>b.onclick=()=>{const f=fs.entries.find(x=>x.id===b.dataset.addFamiliarAbility);if(!f)return;f.abilities=Array.isArray(f.abilities)?f.abilities:[];f.abilities.push(defaultFamiliarAbility('passiva'));save();renderSheet()});
    document.querySelectorAll('[data-remove-familiar-ability]').forEach(b=>b.onclick=()=>{const i=b.dataset.removeFamiliarAbility.indexOf(':'),id=b.dataset.removeFamiliarAbility.slice(0,i),aid=b.dataset.removeFamiliarAbility.slice(i+1),f=fs.entries.find(x=>x.id===id);if(!f)return;f.abilities=(f.abilities||[]).filter(a=>a.id!==aid);save();renderSheet()});
    document.querySelectorAll('.familiar-ability-description').forEach(el=>{const resize=()=>{el.style.height='auto';el.style.height=Math.max(145,Math.min(el.scrollHeight+2,640))+'px'};resize();el.addEventListener('input',resize)});
    document.querySelectorAll('[data-familiar-ability-field]').forEach(el=>{const handler=()=>{const parts=el.dataset.familiarAbilityField.split(':'),id=parts[0],aid=parts[1],field=parts[2],f=fs.entries.find(x=>x.id===id),a=f?.abilities?.find(x=>x.id===aid);if(!a)return;let value=el.value;if(field==='type')value=value==='ativa'?'ativa':'passiva';a[field]=value;save();if(field==='type')renderSheet()};el.onchange=handler;if(el.tagName==='TEXTAREA'||el.dataset.familiarAbilityField.endsWith(':name'))el.oninput=handler});
    document.querySelectorAll('[data-familiar-barding-enabled]').forEach(el=>el.onchange=()=>{const f=fs.entries.find(x=>x.id===el.dataset.familiarBardingEnabled);if(!f)return;f.barding=Object.assign(defaultFamiliarBarding(),f.barding||{});f.barding.enabled=el.checked;save();renderSheet()});
    document.querySelectorAll('[data-familiar-barding-field]').forEach(el=>{const handler=()=>{const [id,field]=el.dataset.familiarBardingField.split(':'),f=fs.entries.find(x=>x.id===id);if(!f)return;f.barding=Object.assign(defaultFamiliarBarding(),f.barding||{});let value=el.value;if(field==='defense')value=Math.max(0,Number(value)||0);f.barding[field]=value;save()};el.onchange=handler;if(el.tagName==='TEXTAREA'||['name','type','material'].includes(el.dataset.familiarBardingField.split(':')[1]))el.oninput=handler});
    document.querySelectorAll('[data-upload-familiar-barding]').forEach(b=>b.onclick=()=>{const f=fs.entries.find(x=>x.id===b.dataset.uploadFamiliarBarding);if(!f)return;f.barding=Object.assign(defaultFamiliarBarding(),f.barding||{});chooseStoredImage(url=>{const previous=f.barding.imageUrl;f.barding.imageUrl=url;if(!save()){f.barding.imageUrl=previous;return}renderSheet();notify('Imagem da barda atualizada.')},560,110000)});
    document.querySelectorAll('[data-clear-familiar-barding]').forEach(b=>b.onclick=()=>{const f=fs.entries.find(x=>x.id===b.dataset.clearFamiliarBarding);if(!f)return;f.barding=Object.assign(defaultFamiliarBarding(),f.barding||{});f.barding.imageUrl='';save();renderSheet()});
    document.querySelectorAll('[data-familiar-knownvip]').forEach(el=>el.onchange=()=>{const f=fs.entries.find(x=>x.id===el.dataset.familiarKnownvip);if(f){f.knownVip=el.checked;save();renderSheet()}});
    document.querySelectorAll('[data-familiar-approved]').forEach(el=>el.onchange=()=>{const f=fs.entries.find(x=>x.id===el.dataset.familiarApproved);if(f){f.staffApproved=el.checked;save();renderSheet()}});
    document.querySelectorAll('[data-familiar-legendary-used]').forEach(el=>el.onchange=()=>{const f=fs.entries.find(x=>x.id===el.dataset.familiarLegendaryUsed);if(f){f.legendaryUsed=el.checked;save();renderSheet()}});
    const notes=byId('familiarsNotes');if(notes)notes.oninput=e=>{fs.notes=e.target.value;save()};
  }
  function fieldFrom(el){return el?.dataset?.familiarField?.split(':')?.[1]||''}

  function fameTotal(){return (state.roma?.fameEntries||[]).reduce((t,x)=>t+(Number(x.amount)||0),0)}
  function fameBand(){const v=fameTotal();return (romaRules.fameBands||[]).find(b=>v>=b.min&&v<=b.max)||{name:'Sem faixa',summary:''}}
  function affinityGrandTotal(){return (state.roma?.affinityEntries||[]).reduce((t,x)=>t+(Number(x.amount)||0),0)}
  function affinityTotals(){const map=new Map();for(const x of state.roma?.affinityEntries||[]){const target=(x.target||'').trim()||'Sem alvo';map.set(target,(map.get(target)||0)+(Number(x.amount)||0))}return [...map.entries()].map(([target,value])=>({target,value:clamp(value,-100,100)})).sort((a,b)=>a.target.localeCompare(b.target,'pt-BR'))}
  function affinityMark(v){v=clamp(Number(v)||0,-100,100);if(v>=100)return '+100';if(v>=60)return '+60 a +99';if(v>=30)return '+30 a +59';if(v>=0)return '0 a +29';if(v>=-25)return '−25 a −1';if(v>=-50)return '−50 a −26';return '−100 a −51'}
  function rankById(kind,id){const rows=kind==='religio'?romaRules.religioRanks:romaRules.legionRanks;return (rows||[]).find(r=>r.id===id)||null}
  function renderRomaEntry(kind,x){const labels={title:'Título / honra',perm:'Permissão / acesso',deed:'Feito / marco'};return `<div class="subcard roma-entry"><div class="row between"><b>${labels[kind]}</b><button class="danger" data-remove-roma-entry="${kind}:${x.id}">Remover</button></div><div class="grid two compact-fields"><label><span class="label">Nome</span><input data-roma-entry="${kind}:${x.id}:name" value="${esc(x.name||'')}"></label><label><span class="label">Fonte / concessão</span><input data-roma-entry="${kind}:${x.id}:source" value="${esc(x.source||'')}"></label><label class="wide"><span class="label">Notas</span><input data-roma-entry="${kind}:${x.id}:notes" value="${esc(x.notes||'')}"></label></div></div>`}
  function renderRomaTab(){
    const r=state.roma||defaultRoma(),total=fameTotal(),band=fameBand(),leg=rankById('legion',r.legionRank),rel=rankById('religio',r.religioRank),canRebento=total>=100,affTotals=affinityTotals(),affGrand=affinityGrandTotal();
    const fameRows=(r.fameEntries||[]).map(x=>`<div class="subcard ledger-row"><div class="grid four compact-fields"><label><span class="label">Onde conseguiu</span><input data-fame-entry="${x.id}:source" value="${esc(x.source||'')}" placeholder="Missão, chegada, evento..."></label><label><span class="label">Fama</span><input type="number" step="1" data-fame-entry="${x.id}:amount" value="${Number(x.amount)||0}"></label><label><span class="label">Link da mensagem no Discord</span><input data-fame-entry="${x.id}:discordLink" value="${esc(x.discordLink||'')}" placeholder="https://discord.com/channels/..."></label><label><span class="label">Observação</span><input data-fame-entry="${x.id}:notes" value="${esc(x.notes||'')}"></label></div><div class="row" style="justify-content:flex-end;margin-top:8px"><button class="danger" data-remove-fame-entry="${x.id}">Remover</button></div></div>`).join('');
    const affRows=(r.affinityEntries||[]).map(x=>`<div class="subcard ledger-row"><div class="grid five compact-fields"><label><span class="label">Afinidade com</span><input data-affinity-entry="${x.id}:target" value="${esc(x.target||'')}" placeholder="Deus ou figura importante"></label><label><span class="label">Onde conseguiu</span><input data-affinity-entry="${x.id}:source" value="${esc(x.source||'')}" placeholder="Missão, cena, evento..."></label><label><span class="label">Valor</span><input type="number" step="1" data-affinity-entry="${x.id}:amount" value="${Number(x.amount)||0}"></label><label><span class="label">Link da mensagem no Discord</span><input data-affinity-entry="${x.id}:discordLink" value="${esc(x.discordLink||'')}" placeholder="https://discord.com/channels/..."></label><label><span class="label">Observação</span><input data-affinity-entry="${x.id}:notes" value="${esc(x.notes||'')}"></label></div><div class="row" style="justify-content:flex-end;margin-top:8px"><button class="danger" data-remove-affinity-entry="${x.id}">Remover</button></div></div>`).join('');
    return `<section class="tab-pane ${state.activeTab==='roma'?'':'hidden'}" data-pane="roma" data-theme-zone="roma"><div class="grid two"><article class="card"><div class="row between"><div><p class="eyebrow">FAMA</p><h2>${band.name}</h2><p class="muted">${band.summary}</p></div><div class="big-stat">${total}</div></div><p class="muted compact">A Fama é calculada pelo histórico abaixo. Cada ganho ou perda fica registrado com sua origem.</p>${canRebento?`<label class="toggle-inline" style="margin-top:12px"><input id="rebentoApproved" type="checkbox" ${r.rebentoApproved?'checked':''}> requisitos narrativos de Rebento aprovados</label>${!r.rebentoApproved?'<div class="notice" style="margin-top:10px">100 pontos tornam o personagem elegível, mas o título não é concedido só pelos pontos.</div>':'<div class="pill good" style="margin-top:10px">Rebento de Roma Aeterna confirmado</div>'}`:''}</article><article class="card"><p class="eyebrow">CARGOS & RENDA</p><div class="grid two"><label><span class="label">Patente na Legião</span><select id="legionRank">${(romaRules.legionRanks||[]).map(x=>`<option value="${x.id}" ${r.legionRank===x.id?'selected':''}>${x.name}</option>`).join('')}</select></label><label><span class="label">Patente na Religio</span><select id="religioRank">${(romaRules.religioRanks||[]).map(x=>`<option value="${x.id}" ${r.religioRank===x.id?'selected':''}>${x.name}</option>`).join('')}</select></label></div>${leg?.detail?`<div class="subcard compact" style="margin-top:10px"><b>Legião:</b> ${leg.detail}</div>`:''}${rel?.detail?`<div class="subcard compact" style="margin-top:8px"><b>Religio:</b> ${rel.detail}</div>`:''}<div class="grid three compact-fields" style="margin-top:12px"><label><span class="label">Trabalho / função</span><input id="romaJob" value="${esc(r.job||'')}" placeholder="Opcional"></label><label><span class="label">Salário</span><input id="romaJobSalary" type="number" min="0" value="${Number(r.jobSalary)||0}"></label><label><span class="label">Período</span><input id="romaJobPeriod" value="${esc(r.jobPeriod||'')}" placeholder="semana, ação..."></label></div></article></div>
    <section class="mechanics-section"><div class="section-title"><div><p class="eyebrow">HISTÓRICO DE FAMA</p><h2>De onde vieram os pontos</h2></div><button id="addFameEntry" class="primary">+ Registro de fama</button></div><div class="stack">${fameRows||'<div class="notice">Nenhum ganho ou perda de Fama registrado.</div>'}</div></section>
    <div class="grid two mechanics-section"><article class="card"><p class="eyebrow">SERVIÇO ROMANO</p><h2>Legião & cidadania</h2><div class="grid two compact-fields"><label><span class="label">Coorte</span><input id="romaCohort" value="${esc(r.cohort||'')}" placeholder="Ex.: V Coorte"></label><label><span class="label">Situação de cidadania</span><input id="romaCitizenship" value="${esc(r.citizenship||'')}" placeholder="Cidadão, estrangeiro, outra..."></label><label><span class="label">Anos de serviço</span><input id="romaLegionYears" type="number" min="0" step="0.25" value="${Number(r.legionYears)||0}"></label><label><span class="label">Marcas de serviço</span><input id="romaServiceMarks" type="number" min="0" step="1" value="${Number(r.serviceMarks)||0}"></label></div><label class="toggle-inline" style="margin-top:10px"><input id="romaRetired" type="checkbox" ${r.retired?'checked':''}> aposentado / veterano</label></article><article class="card"><p class="eyebrow">PROGRESSÃO</p><h2>Resumo atual</h2><div class="stack compact"><div class="subcard"><b>Fama:</b> ${total} · ${band.name}</div><div class="subcard"><b>Legião:</b> ${leg?.name||'—'}</div><div class="subcard"><b>Religio:</b> ${rel?.name||'—'}</div><div class="subcard"><b>Títulos/honras:</b> ${(r.titles||[]).length}</div><div class="subcard"><b>Permissões:</b> ${(r.permissions||[]).length}</div><div class="subcard"><b>Feitos registrados:</b> ${(r.deeds||[]).length}</div></div></article></div>
    <section class="mechanics-section"><div class="section-title"><div><p class="eyebrow">AFINIDADE</p><h2>Histórico por deus ou figura importante</h2></div><div class="row"><span class="pill">Afinidade total ${signed(affGrand)}</span><button id="addAffinityEntry" class="primary">+ Registro de afinidade</button></div></div><p class="muted">Cada registro informa com quem é a afinidade, onde ela foi conquistada, o valor recebido ou perdido e, opcionalmente, o link da mensagem no Discord.</p>${affTotals.length?`<div class="affinity-summary">${affTotals.map(a=>`<div class="subcard compact"><b>${esc(a.target)}</b><span class="skill-total">${signed(a.value)}</span><small class="muted">${affinityMark(a.value)}</small></div>`).join('')}</div>`:''}<div class="stack" style="margin-top:12px">${affRows||'<div class="notice">Nenhum registro de Afinidade.</div>'}</div></section>
    <div class="grid three mechanics-section"><article class="card"><div class="section-title"><div><p class="eyebrow">TÍTULOS & HONRAS</p><h3>Reconhecimentos</h3></div><button id="addRomaTitle">+</button></div><div class="stack" style="margin-top:10px">${(r.titles||[]).length?r.titles.map(x=>renderRomaEntry('title',x)).join(''):'<p class="muted compact">Nenhum título registrado.</p>'}</div></article><article class="card"><div class="section-title"><div><p class="eyebrow">PERMISSÕES</p><h3>Acessos especiais</h3></div><button id="addRomaPermission">+</button></div><div class="stack" style="margin-top:10px">${(r.permissions||[]).length?r.permissions.map(x=>renderRomaEntry('perm',x)).join(''):'<p class="muted compact">Nenhuma permissão registrada.</p>'}</div></article><article class="card"><div class="section-title"><div><p class="eyebrow">FEITOS</p><h3>Marcos de progressão</h3></div><button id="addRomaDeed">+</button></div><div class="stack" style="margin-top:10px">${(r.deeds||[]).length?r.deeds.map(x=>renderRomaEntry('deed',x)).join(''):'<p class="muted compact">Nenhum feito registrado.</p>'}</div></article></div><article class="card mechanics-section"><label><span class="label">Notas de Roma</span><textarea id="romaNotes" rows="6" placeholder="Eleições, permissões, títulos, cidadania, recompensas, decisões do Senado...">${esc(r.notes||'')}</textarea></label></article></section>`;
  }

  function bindRoma(){
    const r=state.roma;
    const rb=byId('rebentoApproved');if(rb)rb.onchange=e=>{r.rebentoApproved=e.target.checked;save();renderSheet()};
    const lr=byId('legionRank');if(lr)lr.onchange=e=>{r.legionRank=e.target.value;save();renderSheet()};
    const rr=byId('religioRank');if(rr)rr.onchange=e=>{r.religioRank=e.target.value;save();renderSheet()};
    const j=byId('romaJob');if(j)j.oninput=e=>{r.job=e.target.value;save()};const js=byId('romaJobSalary');if(js)js.onchange=e=>{r.jobSalary=Math.max(0,Number(e.target.value)||0);save()};const jp=byId('romaJobPeriod');if(jp)jp.oninput=e=>{r.jobPeriod=e.target.value;save()};
    const addF=byId('addFameEntry');if(addF)addF.onclick=()=>{r.fameEntries.push({id:uid('fame'),source:'',discordLink:'',amount:0,notes:''});save();renderSheet()};
    document.querySelectorAll('[data-remove-fame-entry]').forEach(b=>b.onclick=()=>{r.fameEntries=r.fameEntries.filter(x=>x.id!==b.dataset.removeFameEntry);save();renderSheet()});
    document.querySelectorAll('[data-fame-entry]').forEach(el=>{const handler=()=>{const [id,field]=el.dataset.fameEntry.split(':'),x=r.fameEntries.find(z=>z.id===id);if(!x)return;x[field]=field==='amount'?Number(el.value)||0:el.value;r.fame=fameTotal();save();if(field==='amount')renderSheet()};el.onchange=handler;el.oninput=fieldFromRoma(el)==='amount'?null:handler});
    const addA=byId('addAffinityEntry');if(addA)addA.onclick=()=>{r.affinityEntries.push({id:uid('affentry'),target:'',source:'',discordLink:'',amount:0,notes:''});save();renderSheet()};
    document.querySelectorAll('[data-remove-affinity-entry]').forEach(b=>b.onclick=()=>{r.affinityEntries=r.affinityEntries.filter(x=>x.id!==b.dataset.removeAffinityEntry);save();renderSheet()});
    document.querySelectorAll('[data-affinity-entry]').forEach(el=>{const update=(rerender=false)=>{const [id,field]=el.dataset.affinityEntry.split(':'),x=r.affinityEntries.find(z=>z.id===id);if(!x)return;x[field]=field==='amount'?Number(el.value)||0:el.value;save();if(rerender)renderSheet()};el.onchange=()=>update(fieldFromRoma(el)==='amount'||fieldFromRoma(el)==='target');if(fieldFromRoma(el)!=='amount')el.oninput=()=>update(false)});
    const simpleFields={romaCohort:'cohort',romaCitizenship:'citizenship',romaLegionYears:'legionYears',romaServiceMarks:'serviceMarks'};Object.entries(simpleFields).forEach(([id,field])=>{const el=byId(id);if(!el)return;const handler=()=>{r[field]=['legionYears','serviceMarks'].includes(field)?Math.max(0,Number(el.value)||0):el.value;save()};el.oninput=handler;el.onchange=handler});
    const retired=byId('romaRetired');if(retired)retired.onchange=e=>{r.retired=e.target.checked;save();renderSheet()};
    const addTitle=byId('addRomaTitle');if(addTitle)addTitle.onclick=()=>{r.titles.push({id:uid('title'),name:'',source:'',notes:''});save();renderSheet()};
    const addPerm=byId('addRomaPermission');if(addPerm)addPerm.onclick=()=>{r.permissions.push({id:uid('perm'),name:'',source:'',notes:''});save();renderSheet()};
    const addDeed=byId('addRomaDeed');if(addDeed)addDeed.onclick=()=>{r.deeds.push({id:uid('deed'),name:'',fame:0,notes:''});save();renderSheet()};
    document.querySelectorAll('[data-remove-roma-entry]').forEach(b=>b.onclick=()=>{const [kind,id]=b.dataset.removeRomaEntry.split(':'),arr=kind==='title'?r.titles:kind==='perm'?r.permissions:r.deeds;if(kind==='title')r.titles=arr.filter(x=>x.id!==id);else if(kind==='perm')r.permissions=arr.filter(x=>x.id!==id);else r.deeds=arr.filter(x=>x.id!==id);save();renderSheet()});
    document.querySelectorAll('[data-roma-entry]').forEach(el=>{const handler=()=>{const [kind,id,field]=el.dataset.romaEntry.split(':'),arr=kind==='title'?r.titles:kind==='perm'?r.permissions:r.deeds,x=arr.find(z=>z.id===id);if(!x)return;x[field]=field==='fame'?Number(el.value)||0:el.value;save()};el.oninput=handler;el.onchange=handler});
    const notes=byId('romaNotes');if(notes)notes.oninput=e=>{r.notes=e.target.value;save()};
  }
  function fieldFromRoma(el){return (el?.dataset?.fameEntry||el?.dataset?.affinityEntry||'').split(':')[1]||''}

  function renderHistoryTab(){
    const h=state.history||{};
    return `<section class="tab-pane ${state.activeTab==='history'?'':'hidden'}" data-pane="history" data-theme-zone="history"><div class="grid two"><article class="card"><p class="eyebrow">INFORMAÇÕES NARRATIVAS</p><div class="grid two"><label><span class="label">Origem</span><input data-history="origin" value="${esc(h.origin||'')}" placeholder="Cidade, região, contexto..."></label><label><span class="label">Idade</span><input data-history="age" value="${esc(h.age||'')}" placeholder="Opcional"></label></div><label><span class="label">Afiliação / coorte / grupo</span><input data-history="affiliation" value="${esc(h.affiliation||'')}" placeholder="Informação livre"></label><label><span class="label">Descrição curta</span><textarea data-history="description" rows="5" placeholder="Aparência, personalidade ou apresentação...">${esc(h.description||'')}</textarea></label></article><article class="card"><p class="eyebrow">HISTÓRIA DO PERSONAGEM</p><label><span class="label">Resumo da história</span><textarea data-history="summary" rows="10" placeholder="Lore, passado, acontecimentos importantes...">${esc(h.summary||'')}</textarea></label></article></div><div class="grid two mechanics-section"><article class="card"><label><span class="label">Objetivos</span><textarea data-history="goals" rows="8" placeholder="Objetivos atuais, promessas, missões pessoais...">${esc(h.goals||'')}</textarea></label></article><article class="card"><label><span class="label">Vínculos & relações</span><textarea data-history="relationships" rows="8" placeholder="Aliados, família, rivalidades, relações importantes...">${esc(h.relationships||'')}</textarea></label></article></div><article class="card mechanics-section"><label><span class="label">Marcos da campanha</span><textarea data-history="milestones" rows="10" placeholder="Missões, títulos, decisões, acontecimentos que você quer lembrar...">${esc(h.milestones||'')}</textarea></label></article></section>`;
  }

  function renderNotesTab(){
    return `<section class="tab-pane ${state.activeTab==='notes'?'':'hidden'}" data-pane="notes" data-theme-zone="notes"><article class="card"><p class="eyebrow">NOTAS LIVRES</p><h2>Anotações da mesa</h2><p class="muted">Use como um bloco livre. O conteúdo é salvo automaticamente junto da ficha e também vai no JSON exportado.</p><textarea id="notesField" class="notes-field" rows="24" placeholder="NPCs, pistas, itens, lembretes, combinações, qualquer coisa...">${esc(state.notes||'')}</textarea></article></section>`;
  }

  function renderSheet(){
    syncCurrentCaps();const g=god(),set=effectiveAbilitySet(),fDef=fixedDefense();
    sheetView.innerHTML=`<div class="sheet-frame">${renderCharacterRail(g)}<div class="sheet-main">${renderTabs()}${renderStatusTab(g)}${renderCombatTab(fDef,set)}${renderInventoryTab()}${renderFamiliarsTab()}${renderRomaTab()}${renderMagicTab()}${renderHistoryTab()}${renderNotesTab()}</div></div>`;
    bindSheet();if(save())lastRenderedWriteSequence=sheetWriteSequence;
  }
  function renderArmorCard(){
    const a=state.armor,m=material(a.material),t=armorType(a.type),maxRes=materialResistance(a),res=m.unbreakable?'∞':clamp(Number(a.resistanceCurrent)||0,0,maxRes);
    return `<article class="card equipment-editor-card" id="armorEditor" data-theme-component="armor-editor" data-theme-frame="inventory-item"><div class="row between"><p class="eyebrow">ARMADURA</p><label class="toggle-inline"><input id="armorEquipped" type="checkbox" ${a.equipped?'checked':''}> ativa</label></div><div class="equipment-editor-head">${imageEditorPreview(a.imageUrl,a.name||'Armadura')}<div class="equipment-editor-fields"><label><span class="label">Nome</span><input id="armorName" value="${esc(a.name)}"></label><div class="row inventory-image-actions"><button id="uploadArmorImage" type="button">Adicionar imagem</button>${a.imageUrl?'<button id="clearArmorImage" type="button">Remover imagem</button>':''}</div></div></div><div class="grid two"><label><span class="label">Tipo</span><select id="armorType">${system.armorTypes.map(x=>`<option value="${x.id}" ${a.type===x.id?'selected':''}>${x.name}</option>`).join('')}</select></label><label><span class="label">Material</span><select id="armorMaterial">${system.materials.map(x=>`<option value="${x.id}" ${a.material===x.id?'selected':''}>${x.name}</option>`).join('')}</select></label></div><label class="toggle-inline vulcano-craft-toggle"><input id="armorVulcano" type="checkbox" ${a.madeByVulcano?'checked':''}> feito por prole de Vulcano (+2 resistência)</label><div class="subcard compact"><b>${t.name}</b> · +${t.defense} Defesa · ${t.reduction} redução de dano<br><span class="muted">Material: ${m.name} · resistência ${m.unbreakable?'inquebrável':maxRes} · referência de armadura: ${m.armorHint}</span></div>${!m.unbreakable?`<div class="row between"><span>Resistência atual <b>${res}/${maxRes}</b></span><div class="row"><button data-armor-res="-1">−1</button><button data-armor-res="1">+1</button></div></div>`:'<div class="pill good">Material inquebrável</div>'}</article>`;
  }
  function renderShieldCard(){
    const sh=state.shield,m=material(sh.material),maxRes=materialResistance(sh),res=m.unbreakable?'∞':clamp(Number(sh.resistanceCurrent)||0,0,maxRes);
    return `<article class="card equipment-editor-card" id="shieldEditor" data-theme-component="shield-editor" data-theme-frame="inventory-item"><div class="row between"><p class="eyebrow">ESCUDO</p><label class="toggle-inline"><input id="shieldEquipped" type="checkbox" ${sh.equipped?'checked':''}> ativo</label></div><div class="equipment-editor-head">${imageEditorPreview(sh.imageUrl,sh.name||'Escudo')}<div class="equipment-editor-fields"><label><span class="label">Nome</span><input id="shieldName" value="${esc(sh.name)}"></label><div class="row inventory-image-actions"><button id="uploadShieldImage" type="button">Adicionar imagem</button>${sh.imageUrl?'<button id="clearShieldImage" type="button">Remover imagem</button>':''}</div></div></div><label><span class="label">Material</span><select id="shieldMaterial">${system.materials.map(x=>`<option value="${x.id}" ${sh.material===x.id?'selected':''}>${x.name}</option>`).join('')}</select></label><label class="toggle-inline vulcano-craft-toggle"><input id="shieldVulcano" type="checkbox" ${sh.madeByVulcano?'checked':''}> feito por prole de Vulcano (+2 resistência)</label><label><span class="label">Estacas do escudo · ${sh.stakes}/30</span><input id="shieldStakes" type="range" min="0" max="30" value="${sh.stakes}"></label><div class="pill ${hasTalent('mestre-escudos')?'good':''}">Mestre de Escudos: ${hasTalent('mestre-escudos')?'ativo':'não adquirido'}</div><div class="subcard compact">Bônus atual de Defesa: <b>+${shieldDefense()}</b>. Aos 30, usa metade do BP arredondada para cima; com Mestre de Escudos, BP completo.</div>${!m.unbreakable?`<div class="row between"><span>Resistência atual <b>${res}/${maxRes}</b></span><div class="row"><button data-shield-res="-1">−1</button><button data-shield-res="1">+1</button></div></div>`:'<div class="pill good">Material inquebrável</div>'}</article>`;
  }
  function renderWeapon(w){
    const m=material(w.material),wt=weaponType(w.type),maxRes=materialResistance(w),res=m.unbreakable?'∞':clamp(Number(w.resistanceCurrent)||0,0,maxRes),broken=!m.unbreakable&&res<=0;
    return `<article class="weapon-card ${broken?'broken':''}" data-theme-component="weapon-editor" data-theme-frame="inventory-item" data-weapon-card="${w.id}" data-inventory-name="${esc(String(w.name||'').toLowerCase())}" data-inventory-heritage="${w.isHeritage?'1':'0'}"><div class="weapon-editor-head">${imageEditorPreview(w.imageUrl,w.name||'Arma')}<div class="weapon-editor-fields"><div class="row between"><div><span class="inventory-kind-kicker">${w.type==='distancia'?'🏹 Arma (à distância)':'⚔ Arma (corpo a corpo)'}</span><input class="weapon-name" data-weapon-field="${w.id}:name" value="${esc(w.name)}"></div><div class="row"><label class="toggle-inline"><input type="checkbox" data-weapon-equipped="${w.id}" ${w.equipped!==false?'checked':''}> equipada</label><label class="toggle-inline"><input type="checkbox" data-weapon-heritage="${w.id}" ${w.isHeritage?'checked':''}> herança</label><label class="toggle-inline vulcano-craft-toggle"><input type="checkbox" data-weapon-vulcano="${w.id}" ${w.madeByVulcano?'checked':''}> forja de Vulcano (+2 resist.)</label><button class="danger" data-remove-weapon="${w.id}">Remover</button></div></div><div class="row inventory-image-actions"><button type="button" data-upload-weapon-image="${w.id}">Adicionar imagem</button>${w.imageUrl?`<button type="button" data-clear-weapon-image="${w.id}">Remover imagem</button>`:''}</div></div></div><div class="weapon-grid"><label><span class="label">Tipo</span><select data-weapon-field="${w.id}:type"><option value="corpo-a-corpo" ${w.type==='corpo-a-corpo'?'selected':''}>Corpo a corpo</option><option value="distancia" ${w.type==='distancia'?'selected':''}>À distância</option>${w.type==='desarmado'?'<option value="desarmado" selected>Desarmado / improvisado</option>':''}</select></label><label><span class="label">Atributo</span><select data-weapon-field="${w.id}:attr"><option value="for" ${w.attr==='for'?'selected':''}>Força</option><option value="des" ${w.attr==='des'?'selected':''}>Destreza</option></select></label><label><span class="label">Metal</span><select data-weapon-field="${w.id}:material">${system.materials.map(x=>`<option value="${x.id}" ${w.material===x.id?'selected':''}>${x.name}</option>`).join('')}</select></label><label><span class="label">Estacas · ${w.stakes}/30</span><input type="range" min="0" max="30" value="${w.stakes}" data-weapon-field="${w.id}:stakes"></label><label><span class="label">Bônus ataque extra</span><input type="number" value="${Number(w.attackExtra)||0}" data-weapon-field="${w.id}:attackExtra"></label><label><span class="label">Bônus dano extra</span><input type="number" value="${Number(w.damageExtra)||0}" data-weapon-field="${w.id}:damageExtra"></label></div><div class="row weapon-results"><span class="pill">Ataque ${signed(weaponAttack(w))}</span><span class="pill">Dano ${weaponDamageFormula(w)}</span><span class="pill ${Number(w.stakes)>=30?'good':''}">${Number(w.stakes)>=30?'Dominada · BP aplicado':'Sem BP · precisa 30 estacas'}</span><span class="pill">${esc(m.name)}</span></div><label><span class="label">Descrição completa / observações</span><textarea rows="3" data-weapon-field="${w.id}:notes" placeholder="História da arma, efeito especial, detalhes de uso...">${esc(w.notes||'')}</textarea></label><div class="row between"><span class="muted compact">${wt.name} · resistência ${m.unbreakable?'inquebrável':`${res}/${maxRes}`}${broken?' · QUEBRADA':''}</span>${!m.unbreakable?`<div class="row"><button data-weapon-res="${w.id}:-1">−1 Resist.</button><button data-weapon-res="${w.id}:1">+1 Resist.</button></div>`:''}</div></article>`;
  }

  function sourceOption(value,label,current){return `<option value="${value}" ${current===value?'selected':''}>${label}</option>`}
  function renderSkillMatrix(){
    // v5.37.2: duas colunas balanceadas por atributo; apenas organização visual.
    // Cada perícia permanece com os mesmos campos, handlers e fórmulas.
    const groupedColumns=[
      [{key:'for',name:'Força'},{key:'con',name:'Constituição'},{key:'fe',name:'Fé'},{key:'car',name:'Carisma'}],
      [{key:'des',name:'Destreza'},{key:'int',name:'Inteligência'}]
    ];
    const renderSkillRow=sk=>{
      const automatic=automaticSkillSources(sk.name),meta=skillMetaFor(sk.name),trained=skillIsProficient(sk.name),expert=skillHasExpertise(sk.name),autoExpert=skillHasAutomaticExpertise(sk.name),sources=skillSources(sk.name),fixed=god()?.skillBonuses?.[sk.name]||0,conditional=activeAbilitySkillEffects().conditional.get(sk.name)||[];
      const sourceHtml=(automatic.length||conditional.length)?`<div class="skill-source-tags">${sources.map(x=>`<span class="skill-source-tag">${esc(x)}</span>`).join('')}${conditional.map(x=>`<span class="skill-source-tag conditional">${esc(x)}</span>`).join('')}</div>`:`<select class="skill-source-select" data-skill-source="${esc(sk.name)}" ${meta.proficient?'':'disabled'}>${sourceOption('prole','Prole',meta.source)}${sourceOption('inicial','Inicial',meta.source)}${sourceOption('treino','Treino',meta.source)}${sourceOption('nivel-20','Nível 20',meta.source)}${sourceOption('nivel-40','Nível 40',meta.source)}${sourceOption('talento','Talento',meta.source)}${sourceOption('extras','Extras',meta.source)}</select>`;
      return `<div class="skill-ledger-row ${trained?'trained':''} ${expert?'expert':''}" data-theme-component="skill" data-skill-name="${esc(sk.name)}" data-theme-frame="skill"><div class="skill-row-main"><div class="skill-ledger-flags"><label class="skill-tiny-check ${trained?'active':''}" title="Perito"><input type="checkbox" data-skill-manual="${esc(sk.name)}" aria-label="Proficiência em ${esc(sk.name)}" ${trained?'checked':''} ${automatic.length?'disabled':''}><span>P</span></label><label class="skill-tiny-check expert ${expert?'active':''}" title="Expertise"><input type="checkbox" data-skill-expertise="${esc(sk.name)}" aria-label="Expertise em ${esc(sk.name)}" ${expert?'checked':''} ${trained?'':'disabled'} ${autoExpert?'disabled':''}><span>E</span></label></div><strong class="skill-roll-value" aria-label="Bônus de ${esc(sk.name)}: ${signed(skillValue(sk.name))}">${signed(skillValue(sk.name))}</strong><div class="skill-ledger-name"><b>${esc(sk.name)}</b><span class="skill-attr-badge" aria-label="Atributo ${attrName(sk.attr)}">${attrAbbr(sk.attr)}</span>${fixed?`<small>kit ${signed(fixed)}</small>`:''}</div><details class="skill-settings"><summary title="Editar origem" aria-label="Origem e detalhes de ${esc(sk.name)}">•••</summary><div class="skill-settings-body">${sourceHtml}<input class="skill-detail-inline" data-skill-detail="${esc(sk.name)}" value="${esc(meta.detail||'')}" placeholder="Detalhe / origem"></div></details></div></div>`;
    };
    const groupedMarkup=groupedColumns.map((column,colIndex)=>
      `<div class="skill-ledger-column" data-skill-column="${colIndex+1}">${column.map(group=>
        `<section class="skill-ledger-group" data-skill-attribute="${group.key}" aria-label="Perícias de ${group.name}">
          <h4 class="skill-ledger-group-title">${group.name}<span>${attrAbbr(group.key)}</span></h4>
          <div class="skill-ledger-group-rows">${skills.filter(sk=>sk.attr===group.key).map(renderSkillRow).join('')}</div>
        </section>`
      ).join('')}</div>`
    ).join('');
    return `<article class="card skills-ledger-card"><div class="row between skills-ledger-head"><div><p class="eyebrow">PERÍCIAS</p><h3>Perícias por atributo</h3></div><span class="pill">BP +${bp()}</span></div><div class="skill-ledger">${groupedMarkup}</div><p class="muted mini-help">P = Perito · E = Expertise. Os dois controles permanecem independentes; fontes automáticas continuam protegidas.</p></article>`;
  }

  function renderSkillTrainingCard(){
    const chosen=new Set([...state.initialSkills,...divineGranted(),...talentGrantedSkills(),...Object.values(state.levelSkillChoices||{}).filter(Boolean),...state.skillTrainings.map(t=>t.name)]),available=skills.filter(s=>!chosen.has(s.name));
    return `<article class="card"><div class="row between"><div><h3>Novas perícias em treinamento</h3><p class="muted compact">Treinamentos adicionais nos níveis 21, 41, 61, 81 e 100. A perícia só passa a somar BP quando alcançar 30 estacas.</p></div><span class="pill">${availableSkillTrainingSlots()} vaga(s)</span></div>${availableSkillTrainingSlots()>0&&available.length?`<div class="row"><select id="newTrainingSkill" style="flex:1"><option value="">Escolha uma perícia…</option>${available.map(s=>`<option>${s.name}</option>`).join('')}</select><button id="addSkillTraining" class="primary">Adicionar</button></div>`:''}<div class="stack" style="margin-top:12px">${state.skillTrainings.length?state.skillTrainings.map(t=>`<div class="subcard"><div class="row between"><div><b>${t.name}</b><div class="muted compact">${t.stakes>=30?'Dominada · fonte Treino · BP aplicado':'Em treinamento · ainda sem BP'}</div></div><button data-remove-skill-training="${t.id}" class="danger">Remover</button></div><label><span class="label">Estacas · ${t.stakes}/30</span><input type="range" min="0" max="30" value="${t.stakes}" data-skill-training="${t.id}"></label><div class="row between"><span>Bônus atual</span><b>${signed(skillValue(t.name))}</b></div></div>`).join(''):'<p class="muted">Nenhuma nova perícia em treinamento.</p>'}</div>${state.skillTrainings.length>skillTrainingSlots()?'<div class="notice">Há mais treinamentos salvos do que o nível atual permite. Nada foi apagado ao reduzir o nível, mas novas escolhas ficam bloqueadas.</div>':''}</article>`;
  }

  function lineageAbilityTitle(){if(isMortal())return 'Mortal da Névoa';const a=primaryGod(),b=secondaryGod(),t=state.lineage?.type||'normal';if(t==='compound'&&b)return `${a.name} · legado de ${b.name}`;if(t==='direct'&&b)return `${a.name} + ${b.name} · Legado Direto`;return a.name}
  function talentParameterHtml(inst,def){
    const p=inst.params||{};let out='';
    const attrSelect=(key,label,value)=>`<label><span class="label">${label}</span><select data-talent-param="${inst.id}:${key}"><option value="">Selecione…</option>${ATTRS.map(([k,a,l])=>`<option value="${k}" ${value===k?'selected':''}>${l}</option>`).join('')}</select></label>`;
    if(def.params?.includes('attribute'))out+=attrSelect('attribute','Atributo',p.attribute||'');
    if(def.params?.includes('attribute1')){out+=attrSelect('attribute1','Ponto de atributo 1',p.attribute1||p.attribute||'');out+=attrSelect('attribute2','Ponto de atributo 2',p.attribute2||'')}
    if(def.params?.includes('element'))out+=`<label><span class="label">Elemento</span><input data-talent-param="${inst.id}:element" value="${esc(p.element||'')}" placeholder="Ex.: fogo, gelo..."></label>`;
    if(def.params?.includes('skill'))out+=`<label><span class="label">Nova perícia</span><select data-talent-param="${inst.id}:skill"><option value="">Selecione…</option>${skills.map(sk=>`<option ${p.skill===sk.name?'selected':''}>${sk.name}</option>`).join('')}</select></label>`;
    if(def.params?.includes('expertise1'))for(const key of ['expertise1','expertise2'])out+=`<label><span class="label">Expertise</span><select data-talent-param="${inst.id}:${key}"><option value="">Selecione…</option>${skills.filter(sk=>skillIsProficient(sk.name)||p[key]===sk.name).map(sk=>`<option ${p[key]===sk.name?'selected':''}>${sk.name}</option>`).join('')}</select></label>`;
    if(def.params?.some(x=>/^skill[1-5]$/.test(x)))for(const key of ['skill1','skill2','skill3','skill4','skill5'])out+=`<label><span class="label">Perícia</span><select data-talent-param="${inst.id}:${key}"><option value="">Selecione…</option>${skills.map(sk=>`<option ${p[key]===sk.name?'selected':''}>${sk.name}</option>`).join('')}</select></label>`;
    return out
  }
  function talentPreviewHtml(def){
    if(!def)return `<div class="talent-preview empty"><b>Leia antes de escolher</b><p>Selecione um talento acima para ver o que ele faz antes de adicioná-lo à ficha.</p></div>`;
    const details=[];if(def.minLevel>1)details.push(`Nível mínimo ${def.minLevel}`);details.push(def.repeatable?'Pode ser repetido':'Não repetível');if(def.manual)details.push('Controle manual');
    return `<div class="talent-preview"><div class="row between"><div><span class="label">Talento selecionado</span><h3>${def.name}</h3></div><span class="pill">${details.join(' · ')}</span></div><p>${def.description}</p>${def.params?.length?`<p class="muted compact">Após adicionar, a ficha abrirá ${def.params.length===1?'a escolha necessária':'as escolhas necessárias'} para configurar este talento.</p>`:''}</div>`;
  }
  function renderTalentsSection(){
    const earned=talentSlotsEarned(),used=standardTalentsUsed(),eligible=talentsDb,preview=talentDef(state.talentDraftId);
    return `<section class="mechanics-section"><div class="section-title"><div><p class="eyebrow">TALENTOS</p><h2>Desenvolvimento do personagem</h2></div><span class="pill">Padrão ${used}/${earned}</span></div><article class="card"><p class="muted">Você recebe um talento nos níveis 1, 30, 60 e 90, então já começa com um talento. Por padrão, cada talento só pode ser escolhido uma vez, a menos que a própria descrição diga o contrário. Selecione um talento para ler a descrição antes de adicionar.</p><div class="talent-picker"><select id="newTalentDef"><option value="">Escolha um talento para consultar…</option>${eligible.map(t=>`<option value="${t.id}" ${state.talentDraftId===t.id?'selected':''}>${t.name}${t.minLevel>1?` · Nv ${t.minLevel}+${state.level<t.minLevel?' · bloqueado':''}`:''}</option>`).join('')}</select><div id="talentPreview">${talentPreviewHtml(preview)}</div><div class="row"><button id="addStandardTalent" class="primary" ${used>=earned||!preview||(preview&&state.level<preview.minLevel)?'disabled':''}>Adicionar padrão</button><button id="addExtraTalent" ${!preview||(preview&&state.level<preview.minLevel)?'disabled':''}>Adicionar extra</button></div></div><div class="talent-grid">${(state.talents||[]).length?(state.talents||[]).map(inst=>{const def=talentDef(inst.talentId)||{name:'Talento desconhecido',description:'',manual:true};return `<div class="subcard talent-card" data-theme-component="talent" data-theme-frame="talent"><div class="row between"><div><b>${def.name}</b><div class="muted compact">${inst.extra?'Extra / concedido':'Slot padrão'}${def.manual?' · controle manual':''}</div></div><button class="danger" data-remove-talent="${inst.id}">Remover</button></div><p class="compact">${def.description}</p><div class="talent-params">${talentParameterHtml(inst,def)}</div><label><span class="label">Notas</span><input data-talent-notes="${inst.id}" value="${esc(inst.notes||'')}" placeholder="Fonte, detalhe, uso aprovado..."></label></div>`}).join(''):'<div class="notice">Nenhum talento selecionado.</div>'}</div>${hasTalent('pau-toda-obra')?`<div class="notice">Pau pra Toda Obra ativo: some <b>+${talentCount('pau-toda-obra')}d4</b> em Testes de Perícia. A ficha não transforma este dado em bônus fixo.</div>`:''}</article></section>`;
  }
  function renderLegacySection(){
    if(isMortal())return `<section class="mechanics-section mortal-origin-section"><article class="card"><p class="eyebrow">ORIGEM</p><h2>Mortal da Névoa</h2><div class="notice"><b>Sem ascendência divina.</b> Não possui poderes, recursos ou bônus divinos. Perícia de origem: <b>${esc(state.originSkillChoice||'—')}</b>.</div><p class="muted compact">HP: 10 + CON; +3 + CON a cada 10 níveis. Sem Energia natural. Se despertar Magia, recebe +15 EN a cada 10 níveis, além da Energia obtida por sacrifícios.</p></article></section>`;
    const type=state.lineage?.type||'normal',main=primaryGod(),sub=secondaryGod();
    if(isTriumvir(state.godId))return `<section class="mechanics-section"><article class="card"><p class="eyebrow">LEGADO</p><h2>Kit Triunviral</h2><div class="notice">Triúnviros não participam do sistema de mistura de kits por Legado. O kit permanece integral.</div></article></section>`;
    const eligible=eligibleLegacyGods();
    let controls=`<div class="grid two"><label><span class="label">Tipo</span><select id="lineageType"><option value="normal" ${type==='normal'?'selected':''}>Prole direta · um deus</option><option value="compound" ${type==='compound'?'selected':''}>LEGADO + LEGADO · Legado Composto</option><option value="direct" ${type==='direct'?'selected':''}>DEUS + LEGADO · Legado Direto</option></select></label>${type!=='normal'?`<label><span class="label">Segundo deus</span><select id="secondaryGodSelect">${eligible.map(g=>`<option value="${g.id}" ${state.lineage.secondaryGodId===g.id?'selected':''}>${g.name}</option>`).join('')}</select></label>`:''}</div>`;
    if(type==='normal')return `<section class="mechanics-section"><article class="card"><p class="eyebrow">LEGADO</p><h2>Linhagem</h2>${controls}<p class="muted">Nenhuma mistura de kits ativa.</p></article></section>`;
    if(!sub)return `<section class="mechanics-section"><article class="card"><p class="eyebrow">LEGADO</p><h2>Linhagem</h2>${controls}<div class="notice">Escolha um segundo deus para configurar o Legado.</div></article></section>`;
    const a=baseAbilitySet(state.godId),b=baseAbilitySet(sub.id);
    if(type==='direct'){
      const reps=state.lineage.compoundPassiveReplacements||[];
      const activeReps=state.lineage.compoundActiveReplacements||[];
      const activeRows=[0,1].map(row=>{
        const r=activeReps[row]||{},primaryIndex=r.primaryIndex===''||r.primaryIndex==null?'':Number(r.primaryIndex),target=primaryIndex===''?null:a.actives[primaryIndex];
        const candidates=target?b.actives.filter(x=>Number(x.level)<=Number(target.level)):[];
        return `<div class="subcard"><b>Substituição ativa ${row+1}</b><p class="muted compact">Escolha primeiro qual habilidade do kit principal será trocada. Depois, escolha uma habilidade da segunda origem de <b>mesmo nível ou menor</b>. A habilidade herdada assume <b>o nível e o custo da habilidade substituída</b>.</p><label><span class="label">Ativa do kit principal</span><select data-legacy-active-row="${row}:primaryIndex"><option value="">Nenhuma</option>${a.actives.slice(0,5).map((x,i)=>`<option value="${i}" ${primaryIndex===i?'selected':''}>Nv ${x.level} · ${x.name}</option>`).join('')}</select></label><label><span class="label">Ativa do legado</span><select data-legacy-active-row="${row}:secondaryId" ${target?'':'disabled'}><option value="">${target?'Selecione…':'Escolha a ativa principal primeiro'}</option>${candidates.map(x=>`<option value="${x.id}" ${r.secondaryId===x.id?'selected':''}>Nv ${x.level} · ${x.name}</option>`).join('')}</select></label>${target?`<small class="muted">Pode escolher qualquer ativa de ${sub.name} até o nível ${target.level}. Ao trocar, ela passa a ser Nv ${target.level} e custa ${target.cost} EN.</small>`:''}</div>`;
      }).join('');
      return `<section class="mechanics-section"><article class="card"><p class="eyebrow">CONFIGURAÇÃO DE LEGADO · DEUS + LEGADO</p><h2>${main.name} + ${sub.name}</h2>${controls}<div class="notice lineage-rule-note"><b>DEUS + LEGADO · Legado Direto.</b> É filho direto de um deus, mas também carrega uma herança divina secundária. Mantém o kit principal e, logo abaixo, você escolhe exatamente quais passivas e ativas serão trocadas pelas da segunda origem.</div><div class="grid three legacy-grid">${[0,1,2].map(row=>{const r=reps[row]||{};return `<div class="subcard"><b>Substituição passiva ${row+1}</b><label><span class="label">Passiva do kit principal</span><select data-legacy-passive-row="${row}:primaryIndex"><option value="">Nenhuma</option>${a.passives.map((x,i)=>`<option value="${i}" ${Number(r.primaryIndex)===i?'selected':''}>${i+1}. ${x.name}</option>`).join('')}</select></label><label><span class="label">Passiva do legado</span><select data-legacy-passive-row="${row}:secondaryId"><option value="">Selecione…</option>${b.passives.map(x=>`<option value="${x.id}" ${r.secondaryId===x.id?'selected':''}>${x.name}</option>`).join('')}</select></label></div>`}).join('')}</div><div class="grid two legacy-active-grid" style="margin-top:12px">${activeRows}</div></article></section>`;
    }
    const pa=new Set(state.lineage.directPrimaryPassives||[]),pb=new Set(state.lineage.directSecondaryPassives||[]);
    return `<section class="mechanics-section"><article class="card"><p class="eyebrow">CONFIGURAÇÃO DE LEGADO · LEGADO + LEGADO</p><h2>${main.name} + ${sub.name}</h2>${controls}<div class="notice lineage-rule-note"><b>LEGADO + LEGADO · Legado Composto.</b> É filho de semideuses e carrega duas heranças divinas próximas. Regra automatizada: 4 passivas de uma origem + 3 da outra; as primeiras 5 ativas dos dois kits; nenhuma habilidade 6+.</div><div class="notice"><b>Estrutura do Legado Composto:</b> o HP inicial usa o menor valor entre as duas origens; o +2, o +1 e a perícia divina são escolhidos entre ambas. As habilidades seguem a composição 4 + 3 passivas e as cinco primeiras ativas dos dois kits, sem habilidades 6+.</div><div class="grid two" style="margin-top:12px"><div class="subcard"><b>${main.name} · escolha 4 (${pa.size}/4)</b><div class="stack" style="margin-top:8px">${a.passives.map(x=>`<label class="skill-check"><input type="checkbox" data-direct-passive="primary:${x.id}" ${pa.has(x.id)?'checked':''}><span>${x.name}</span></label>`).join('')}</div></div><div class="subcard"><b>${sub.name} · escolha 3 (${pb.size}/3)</b><div class="stack" style="margin-top:8px">${b.passives.map(x=>`<label class="skill-check"><input type="checkbox" data-direct-passive="secondary:${x.id}" ${pb.has(x.id)?'checked':''}><span>${x.name}</span></label>`).join('')}</div></div></div><p class="muted compact" style="margin-top:12px">As ativas 1–5 de ambos os kits entram automaticamente na aba Habilidades.</p></article></section>`;
  }

  function bindTalents(){
    const sel=byId('newTalentDef');if(sel)sel.onchange=()=>{state.talentDraftId=sel.value;const def=talentDef(sel.value),box=byId('talentPreview');if(box)box.innerHTML=talentPreviewHtml(def);const locked=!!def&&state.level<def.minLevel,standard=byId('addStandardTalent'),extra=byId('addExtraTalent');if(standard)standard.disabled=!sel.value||locked||standardTalentsUsed()>=talentSlotsEarned();if(extra)extra.disabled=!sel.value||locked;save()};
    const add=(extra)=>{const picker=byId('newTalentDef'),id=picker?.value,def=talentDef(id);if(!def)return;if(!extra&&standardTalentsUsed()>=talentSlotsEarned())return;if(state.level<def.minLevel){notify(`Este talento exige nível ${def.minLevel}.`);return}if(def.repeatable===false&&hasTalent(id)){notify('Este talento só pode ser escolhido uma vez.');return}state.talents.push({id:uid('talent'),talentId:id,extra:!!extra,params:{},notes:''});state.talentDraftId='';syncCurrentCaps();save();renderSheet()};
    const a=byId('addStandardTalent');if(a)a.onclick=()=>add(false);const e=byId('addExtraTalent');if(e)e.onclick=()=>add(true);
    document.querySelectorAll('[data-remove-talent]').forEach(b=>b.onclick=()=>{state.talents=state.talents.filter(t=>t.id!==b.dataset.removeTalent);syncCurrentCaps();save();renderSheet()});
    document.querySelectorAll('[data-talent-param]').forEach(el=>el.onchange=()=>{const idx=el.dataset.talentParam.indexOf(':'),id=el.dataset.talentParam.slice(0,idx),key=el.dataset.talentParam.slice(idx+1),t=state.talents.find(x=>x.id===id);if(!t)return;t.params=t.params||{};const oldValue=key==='attribute1'?(t.params.attribute1||t.params.attribute||''):(t.params[key]||'');
      if(t.talentId==='aumento-atributo'&&/^attribute[12]$/.test(key)&&el.value&&el.value!==oldValue&&ordinaryAttrRaw(el.value)>=5){notify('Este atributo já atingiu 5.');el.value=oldValue;return}
      if(t.talentId==='resiliente'&&key==='attribute'&&el.value&&el.value!==oldValue&&ordinaryAttrRaw(el.value)>=5){notify('Este atributo já atingiu 5.');el.value=oldValue;return}
      if(t.talentId==='perito'&&/^skill[1-5]$/.test(key)&&el.value&&el.value!==oldValue&&skillIsProficient(el.value)){notify('Escolha uma perícia em que você ainda não possua proficiência.');el.value=oldValue;return}
      if(t.talentId==='expert'&&key==='skill'&&el.value&&el.value!==oldValue&&skillIsProficient(el.value)){notify('A nova perícia de Expert precisa ser uma em que você ainda não possua proficiência.');el.value=oldValue;return}
      if(t.talentId==='expert'&&/^expertise[12]$/.test(key)&&el.value){if(!skillIsProficient(el.value)){notify('Expertise só pode ser escolhida em uma perícia na qual você possua proficiência.');el.value=oldValue;return}const other=key==='expertise1'?'expertise2':'expertise1';if(t.params?.[other]===el.value){notify('Escolha duas perícias diferentes para Expertise.');el.value=oldValue;return}}
      if(t.talentId==='adepto-elemental'&&key==='element'&&el.value.trim()){const chosen=el.value.trim().toLocaleLowerCase('pt-BR'),duplicate=(state.talents||[]).some(x=>x.id!==t.id&&x.talentId==='adepto-elemental'&&String(x.params?.element||'').trim().toLocaleLowerCase('pt-BR')===chosen);if(duplicate){notify('Adepto Elemental precisa usar um elemento diferente em cada escolha.');el.value=t.params.element||'';return}}
      t.params[key]=el.value;if(t.talentId==='aumento-atributo'&&key==='attribute1')delete t.params.attribute;syncCurrentCaps();save();renderSheet()});
    document.querySelectorAll('[data-talent-notes]').forEach(el=>el.onchange=()=>{const t=state.talents.find(x=>x.id===el.dataset.talentNotes);if(t){t.notes=el.value;save()}})
  }
  function bindLegacy(){
    const t=byId('lineageType');
    if(t)t.onchange=e=>{const type=e.target.value;if(type!=='normal'&&isTriumvir(state.godId)){notify('Triúnviros não participam da mistura por Legado.');return}resetLineage(type);save();renderSheet()};
    const s=byId('secondaryGodSelect');
    if(s)s.onchange=e=>{state.lineage.secondaryGodId=e.target.value;state.lineage.compoundPassiveReplacements=[];state.lineage.compoundActiveReplacements=[];state.lineage.compoundActiveSlots=[];if(state.lineage.type==='compound')initializeDirectSelections();save();renderSheet()};
    document.querySelectorAll('[data-legacy-passive-row]').forEach(el=>el.onchange=()=>{const [rowS,field]=el.dataset.legacyPassiveRow.split(':'),row=Number(rowS);while(state.lineage.compoundPassiveReplacements.length<3)state.lineage.compoundPassiveReplacements.push({primaryIndex:'',secondaryId:''});state.lineage.compoundPassiveReplacements[row][field]=field==='primaryIndex'&&el.value!==''?Number(el.value):el.value;save();renderSheet()});
    document.querySelectorAll('[data-legacy-active-row]').forEach(el=>el.onchange=()=>{
      const [rowS,field]=el.dataset.legacyActiveRow.split(':'),row=Number(rowS);
      state.lineage.compoundActiveReplacements=state.lineage.compoundActiveReplacements||[];
      while(state.lineage.compoundActiveReplacements.length<2)state.lineage.compoundActiveReplacements.push({primaryIndex:'',secondaryId:''});
      const current=state.lineage.compoundActiveReplacements[row];
      if(field==='primaryIndex'){
        current.primaryIndex=el.value===''?'':Number(el.value);
        const mainSet=baseAbilitySet(state.godId),subSet=baseAbilitySet(state.lineage.secondaryGodId),target=current.primaryIndex===''?null:mainSet?.actives?.[current.primaryIndex],chosen=subSet?.actives?.find(x=>x.id===current.secondaryId);
        if(!target||!chosen||Number(chosen.level)>Number(target.level))current.secondaryId='';
      }else{
        const mainSet=baseAbilitySet(state.godId),subSet=baseAbilitySet(state.lineage.secondaryGodId),target=current.primaryIndex===''?null:mainSet?.actives?.[current.primaryIndex],chosen=subSet?.actives?.find(x=>x.id===el.value);
        if(el.value&&(!target||!chosen||Number(chosen.level)>Number(target.level))){notify('A habilidade herdada precisa ser do mesmo nível ou menor que a habilidade substituída.');renderSheet();return}
        current.secondaryId=el.value;
      }
      // A mesma habilidade principal ou herdada não pode ocupar duas substituições ao mesmo tempo.
      const other=state.lineage.compoundActiveReplacements[row===0?1:0];
      if(other&&current.primaryIndex!==''&&other.primaryIndex===current.primaryIndex){notify('Essa habilidade principal já está sendo substituída no outro espaço.');current.primaryIndex='';current.secondaryId=''}
      if(other&&current.secondaryId&&other.secondaryId===current.secondaryId){notify('Essa habilidade do legado já foi escolhida no outro espaço.');current.secondaryId=''}
      save();renderSheet();
    });
    document.querySelectorAll('[data-direct-passive]').forEach(el=>el.onchange=()=>{const [side,id]=el.dataset.directPassive.split(':'),key=side==='primary'?'directPrimaryPassives':'directSecondaryPassives',max=side==='primary'?4:3,arr=state.lineage[key]||[];if(el.checked){if(arr.length>=max){notify(`Escolha exatamente ${max} passivas deste lado.`);renderSheet();return}if(!arr.includes(id))arr.push(id)}else state.lineage[key]=arr.filter(x=>x!==id);save();renderSheet()})
  }


  function renderExhaustion(){
    return `<div><div class="row between"><h3>Exaustão</h3><b>${state.exhaustion}/6</b></div><div class="row exhaustion-dots">${[0,1,2,3,4,5,6].map(n=>`<button data-exhaustion="${n}" class="${state.exhaustion===n?'primary':''}">${n}</button>`).join('')}</div><div class="subcard compact" style="margin-top:10px"><b>Efeito atual:</b> ${state.exhaustion?`${exhaustionRollPenalty()} em todos os d20 e −${state.exhaustion*5}m de deslocamento.`:'sem penalidade.'}${state.exhaustion>=5?' No nível 5, HP e Energia máximos ficam pela metade.':''}${state.exhaustion>=6?' <strong>Exaustão 6 significa morte.</strong>':''}</div></div>`;
  }
  function renderDeath(){
    const d=state.death,active=state.currentHp===0;
    const counters=`<div class="grid two"><div class="death-count success"><span>Sucessos</span><b>${d.successes}/3</b></div><div class="death-count failure"><span>Falhas</span><b>${d.failures}/3</b></div></div>`;
    if(!active)return `<div class="death-panel inactive"><div class="row between"><div><p class="eyebrow">VIDA & MORTE</p><h3>Testes contra a morte</h3></div><span class="pill good">Inativos · HP ${state.currentHp}</span></div>${counters}<p class="muted compact">Os testes ficam ativos automaticamente quando o HP chegar a 0. Regra: 10+ = sucesso; abaixo de 10 = falha; 1 natural = 2 falhas; 20 natural = recupera 1 HP e pode agir.</p><div class="subcard compact"><b>Ao sofrer dano em 0 HP:</b> +1 falha; se for crítico, +2 falhas. Medicina DT 10 estabiliza. Após 3 sucessos, estabiliza; após 3 falhas, morre.</div><div class="subcard compact"><b>Retornos após chegar a 0 HP:</b> ${d.returnCount||0}<br><span class="muted">Retornar à consciência não aplica penalidade cumulativa.</span></div></div>`;
    return `<div class="death-panel ${d.dead?'dead':''}"><div class="row between"><div><p class="eyebrow">VIDA & MORTE</p><h3>${d.dead?'Morto':d.stable?'Estável':'Testes contra a morte'}</h3></div><span class="pill warn">HP 0</span></div>${counters}${d.lastRoll!==null?`<div class="roll-result"><span>Último teste</span><b>${d.lastRoll}</b></div>`:''}${!d.dead&&!d.stable?`<div class="row death-manual"><button id="deathSuccessManual">+1 sucesso</button><button id="deathFailureManual">+1 falha</button></div><button id="rollDeath" class="primary wide-button">Rolar 1d20 na ficha</button><p class="muted compact">Se preferir rolar no Discord, use os botões de sucesso/falha acima. 10+ sucesso · abaixo de 10 falha · 1 natural = 2 falhas · 20 natural = 1 HP e pode agir.</p><div class="row"><button id="deathDamage">Dano a 0 HP · +1 falha</button><button id="deathCrit">Crítico a 0 HP · +2 falhas</button><button id="medicineStabilize">Medicina DT 10 · estabilizar</button></div>`:''}${d.stable&&!d.dead?`<div class="notice">3 sucessos: estabilizado. Sem cura, recupera 1 HP após 1d4 horas.</div><button id="stableRecover">Recuperar 1 HP após 1d4h</button>`:''}${d.dead?`<div class="notice danger-note">3 falhas: personagem morto.</div><button id="narrativeRestore">Intervenção narrativa · restaurar 1 HP</button>`:''}<div class="subcard compact" style="margin-top:10px">Retornos após atingir 0 HP: <b>${d.returnCount||0}</b>. <span class="muted">Não existe penalidade cumulativa por retornar.</span></div></div>`;
  }

  function magicAbilityStakeMax(a){
    if(!state.magic?.enabled)return 30;
    // Mágico (09/12/2026): habilidades com estacas vão só até a segunda (29). Passivas não têm esse limite, e a
    // afinidade arcana não isenta ninguém.
    const dap=magicRules?.divineAbilityProgression||{};
    if(a?.type==='passive'&&dap.exemptPassiveAbilities!==false)return 30;
    return Number(dap.magicalCharacterDefaultMaximumStake)||29;
  }

  function renderAbilities(set){
    const passives=Array.isArray(set?.passives)?set.passives:[],actives=Array.isArray(set?.actives)?set.actives:[];
    return `<section class="abilities-wrap mechanics-section" data-theme-component="abilities"><div class="section-title ability-section-head" data-theme-part="abilities-header"><div><p class="eyebrow">PODERES DIVINOS</p><h2>${lineageAbilityTitle()}</h2><p class="muted compact">As três estacas ficam sempre visíveis. A faixa atual é destacada sem esconder as demais regras.</p></div><div class="row"><span class="pill">${passives.length} passivas</span><span class="pill">${actives.length} ativas</span></div></div><div class="ability-group" data-ability-group="passive"><div class="ability-group-title" data-theme-part="ability-group-title"><b>Passivas</b><span>sempre disponíveis quando a regra permitir</span></div><div class="ability-grid">${passives.length?passives.map(renderAbility).join(''):'<div class="notice">Nenhuma passiva carregada.</div>'}</div></div><div class="ability-group" data-ability-group="active"><div class="ability-group-title" data-theme-part="ability-group-title"><b>Ativas</b><span>nível, custo e uso em combate</span></div><div class="ability-grid">${actives.length?actives.map(renderAbility).join(''):'<div class="notice">Nenhuma ativa carregada.</div>'}</div></div></section>`;
  }
  function coreSubStakeKey(a,variantId,subId){return `${abilityKey(a)}:core:${variantId}:${subId}`}
  function coreStakeValue(key){return clamp(Number(state.abilityStakes?.[key]||0),0,30)}
  function coreTierCurrent(tier,value){const min=Number(tier?.min??0),max=tier?.max==null?Infinity:Number(tier.max);return value>=min&&value<=max}

function cleanAbilityText(text){
  let raw=String(text||'').replace(/\r/g,'').trim();
  if(!raw)return '';
  raw=raw.replace(/https?:\/\/cdn\.discordapp\.com\/emojis\/\S+/gi,'');
  raw=raw.replace(/\s*[ৎ౨꒰◝🤍💔🍒﹒ㄑ✦\[\],.\-–—]*\s*(?:cherry\s+bow|cherry\s+mae)\b[\s\S]*?(?:ícone\s+de\s+cargo|copão\s+de\s+600)[\s\S]*$/i,'');
  raw=raw.replace(/\s*[^\n]{0,140}\[SPQR\]\s*,?\s*(?:ícone|icone)\s+de\s+cargo[\s\S]*$/i,'');
  raw=raw.replace(/\s*[^\n]{0,140}(?:copão|copao)\s+de\s+600[\s\S]*$/i,'');
  raw=raw.replace(/<@!?&?\d+>|<#\d+>/g,'');
  raw=raw.replace(/[ \t\f\v]+/g,' ').replace(/ *\n */g,'\n').replace(/\n{3,}/g,'\n\n').trim();
  return raw;
}
function structuredTextPieces(text){
  let raw=cleanAbilityText(text);if(!raw)return [];

  // Corrige alguns textos do Core que chegaram colados sem espaço entre frases.
  raw=raw.replace(/([.!?;])(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ])/g,'$1 ');
  raw=raw.replace(/(passam)(?=(Desesperança|Esperança|Ruína|Tensão|Fadiga|Pavor|Ressentimento|Momentum|Frenesi|Potestas|Maré|Carga))/gi,'$1. ');

  // Marcadores de Discord/Core viram quebras reais.
  raw=raw.replace(/(?:^|\s)[·⚠️]+\s*/g,'\n');

  // Cabeçalhos semânticos explícitos. Eles só são transformados quando aparecem
  // em contexto mecânico, para não quebrar frases normais que contenham "efeitos".
  raw=raw.replace(/\s*(Mini ficha dos arautos|Possíveis ações dos arautos)\s*/gi,'\n$1\n');
  raw=raw.replace(/\s+(Mecânica de Acúmulo|Acúmulo)\s+(?=(?:Golpes|Criatura|Acertar|Usar|Permanecer|Obter|Sempre que|Pontos de|Contato com|A prole))/gi,'\nACÚMULO\n');
  raw=raw.replace(/\s+Efeitos\s+(?=(?:\d+(?:\s*[-–]\s*\d+|\+)?\s+pontos?(?:\s+ou\s+mais)?|\d+\+?\s+(?:Tensão|Fadiga|Pavor|Ressentimento))\s*:)/gi,'\nEFEITOS\n');
  raw=raw.replace(/\s+Uso de\s+([A-ZÁÉÍÓÚÂÊÔÃÕÇa-zà-ÿ ]{3,44}?)(?=\s+A prole pode|\s+Para cada|\s+Ao impor|\s+Algumas habilidades|\s+[A-ZÁÉÍÓÚÂÊÔÃÕÇ][^.!?]{0,30} desaparece)/g,'\nUSO DE $1\n');

  // Linhas de ganho que possuem rótulo explícito.
  raw=raw.replace(/\s+(?=(?:Arauto menor|Arauto maior|Arauto superior|Atacar|Distrair|Proteger|Conduzir raio|Rajada celeste|Golpes corpo-a-corpo sob domínio elétrico|Golpes corpo-a-corpo ou armas combinadas com água|Habilidades elétricas utilizadas com sucesso|Habilidades hídricas utilizadas com sucesso|Descargas absorvidas de fonte hostil, natural ou divina|Acerto crítico com dano elétrico|Contato com fontes de água[^:]{0,80}|Acertar um ataque[^:]{0,100}|Usar uma habilidade[^:]{0,100}|Permanecer oculto[^:]{0,100}|Obter acerto crítico[^:]{0,100}|Criatura próxima cair a 0 HP|A própria prole reduzir uma criatura a 0 HP|Uma invocação acertar[^:]{0,100}|Permanecer em local de morte[^:]{0,100}|Crítico com dano[^:]{0,100})\s*:)/gi,'\n');

  // Marcos numéricos de gasto/efeito.
  raw=raw.replace(/\s+(?=(?:\d+(?:\s*[-–]\s*\d+|\+)?\s+pontos?(?:\s+ou\s+mais)?|\d+\+?\s+(?:Tensão|Fadiga|Pavor|Ressentimento))\s*:)/gi,'\n');

  // Regras estruturais ficam em parágrafos separados, mas nunca palavra por palavra.
  raw=raw.replace(/\s+(?=(?:Sempre que a prole|O máximo de pontos(?: de [^.!?]{1,80})?\s+é\b|A prole só pode receber|A prole pode acumular|A prole pode ter no máximo|A prole pode gastar \d+ pontos?|Para cada \d+ ponto gasto|Ao impor uma resistência[^.!?]{0,120}?pode gastar|Ao acumular \d+ marcas?|Cada marca de Ruína|Algumas habilidades de (?:Fobetor|Somnia)|Após o uso,|Depois disso,|As marcas pertencem|Permanecer escondido|O acúmulo por contato|Não ignora resistências|Caso a prole passe|Filhos de (?:Phobetor|Somnia))\b)/gi,'\n');

  // Encerramento/perda de recursos: nomes conhecidos, sem regex ampla que possa
  // capturar toda a frase anterior e quebrar cada palavra em uma linha.
  raw=raw.replace(/\s+(?=(?:Os pontos desaparecem|Todos os pontos desaparecem|As marcas desaparecem|Desesperança desaparece|Esperança desaparece|Ressentimento desaparece|Momentum desaparece|Frenesi desaparece|Carga Noturna desaparece|Maré Crescente desaparece|Acúmulo Necromântico desaparece)\b)/gi,'\n');

  // Repara quebras artificiais que podem surgir quando uma expressão mecânica
  // aparece dentro do texto de um efeito, e não como nova regra de acúmulo.
  raw=raw.replace(/\bao\n(?=usar uma habilidade\b)/gi,'ao ');
  raw=raw.replace(/\bObter acerto\n(?=crítico\b)/gi,'Obter acerto ');
  raw=raw.replace(/(\+2 pontos\.)\s+(?=Usar com sucesso habilidade de morte)/gi,'$1\n');

  return raw.split(/\n{1,}|\s*•\s*/).map(x=>x.trim()).filter(Boolean);
}
function renderStructuredText(text,cls=''){
  const pieces=structuredTextPieces(text);if(!pieces.length)return '';
  const isAccumulation=/(?:\bacumula\b|\bpontos? de\b|\bmarcas? de Ruína\b|\bMomentum\b|\bFrenesi\b)/i.test(cleanAbilityText(text));
  let seenAccumulo=false,seenUse=false,seenLoss=false;
  const out=[];
  const heading=(label)=>`<p class="structured-heading${cls?` ${cls}`:''}">${esc(label)}</p>`;

  pieces.forEach((piece,index)=>{
    const plain=piece.trim(),low=plain.toLocaleLowerCase('pt-BR');
    const explicitHeading=/^(mini ficha dos arautos|possíveis ações dos arautos|acúmulo|efeitos|uso de .+)$/i.test(plain);
    if(explicitHeading){
      if(/^acúmulo$/i.test(plain))seenAccumulo=true;
      if(/^uso de /i.test(plain)||/^efeitos$/i.test(plain))seenUse=true;
      out.push(heading(plain));return;
    }

    if(isAccumulation&&!seenAccumulo&&/(?:\bacumula\b|\brecebe 1 ponto\b|\bpontos? de [A-ZÁÉÍÓÚÂÊÔÃÕÇa-zà-ÿ]+ durante\b)/i.test(plain)){
      out.push(heading('ACÚMULO'));seenAccumulo=true;
    }
    if(isAccumulation&&!seenUse&&/(?:^A prole pode gastar|^Ao impor uma resistência[^.!?]*pode gastar|^Para cada \d+ ponto gasto|^Ao acumular \d+ marcas?)/i.test(plain)){
      out.push(heading('EFEITOS / USO'));seenUse=true;
    }
    if(isAccumulation&&!seenLoss&&/(?:Os pontos desaparecem|Todos os pontos desaparecem|As marcas desaparecem|Desesperança desaparece|Esperança desaparece|Ressentimento desaparece|Momentum desaparece|Frenesi desaparece|Caso a prole passe|Após 2 turnos sem|ao fim do combate|ao final da cena)/i.test(plain)){
      out.push(heading('PERDA / ENCERRAMENTO'));seenLoss=true;
    }

    const knownLabel=/^(Arauto menor|Arauto maior|Arauto superior|Atacar|Distrair|Proteger|Conduzir raio|Rajada celeste|Golpes corpo-a-corpo sob domínio elétrico|Golpes corpo-a-corpo ou armas combinadas com água|Habilidades elétricas utilizadas com sucesso|Habilidades hídricas utilizadas com sucesso|Descargas absorvidas de fonte hostil, natural ou divina|Acerto crítico com dano elétrico|Contato com fontes de água[^:]{0,80}|Acertar um ataque[^:]{0,100}|Usar uma habilidade[^:]{0,100}|Permanecer oculto[^:]{0,100}|Obter acerto crítico[^:]{0,100}|Criatura próxima cair a 0 HP|A própria prole reduzir uma criatura a 0 HP|Uma invocação acertar[^:]{0,100}|Permanecer em local de morte[^:]{0,100}|Crítico com dano[^:]{0,100}|Quando uma informação estiver separada em|\d+(?:\s*[-–]\s*\d+|\+)?\s+pontos?(?:\s+ou\s+mais)?|\d+\+?\s+(?:Tensão|Fadiga|Pavor|Ressentimento))\s*:\s*(.+)$/i;
    const km=plain.match(knownLabel),sm=!km?plain.match(/^([^:]{1,42}):\s*(.+)$/):null,m=km?([km[0],km[1]+':',km[2]]):sm;
    if(m)out.push(`<p class="structured-item${cls?` ${cls}`:''}"><strong>${esc(m[1])}</strong><span>${esc(m[2])}</span></p>`);
    else out.push(`<p${cls?` class="${cls}"`:''}>${esc(plain)}</p>`);
  });
  return out.join('');
}
  function renderCoreTierRows(tiers,key){
    const value=coreStakeValue(key);
    return `<div class="core-subtiers">${(tiers||[]).map(t=>`<div class="core-subtier ${coreTierCurrent(t,value)?'current':''}"><b>${esc(t.label||t.id||'Estaca')}</b><div class="core-subtier-copy">${renderStructuredText(t.text||'')}</div></div>`).join('')}</div><div class="core-substake"><div class="row between"><span>Estacas</span><b>${value}/30</b></div><input type="range" min="0" max="30" value="${value}" data-core-stakes="${esc(key)}"><div class="stake-quick"><button data-core-stake-set="${esc(key)}:0">0</button><button data-core-stake-set="${esc(key)}:16">16</button><button data-core-stake-set="${esc(key)}:30">30</button></div></div>`;
  }

function renderCoreVariant(a,v,open=false){
  const title=v.name||v.label||'Opção';
  const stats=v.stats?Object.entries(v.stats).map(([k,val])=>`<span><small>${k==='hpFormula'?'HP':k==='defense'?'DEFESA':esc(k)}</small><b>${esc(val)}</b></span>`).join(''):'';
  const traits=(v.traits||[]).length?`<ul class="core-traits">${v.traits.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'';
  const abilities=(v.abilities||[]).map(sub=>{const key=coreSubStakeKey(a,v.id||title,sub.id||sub.name);return `<section class="core-subability"><div class="core-subability-head"><h5>${esc(sub.name)}</h5>${(sub.tiers||[]).length?'<span>progressão própria</span>':''}</div>${sub.description?renderStructuredText(sub.description):''}${(sub.tiers||[]).length?renderCoreTierRows(sub.tiers,key):''}</section>`}).join('');
  const ownTiers=(v.tiers||[]).length?`<div class="core-subtiers plain">${(v.tiers||[]).map(t=>`<div class="core-subtier"><b>${esc(t.label||t.id)}</b><div class="core-subtier-copy">${renderStructuredText(t.text||'')}</div></div>`).join('')}</div>`:'';
  return `<details class="core-variant" ${open?'open':''}><summary><div class="core-variant-summary-copy"><h4>${esc(title)}</h4>${v.description?renderStructuredText(v.description):''}</div>${stats?`<div class="core-stat-pills">${stats}</div>`:''}<span class="core-variant-toggle">⌄</span></summary><div class="core-variant-body">${traits}${ownTiers}${abilities?`<div class="core-variant-abilities">${abilities}</div>`:''}</div></details>`;
}

function renderCoreBlocks(a){
  const blocks=Array.isArray(a.coreBlocks)?a.coreBlocks:[];
  if(!blocks.length)return '';
  return `<div class="core-blocks">${blocks.map(b=>{
    if(b.type==='description'){if(String(b.text||'').trim()===String(a.summary||'').trim())return '';return `<div class="core-description">${renderStructuredText(b.text||'')}</div>`;}
    if(b.type==='note')return `<div class="core-note">${renderStructuredText(b.text||'')}</div>`;
    if(b.type==='tiers')return a.tiers?'':`<div class="core-subtiers plain">${(b.items||[]).map(t=>`<div class="core-subtier"><b>${esc(t.label||t.id)}</b><div class="core-subtier-copy">${renderStructuredText(t.text||'')}</div></div>`).join('')}</div>`;
    if(b.type==='variants')return `<div class="core-complex"><div class="core-block-label">${esc(b.label||'Variantes')}</div><div class="core-variant-grid">${(b.items||[]).map((v,i)=>renderCoreVariant(a,v,i===0)).join('')}</div></div>`;
    if(b.type==='options')return `<div class="core-complex"><div class="core-block-label">${esc(b.label||'Opções')}</div><div class="core-option-grid">${(b.items||[]).map(o=>`<article><h4>${esc(o.name||o.label||o.id||'Opção')}</h4>${o.base?renderStructuredText(o.base):o.text?renderStructuredText(o.text):''}${o.upgrade?`<small>${esc(o.upgrade)}</small>`:''}</article>`).join('')}</div></div>`;
    return '';
  }).join('')}</div>`;
}

function abilityUsageRule(a){
  const blocks=(a.coreBlocks||[]).map(b=>b.text||'').join(' '),tiers=a.tiers?Object.values(a.tiers).join(' '):'',text=`${a.summary||''} ${a.extra||''} ${tiers} ${blocks}`.replace(/\s+/g,' ');
  const words={uma:1,um:1,duas:2,dois:2,três:3,tres:3,quatro:4,cinco:5};
  const match=text.match(/(?:até\s+)?(\d+|uma|um|duas|dois|três|tres|quatro|cinco)\s+vez(?:es)?\s+por\s+(cena|combate|descanso\s+curto|descanso\s+longo)/i);
  if(!match)return null;
  const max=Number(match[1])||words[match[1].toLowerCase()]||1,period=match[2].toLowerCase().replace(/\s+/g,' ');
  return {max,period,label:period==='cena'?'cena':period==='combate'?'combate':period};
}
function abilityUsageKey(a){return abilityKey(a)}
function abilityUses(a){return Math.max(0,Number(state.abilityUses?.[abilityUsageKey(a)])||0)}
function renderAbilityUsage(a){
  const rule=abilityUsageRule(a);if(!rule)return '';
  const used=Math.min(abilityUses(a),rule.max);
  return `<div class="ability-usage"><span>Usos · ${esc(rule.label)}</span><div><button type="button" data-ability-use-adjust="${esc(abilityUsageKey(a))}:-1">−</button><strong>${used}/${rule.max}</strong><button type="button" data-ability-use-adjust="${esc(abilityUsageKey(a))}:1">+</button><button type="button" class="ghost" data-reset-ability-use="${esc(abilityUsageKey(a))}">reset</button></div></div>`;
}

function isStoredOmenAbility(a){
  const name=String(a?.name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR').trim();
  return name==='pressagio guardado';
}
function storedOmenSlotKey(a,index){return `omen:${abilityKey(a)}:${index}`}
function storedOmenCapacity(st){return st>=30?3:st>=16?2:1}
function renderStoredOmens(a,st){
  if(!isStoredOmenAbility(a))return '';
  const capacity=storedOmenCapacity(st),slots=Array.from({length:capacity},(_,i)=>{
    const key=storedOmenSlotKey(a,i),raw=state.choiceDetails?.[key],value=raw==null?'':clamp(Number(raw)||0,1,20);
    return `<div class="omen-slot ${value?'filled':''}"><label><span>d20 ${i+1}</span><input type="number" inputmode="numeric" min="1" max="20" step="1" value="${value||''}" placeholder="—" data-omen-slot="${esc(key)}" aria-label="Resultado guardado do d20 ${i+1}"></label><button type="button" class="ghost omen-use" data-omen-use="${esc(key)}" ${value?'':'disabled'}>${value?'Usar':'Vazio'}</button></div>`;
  }).join('');
  const filled=Array.from({length:capacity},(_,i)=>state.choiceDetails?.[storedOmenSlotKey(a,i)]).filter(v=>Number(v)>=1&&Number(v)<=20).length;
  return `<section class="omen-tracker" data-ability-tool="stored-omens"><div class="omen-tracker-head"><div><span class="omen-kicker">PRESSÁGIOS GUARDADOS</span><b>Anote os d20 reservados</b></div><span class="pill ${filled===capacity?'good':''}">${filled}/${capacity}</span></div><p class="muted compact">Anote aqui os resultados rolados pela habilidade. “Usar” limpa apenas aquele presságio.</p><div class="omen-slot-grid" data-omen-capacity="${capacity}">${slots}</div>${filled?`<button type="button" class="ghost omen-clear" data-omen-clear="${esc(abilityKey(a))}" data-omen-count="${capacity}">Limpar todos</button>`:''}</section>`;
}

function abilityToolKey(a,field){return `tool:${abilityKey(a)}:${field}`}
function abilityToolText(a,field){return String(state.choiceDetails?.[abilityToolKey(a,field)]||'')}
function abilityToolBool(a,field){return state.choiceDetails?.[abilityToolKey(a,field)]==='1'}
function abilityToolCapacity(st){return st>=30?3:st>=16?2:1}

function renderSecretTracker(a,st){
  if(a.id!=='segredo-guardado')return '';
  const capacity=abilityToolCapacity(st),keys=Array.from({length:capacity},(_,i)=>abilityToolKey(a,`secret-${i}`));
  const filled=keys.filter(k=>String(state.choiceDetails?.[k]||'').trim()).length;
  const slots=keys.map((key,i)=>{
    const value=state.choiceDetails?.[key]||'';
    return `<div class="ability-note-slot ${value?'filled':''}"><label><span>Segredo ${i+1}</span><input type="text" value="${esc(value)}" placeholder="Ex.: nome verdadeiro, traição, plano…" data-ability-tool-field="${esc(key)}"></label><button type="button" class="ghost" data-ability-tool-clear="${esc(key)}">Esquecer</button></div>`;
  }).join('');
  return `<section class="ability-toolbox secret-tracker" data-ability-tool="secrets"><div class="ability-toolbox-head"><div><span>SEGREDOS GUARDADOS</span><b>O que Angerona está mantendo</b></div><span class="pill" data-tool-count>${filled}/${capacity}</span></div><p class="muted compact">Registre os segredos mecanicamente válidos. Ao atingir o limite, substitua um dos registros antigos.</p><div class="ability-note-grid">${slots}</div>${filled?`<button type="button" class="ghost ability-tool-clear-all" data-ability-tool-clear-many="${esc(keys.join('|'))}">Esquecer todos</button>`:''}</section>`;
}

function renderToxicVialTracker(a){
  if(a.id!=='transfusao-toxica')return '';
  const key=abilityToolKey(a,'vial'),value=abilityToolText(a,'vial');
  return `<section class="ability-toolbox vial-tracker" data-ability-tool="toxic-vial"><div class="ability-toolbox-head"><div><span>AMPOLA ARMAZENADA</span><b>${value?'Condição pronta para reutilizar':'Nenhuma condição guardada'}</b></div><span class="pill ${value?'good':''}">${value?'cheia':'vazia'}</span></div><p class="muted compact">Anote a condição, veneno, doença ou toxina extraída. A ampola perde o efeito ao fim da cena.</p><div class="ability-tool-row"><label class="ability-tool-field"><span>Conteúdo</span><input type="text" value="${esc(value)}" placeholder="Ex.: Envenenado, Sangrando, toxina…" data-ability-tool-field="${esc(key)}"></label><button type="button" class="ghost" data-ability-tool-clear="${esc(key)}">Aplicar / esvaziar</button></div></section>`;
}

function renderRelicTracker(a,st){
  if(a.id!=='relicarios-funerarios')return '';
  const key=abilityToolKey(a,'relics'),max=abilityToolCapacity(st),stored=Math.max(0,Number(state.choiceDetails?.[key])||0),current=Math.min(stored,max);
  return `<section class="ability-toolbox relic-tracker" data-ability-tool="funerary-relics"><div class="ability-toolbox-head"><div><span>RELICÁRIOS FUNERÁRIOS</span><b>Relicários disponíveis</b></div><span class="pill ${current===max?'good':''}">${current}/${max}</span></div><p class="muted compact">Reponha ao fim de um descanso longo ou no início de uma missão/evento. Consumir reduz um relicário disponível.</p><div class="relic-counter"><button type="button" data-ability-tool-number="${esc(key)}:-1" data-tool-max="${max}" aria-label="Remover um relicário">−</button><strong>${current}</strong><button type="button" data-ability-tool-number="${esc(key)}:1" data-tool-max="${max}" aria-label="Adicionar um relicário">+</button><button type="button" class="ghost" data-ability-tool-set="${esc(key)}:${max}">Repor ${max}</button><button type="button" class="primary" data-ability-tool-number="${esc(key)}:-1" data-tool-max="${max}" ${current?'':'disabled'}>Consumir</button></div></section>`;
}

function renderEnvyTargetTracker(a){
  if(a.id!=='objeto-da-inveja')return '';
  const targetKey=abilityToolKey(a,'target'),swapKey=abilityToolKey(a,'swap-used'),target=abilityToolText(a,'target'),swap=abilityToolBool(a,'swap-used');
  return `<section class="ability-toolbox envy-target-tracker" data-ability-tool="envy-target"><div class="ability-toolbox-head"><div><span>OBJETO DA INVEJA</span><b>${target?esc(target):'Nenhum alvo definido'}</b></div><span class="pill ${target?'good':''}">${target?'ativo':'sem alvo'}</span></div><p class="muted compact">Mantenha aqui a criatura escolhida nesta cena. A troca normal só pode acontecer uma vez por cena.</p><label class="ability-tool-field"><span>Alvo atual</span><input type="text" value="${esc(target)}" placeholder="Nome da criatura…" data-ability-tool-field="${esc(targetKey)}"></label><label class="ability-tool-check"><input type="checkbox" data-ability-tool-toggle="${esc(swapKey)}" ${swap?'checked':''}><span>Troca desta cena já utilizada</span></label><button type="button" class="ghost ability-tool-clear-all" data-ability-tool-clear-many="${esc([targetKey,swapKey].join('|'))}">Nova cena · limpar controle</button></section>`;
}

function renderEchoTracker(a,st){
  if(a.id!=='eco-travessia')return '';
  const pointKey=abilityToolKey(a,'point'),returnKey=abilityToolKey(a,'return-used'),allyKey=abilityToolKey(a,'ally-route-used'),point=abilityToolText(a,'point'),returned=abilityToolBool(a,'return-used'),allyUsed=abilityToolBool(a,'ally-route-used');
  return `<section class="ability-toolbox echo-tracker" data-ability-tool="travel-echo"><div class="ability-toolbox-head"><div><span>ECO DE TRAVESSIA</span><b>${point?esc(point):'Nenhum ponto marcado'}</b></div><span class="pill ${point&&!returned?'good':''}">${!point?'sem eco':returned?'retorno usado':'retorno disponível'}</span></div><p class="muted compact">Anote o ponto marcado para não perder a referência durante a cena.</p><label class="ability-tool-field"><span>Ponto marcado</span><input type="text" value="${esc(point)}" placeholder="Ex.: atrás do altar, corredor oeste…" data-ability-tool-field="${esc(pointKey)}"></label><label class="ability-tool-check"><input type="checkbox" data-ability-tool-toggle="${esc(returnKey)}" ${returned?'checked':''}><span>Retorno da prole já utilizado</span></label>${st>=30?`<label class="ability-tool-check"><input type="checkbox" data-ability-tool-toggle="${esc(allyKey)}" ${allyUsed?'checked':''} ${returned?'':'disabled'}><span>Rota adicional do aliado já utilizada</span></label>`:''}<button type="button" class="ghost ability-tool-clear-all" data-ability-tool-clear-many="${esc([pointKey,returnKey,allyKey].join('|'))}">Limpar eco</button></section>`;
}

function renderAbilityStateTools(a,st){
  return renderSecretTracker(a,st)+renderToxicVialTracker(a)+renderRelicTracker(a,st)+renderEnvyTargetTracker(a)+renderEchoTracker(a,st);
}

function renderAbility(a){
  const key=abilityKey(a),visual=abilityVisual(a),inDeck=abilityInDeck(a),maxSt=magicAbilityStakeMax(a),rawSt=stakesOf(a),st=Math.min(rawSt,maxSt),locked=a.type==='active'&&state.level<a.level,cost=a.type==='active'?a.cost:null;
  const tiers=a.tiers?[['low','0–15',a.tiers.low,st<=15],['mid','16–29',a.tiers.mid,st>=16&&st<=29],['high','30+',a.tiers.high,st>=30]].filter(x=>x[2]):[];
  const complex=(a.coreBlocks||[]).some(b=>b.type==='variants'||b.type==='options'),hasCoreNote=(a.coreBlocks||[]).some(b=>b.type==='note');
  const summary=String(a.summary||'');
  const summaryHtml=complex&&summary.length>260?`<details class="ability-lore"><summary>Descrição da habilidade</summary>${renderStructuredText(summary)}</details>`:`<div class="ability-summary">${renderStructuredText(summary)}</div>`;
  const simpleFallback=!tiers.length&&!complex&&!hasCoreNote&&a.extra?`<div class="ability-tier-list single"><div class="ability-tier current"><div class="ability-tier-copy">${renderStructuredText(a.extra)}</div></div></div>`:'';
  const banner=visual.imageUrl?`<div class="ability-art-banner"><img src="${esc(visual.imageUrl)}" alt=""><div class="ability-art-shade"></div><div class="ability-art-actions"><button type="button" data-ability-image-upload="${esc(key)}">Trocar imagem</button><button type="button" class="danger" data-ability-image-clear="${esc(key)}" aria-label="Remover imagem">×</button></div></div>`:'';
  const visualConfig=`<details class="ability-visual-config"><summary>Imagem & baralho</summary><div class="ability-visual-config-body"><div class="ability-visual-actions"><button type="button" data-ability-image-upload="${esc(key)}">${visual.imageUrl?'Trocar banner':'Adicionar banner'}</button>${visual.imageUrl?`<button type="button" class="ghost" data-ability-image-clear="${esc(key)}">Remover imagem</button>`:''}</div><label><span>Resumo do baralho <small>opcional · até 180 caracteres</small></span><input type="text" maxlength="180" value="${esc(visual.summary)}" placeholder="${esc(abilityDeckSummary(a))}" data-ability-deck-summary="${esc(key)}"></label><p class="muted compact">O banner só aparece nesta habilidade e na carta rápida. O texto completo continua exatamente aqui na ficha.</p></div></details>`;
  return `<article class="ability-card ${locked?'ability-locked':''} ${a.type==='active'?'active-ability':'passive-ability'} ${a.isExtra?'extra-ability':''} ${complex?'ability-complex':''} ${visual.imageUrl?'has-ability-art':''}" data-theme-component="ability" data-ability-key="${esc(key)}" data-ability-id="${esc(a.id||key)}" data-ability-type="${esc(a.type||'passive')}" data-ability-source="${esc(a.sourceGodId||state.godId||'')}" data-theme-frame="ability">${banner}<div class="ability-head"><div><div class="row ability-title-row"><b>${esc(a.name)}</b>${a.sourceGodId&&a.sourceGodId!==state.godId?`<span class="pill warn">${godById(a.sourceGodId)?.name||'Legado'}</span>`:''}</div><div class="ability-meta">${a.type==='active'?(a.isExtra?'<span class="meta-extra">Extra</span>':`<span>Nv ${a.level}</span><span>${cost} EN</span>`):'<span>Passiva</span>'}${state.magic?.enabled&&maxSt===29?'<span>mágico · até 29</span>':''}</div></div><button type="button" class="ability-deck-toggle ${inDeck?'active':''}" data-ability-deck-toggle="${esc(key)}" aria-pressed="${inDeck?'true':'false'}" title="${inDeck?'Remover do baralho rápido':'Adicionar ao baralho rápido'}">${inDeck?'★ No baralho':'☆ Baralho'}</button></div>${summaryHtml}${visualConfig}${renderCoreBlocks(a)}${renderAbilityChoices(a)}${renderAbilityResources(a)}${renderAbilityUsage(a)}${tiers.length?`<div class="ability-tier-list">${tiers.map(([key,label,text,current])=>`<div class="ability-tier ${current?'current':''}" data-tier="${key}"><b>${label}</b><div class="ability-tier-copy">${renderStructuredText(text)}</div></div>`).join('')}</div><div class="stake-compact"><div class="row between"><span>Estacas</span><b>${st}/${maxSt}</b></div><input type="range" min="0" max="${maxSt}" value="${st}" data-stakes="${key}" data-stake-max="${maxSt}"><div class="stake-quick"><button data-stake-set="${key}:0" data-stake-limit="${maxSt}">0</button><button data-stake-set="${key}:16" data-stake-limit="${maxSt}">16</button>${maxSt>=30?`<button data-stake-set="${key}:30" data-stake-limit="${maxSt}">30</button>`:''}</div></div>`:simpleFallback}${renderStoredOmens(a,st)}${renderAbilityStateTools(a,st)}${a.extra&&a.tiers&&!hasCoreNote?`<details class="ability-notes"><summary>Observações</summary>${renderStructuredText(a.extra)}</details>`:''}${a.type==='active'?`<div class="ability-actions">${a.isExtra?'<span class="pill warn">Habilidade extra</span>':(locked?`<span class="locked">Bloqueada até o nível ${a.level}</span>`:`<button class="primary" data-use-ability="${key}" data-cost="${cost}">Usar · −${cost} EN</button>`)}${a.isExtra?'':`<small>EN atual ${state.currentEnergy}</small>`}</div>`:''}</article>`;
}

function applyManualResource(kind,input){
  const delta=Number(input?.value);if(!Number.isFinite(delta)||delta===0){notify('Digite um ajuste, por exemplo -37 ou 20.');return}
  if(kind==='hp')setHp(state.currentHp+delta);else if(kind==='en')setEnergy(state.currentEnergy+delta);else if(kind==='san')setSanity(state.currentSanity+delta);else return;
  if(input)input.value='';save();renderSheet();const label=kind==='hp'?'HP':kind==='en'?'Energia':'Sanidade';notify(`${label} ${delta>0?'+':''}${delta}.`);
}

  let abilityMasonryFrame=0,abilityMasonryResizeBound=false;
  function layoutAbilityMasonry(){
    cancelAnimationFrame(abilityMasonryFrame);
    abilityMasonryFrame=requestAnimationFrame(()=>{
      const desktop=window.innerWidth>760;
      document.querySelectorAll('.ability-grid').forEach(grid=>{
        const cards=[...grid.children].filter(el=>el.classList?.contains('ability-card'));
        cards.forEach(card=>card.style.gridRowEnd='');
        if(!desktop||!cards.length)return;
        const style=getComputedStyle(grid),row=parseFloat(style.gridAutoRows)||8,gap=parseFloat(style.rowGap)||10;
        cards.forEach(card=>{
          const height=card.getBoundingClientRect().height;
          const span=Math.max(1,Math.ceil((height+gap)/(row+gap)));
          card.style.gridRowEnd=`span ${span}`;
        });
      });
    });
  }
  function bindAbilityMasonry(){
    if(!abilityMasonryResizeBound){
      window.addEventListener('resize',layoutAbilityMasonry,{passive:true});
      abilityMasonryResizeBound=true;
    }
    document.querySelectorAll('.ability-card details').forEach(el=>el.addEventListener('toggle',()=>requestAnimationFrame(layoutAbilityMasonry)));
    requestAnimationFrame(()=>requestAnimationFrame(layoutAbilityMasonry));
  }

  const SHEET_TABS=new Set(['status','combat','inventory','familiars','roma','magic','history','notes']);
  function bindActivePane(tab){
    const pane=sheetView.querySelector('.sheet-main > .tab-pane[data-pane="'+tab+'"]');
    if(!pane)return;
    if(pane.dataset.duoActiveBound==='1'){
      if(tab==='combat')requestAnimationFrame(layoutAbilityMasonry);
      return;
    }
    if(tab==='status'){bindSkillTraining();bindSkillMatrix();bindTalents();bindLegacy();}
    else if(tab==='inventory')bindInventory();
    else if(tab==='familiars')bindFamiliars();
    else if(tab==='roma')bindRoma();
    else if(tab==='magic')bindMagic();
    else if(tab==='combat')bindAbilityMasonry();
    pane.dataset.duoActiveBound='1';
  }

  function switchSheetTab(target){
    if(!SHEET_TABS.has(target)||state.activeTab===target)return;
    const prev=state.activeTab;
    const dirty=sheetWriteSequence!==lastRenderedWriteSequence;
    const panes=[...sheetView.querySelectorAll('.sheet-main > .tab-pane[data-pane]')];
    const next=panes.find(p=>p.dataset.pane===target);
    const nav=sheetView.querySelector('.sheet-tab-scroll');
    if(!next||!nav){
      state.activeTab=target;
      if(!save()){state.activeTab=prev;return}
      renderSheet();
      return;
    }
    state.activeTab=target;
    if(!save()){state.activeTab=prev;return}
    // Any data edit since the most recent render forces the original, complete path.
    // Pure navigation only changes the active view and binds it once.
    if(dirty){renderSheet();return}
    panes.forEach(p=>{
      const active=p.dataset.pane===target;
      p.classList.toggle('hidden',!active);
      p.setAttribute('aria-hidden',active?'false':'true');
    });
    nav.querySelectorAll('[data-tab]').forEach(button=>{
      const active=button.dataset.tab===target;
      button.classList.toggle('active',active);
      button.setAttribute('aria-current',active?'page':'false');
    });
    bindActivePane(target);
    lastRenderedWriteSequence=sheetWriteSequence;
    requestAnimationFrame(()=>{
      const active=nav.querySelector('[data-tab].active');
      if(!active||!nav.isConnected)return;
      nav.scrollLeft=Math.max(0,active.offsetLeft-(nav.clientWidth-active.offsetWidth)/2);
    });
  }

  function bindSheet(){
    syncShellChrome();
    const tabNav=document.querySelector('.sheet-tabs'),tabScroller=tabNav?.querySelector('.sheet-tab-scroll');
    if(tabNav&&tabScroller){
      const left=tabNav.querySelector('.sheet-tab-edge--left'),right=tabNav.querySelector('.sheet-tab-edge--right');
      const updateTabEdges=()=>{
        const max=Math.max(0,tabScroller.scrollWidth-tabScroller.clientWidth),x=tabScroller.scrollLeft;
        const canLeft=x>4,canRight=x<max-4;
        tabNav.classList.toggle('can-scroll-left',canLeft);
        tabNav.classList.toggle('can-scroll-right',canRight);
        if(left){left.disabled=!canLeft;left.setAttribute('aria-disabled',canLeft?'false':'true')}
        if(right){right.disabled=!canRight;right.setAttribute('aria-disabled',canRight?'false':'true')}
      };
      const centerActiveTab=()=>{
        const active=tabScroller.querySelector('[data-tab].active');
        if(!active)return;
        const target=active.offsetLeft-(tabScroller.clientWidth-active.offsetWidth)/2;
        tabScroller.scrollLeft=Math.max(0,target);
        updateTabEdges();
      };
      tabScroller.addEventListener('scroll',updateTabEdges,{passive:true});
      document.querySelectorAll('[data-tab-scroll]').forEach(btn=>btn.onclick=()=>{
        const dir=Number(btn.dataset.tabScroll)||0;
        tabScroller.scrollBy({left:dir*Math.max(160,tabScroller.clientWidth*.78),behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?'auto':'smooth'});
      });
      requestAnimationFrame(()=>{centerActiveTab();requestAnimationFrame(updateTabEdges)});
    }
    const mobileProfileToggle=byId('railMobileProfileToggle');
    if(mobileProfileToggle){
      mobileProfileToggle.onclick=()=>{
        const rail=mobileProfileToggle.closest('.character-rail');
        if(!rail)return;
        const expanded=rail.dataset.mobileExpanded==='true';
        const next=!expanded;
        rail.dataset.mobileExpanded=next?'true':'false';
        mobileProfileToggle.setAttribute('aria-expanded',next?'true':'false');
        mobileProfileToggle.textContent=next?'Ocultar perfil':'Ver perfil completo';
        try{sessionStorage.setItem('duodecima_mobile_profile_expanded',next?'1':'0')}catch(_){};
      };
    }
    document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>switchSheetTab(b.dataset.tab));
    document.querySelectorAll('[data-go-tab]').forEach(b=>b.onclick=()=>switchSheetTab(b.dataset.goTab));
    document.querySelectorAll('[data-ability-image-upload]').forEach(b=>b.onclick=()=>{
      const key=b.dataset.abilityImageUpload;if(!key)return;
      chooseStoredImage(url=>{const visual=abilityVisualState(key),previous=visual.imageUrl;visual.imageUrl=url;if(!save()){visual.imageUrl=previous;return}renderSheet();notify('Banner da habilidade atualizado.')},1200,120000);
    });
    document.querySelectorAll('[data-ability-image-clear]').forEach(b=>b.onclick=()=>{
      const key=b.dataset.abilityImageClear;if(!key)return;const visual=abilityVisualState(key);visual.imageUrl='';save();renderSheet();notify('Banner da habilidade removido.');
    });
    document.querySelectorAll('[data-ability-deck-toggle]').forEach(b=>b.onclick=()=>{
      const key=b.dataset.abilityDeckToggle;if(!key)return;state.abilityDeck=Array.isArray(state.abilityDeck)?state.abilityDeck:[];
      if(state.abilityDeck.includes(key))state.abilityDeck=state.abilityDeck.filter(x=>x!==key);
      else{if(state.abilityDeck.length>=3){notify('O baralho rápido comporta até 3 habilidades. Remova uma antes de adicionar outra.');return}state.abilityDeck.push(key)}
      save();renderSheet();
    });
    document.querySelectorAll('[data-ability-deck-summary]').forEach(input=>input.onchange=()=>{const key=input.dataset.abilityDeckSummary;if(!key)return;abilityVisualState(key).summary=String(input.value||'').slice(0,180);save();renderSheet()});
    const openAbilityFromDeck=key=>{
      const card=[...document.querySelectorAll('[data-ability-key]')].find(el=>el.dataset.abilityKey===key);if(!card)return;
      card.scrollIntoView({behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?'auto':'smooth',block:'center'});card.classList.add('ability-jump-highlight');setTimeout(()=>card.classList.remove('ability-jump-highlight'),1600);
    };
    document.querySelectorAll('[data-open-ability-button]').forEach(b=>b.onclick=e=>{e.stopPropagation();openAbilityFromDeck(b.dataset.openAbilityButton)});
    document.querySelectorAll('[data-open-ability]').forEach(card=>{
      card.onclick=e=>{if(e.target.closest('button,input,select,textarea,label,a,summary'))return;openAbilityFromDeck(card.dataset.openAbility)};
      card.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openAbilityFromDeck(card.dataset.openAbility)}};
    });

    document.querySelectorAll('[data-edit-equipment]').forEach(b=>b.onclick=()=>{const target=b.dataset.editEquipment;state.activeTab='inventory';save();renderSheet();setTimeout(()=>{let el=null;if(target==='armor')el=byId('armorEditor');else if(target==='shield')el=byId('shieldEditor');else if(target.startsWith('weapon:'))el=document.querySelector(`[data-weapon-card="${target.slice(7)}"]`);else if(target.startsWith('item:'))el=document.querySelector(`[data-item-card="${target.slice(5)}"]`);if(el){el.classList.add('edit-flash');el.scrollIntoView({behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?'auto':'smooth',block:'center'});setTimeout(()=>el.classList.remove('edit-flash'),1400)}},0)});
    // Seleção puramente visual do baralho. Não altera nenhuma mecânica nem é salva no JSON;
    // existe para temas poderem destacar uma carta clicada/focada de forma consistente.
    document.querySelectorAll('[data-theme-selectable="true"]').forEach(card=>{
      const selectCard=()=>{const host=card.closest('[data-theme-component="equipment-deck"]')||document;host.querySelectorAll('[data-theme-selectable="true"]').forEach(other=>{other.dataset.themeSelected='false';other.classList.remove('theme-selected');other.setAttribute('aria-pressed','false')});card.dataset.themeSelected='true';card.classList.add('theme-selected');card.setAttribute('aria-pressed','true')};
      card.addEventListener('click',e=>{if(e.target.closest('button,input,select,textarea,label,a'))return;selectCard()});
      card.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!e.target.closest('button,input,select,textarea,label,a')){e.preventDefault();selectCard()}});
    });
    const bindLevelChange = el => { if(!el) return; el.onchange=e=>{const old=state.level;state.level=clamp(parseInt(e.target.value||CORE_LEVEL_MIN,10),CORE_LEVEL_MIN,CORE_LEVEL_MAX);while(spentLevelPoints()>earnedLevelPoints()){const k=Object.keys(state.levelAttributes).find(x=>state.levelAttributes[x]>0);if(!k)break;state.levelAttributes[k]--}syncCurrentCaps();save();renderSheet();if(state.level!==old)notify('Nível atualizado.')}; };
    bindLevelChange(byId('levelInput'));
    bindLevelChange(byId('levelOrbInput'));
    const sn=byId('sheetNameInput');if(sn)sn.onchange=e=>{state.name=e.target.value;save();renderSheet()};
    const sp=byId('sheetPlayerInput');if(sp)sp.onchange=e=>{state.player=e.target.value;save()};
    byId('backCreation').onclick=()=>{state.isCreated=false;save();render()};
    document.querySelectorAll('[data-base-inc]').forEach(b=>b.onclick=()=>changeBase(b.dataset.baseInc,1));document.querySelectorAll('[data-base-dec]').forEach(b=>b.onclick=()=>changeBase(b.dataset.baseDec,-1));
    document.querySelectorAll('[data-lvl-inc]').forEach(b=>b.onclick=()=>changeLevelAttr(b.dataset.lvlInc,1));document.querySelectorAll('[data-lvl-dec]').forEach(b=>b.onclick=()=>changeLevelAttr(b.dataset.lvlDec,-1));
    document.querySelectorAll('[data-resource]').forEach(b=>b.onclick=()=>{state.resourceCurrent=clamp((state.resourceCurrent||0)+Number(b.dataset.resource),0,resourceMax());save();renderSheet()});

document.querySelectorAll('[data-divine-resource-apply]').forEach(b=>b.onclick=()=>{const r=resourceByKey(b.dataset.divineResourceApply),input=byId(b.dataset.manualInput),delta=Number(input?.value);if(!r||!Number.isFinite(delta)||delta===0){notify('Digite um ajuste válido para o recurso.');return}setResourceValue(r,resourceValue(r)+delta);if(input)input.value='';save();renderSheet()});
document.querySelectorAll('[data-divine-resource-adjust]').forEach(b=>b.onclick=()=>{const raw=b.dataset.divineResourceAdjust||'',idx=raw.lastIndexOf(':'),key=raw.slice(0,idx),delta=Number(raw.slice(idx+1)),r=resourceByKey(key);if(!r)return;setResourceValue(r,resourceValue(r)+delta);save();renderSheet()});
document.querySelectorAll('[data-divine-resource-input]').forEach(input=>input.onkeydown=e=>{if(e.key!=='Enter')return;e.preventDefault();const r=resourceByKey(input.dataset.divineResourceInput),delta=Number(input.value);if(!r||!Number.isFinite(delta)||delta===0)return;setResourceValue(r,resourceValue(r)+delta);input.value='';save();renderSheet()});
document.querySelectorAll('[data-target-resource-add]').forEach(b=>b.onclick=()=>{const key=b.dataset.targetResourceAdd;if(!state.targetResources[key])state.targetResources[key]=[];state.targetResources[key].push({id:uid('target'),name:'Novo alvo',current:0});save();renderSheet()});
document.querySelectorAll('[data-target-resource-name]').forEach(el=>el.oninput=()=>{const raw=el.dataset.targetResourceName||'',idx=raw.lastIndexOf(':'),key=raw.slice(0,idx),id=raw.slice(idx+1),row=(state.targetResources?.[key]||[]).find(x=>x.id===id);if(row){row.name=el.value;save()}});
document.querySelectorAll('[data-target-resource-adjust]').forEach(b=>b.onclick=()=>{const raw=b.dataset.targetResourceAdjust||'',last=raw.lastIndexOf(':'),prev=raw.lastIndexOf(':',last-1),key=raw.slice(0,prev),id=raw.slice(prev+1,last),delta=Number(raw.slice(last+1)),r=resourceByKey(key),row=(state.targetResources?.[key]||[]).find(x=>x.id===id);if(!r||!row)return;row.current=clamp((Number(row.current)||0)+delta,0,resourceMaxFor(r));save();renderSheet()});
document.querySelectorAll('[data-target-resource-remove]').forEach(b=>b.onclick=()=>{const raw=b.dataset.targetResourceRemove||'',idx=raw.lastIndexOf(':'),key=raw.slice(0,idx),id=raw.slice(idx+1);state.targetResources[key]=(state.targetResources?.[key]||[]).filter(x=>x.id!==id);save();renderSheet()});
document.querySelectorAll('[data-target-resource-clear]').forEach(b=>b.onclick=()=>{const key=b.dataset.targetResourceClear;if(!(state.targetResources?.[key]||[]).length)return;if(!confirm('Limpar todos os alvos acompanhados neste recurso?'))return;state.targetResources[key]=[];save();renderSheet()});
document.querySelectorAll('[data-ability-choice]').forEach(el=>el.onchange=()=>{const [aKey,choiceId,optId]=String(el.dataset.abilityChoice||'').split('|'),set=effectiveAbilitySet(),all=[...(set?.passives||[]),...(set?.actives||[])],a=all.find(x=>abilityKey(x)===aKey),choice=abilityChoiceDefs(a).find(c=>c.id===choiceId);if(!a||!choice)return;const key=choiceStateKey(a,choice),current=Array.isArray(state.abilityChoices[key])?[...state.abilityChoices[key]]:[],limit=choiceLimit(a,choice),has=current.includes(optId);if(el.checked&&!has){if(current.length>=limit){notify(`Você já escolheu ${limit} opção(ões) nesta habilidade.`);renderSheet();return}current.push(optId)}else if(!el.checked&&has){if(choice.allowReplace===false&&current.length){const ok=confirm('Esta escolha é permanente pelas regras. Remover manualmente mesmo assim?');if(!ok){renderSheet();return}}current.splice(current.indexOf(optId),1)}state.abilityChoices[key]=current.slice(0,limit);save();renderSheet()});
document.querySelectorAll('[data-choice-detail]').forEach(el=>el.oninput=()=>{state.choiceDetails[el.dataset.choiceDetail]=el.value;save()});
document.querySelectorAll('[data-ability-use-adjust]').forEach(b=>b.onclick=()=>{const raw=b.dataset.abilityUseAdjust||'',idx=raw.lastIndexOf(':'),key=raw.slice(0,idx),delta=Number(raw.slice(idx+1)),set=effectiveAbilitySet(),a=[...(set?.passives||[]),...(set?.actives||[])].find(x=>abilityKey(x)===key),rule=a?abilityUsageRule(a):null;if(!rule)return;state.abilityUses[key]=clamp((Number(state.abilityUses[key])||0)+delta,0,rule.max);save();renderSheet()});
document.querySelectorAll('[data-reset-ability-use]').forEach(b=>b.onclick=()=>{state.abilityUses[b.dataset.resetAbilityUse]=0;save();renderSheet()});
    document.querySelectorAll('[data-hp]').forEach(b=>b.onclick=()=>{setHp(state.currentHp+Number(b.dataset.hp));save();renderSheet()});
    document.querySelectorAll('[data-en]').forEach(b=>b.onclick=()=>{setEnergy(state.currentEnergy+Number(b.dataset.en));save();renderSheet()});
    document.querySelectorAll('[data-san]').forEach(b=>b.onclick=()=>{setSanity(state.currentSanity+Number(b.dataset.san));save();renderSheet()});
    document.querySelectorAll('[data-en-full]').forEach(b=>b.onclick=()=>{setEnergy(energyMax());save();renderSheet()});
    document.querySelectorAll('[data-manual-resource]').forEach(b=>b.onclick=()=>applyManualResource(b.dataset.manualResource,byId(b.dataset.manualInput)));
    document.querySelectorAll('[data-resource-manual-input]').forEach(input=>input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();applyManualResource(input.dataset.resourceManualInput,input)}});
    document.querySelectorAll('[data-omen-slot]').forEach(input=>{
      const commit=()=>{
        state.choiceDetails=state.choiceDetails||{};
        const key=input.dataset.omenSlot,raw=String(input.value||'').trim();
        if(!raw){delete state.choiceDetails[key];save();renderSheet();return}
        const value=clamp(Math.round(Number(raw)||1),1,20);
        state.choiceDetails[key]=String(value);input.value=String(value);save();renderSheet();
      };
      input.onchange=commit;
      input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();input.blur()}};
    });
    document.querySelectorAll('[data-omen-use]').forEach(btn=>btn.onclick=()=>{
      state.choiceDetails=state.choiceDetails||{};
      const key=btn.dataset.omenUse,value=state.choiceDetails[key];
      if(!value)return;
      delete state.choiceDetails[key];save();renderSheet();notify(`Presságio ${value} marcado como usado.`);
    });
    document.querySelectorAll('[data-omen-clear]').forEach(btn=>btn.onclick=()=>{
      state.choiceDetails=state.choiceDetails||{};
      const prefix=`omen:${btn.dataset.omenClear}:`,count=Math.max(1,Number(btn.dataset.omenCount)||1);
      for(let i=0;i<count;i++)delete state.choiceDetails[`${prefix}${i}`];
      save();renderSheet();notify('Presságios guardados limpos.');
    });

    document.querySelectorAll('[data-ability-tool-field]').forEach(input=>input.oninput=()=>{
      state.choiceDetails=state.choiceDetails||{};
      const key=input.dataset.abilityToolField,value=input.value;
      if(value.trim())state.choiceDetails[key]=value;else delete state.choiceDetails[key];
      const slot=input.closest('.ability-note-slot');if(slot)slot.classList.toggle('filled',!!value.trim());
      const box=input.closest('.ability-toolbox'),badge=box?.querySelector('[data-tool-count]');
      if(box&&badge){
        const fields=[...box.querySelectorAll('[data-ability-tool-field]')],filled=fields.filter(el=>String(el.value||'').trim()).length;
        badge.textContent=`${filled}/${fields.length}`;
      }
      if(box){
        const head=box.querySelector('.ability-toolbox-head b'),status=box.querySelector('.ability-toolbox-head>.pill'),filled=!!value.trim();
        if(box.dataset.abilityTool==='toxic-vial'){
          if(head)head.textContent=filled?'Condição pronta para reutilizar':'Nenhuma condição guardada';
          if(status){status.textContent=filled?'cheia':'vazia';status.classList.toggle('good',filled)}
        }else if(box.dataset.abilityTool==='envy-target'){
          if(head)head.textContent=filled?value.trim():'Nenhum alvo definido';
          if(status){status.textContent=filled?'ativo':'sem alvo';status.classList.toggle('good',filled)}
        }else if(box.dataset.abilityTool==='travel-echo'){
          const returned=box.querySelector('[data-ability-tool-toggle]')?.checked===true;
          if(head)head.textContent=filled?value.trim():'Nenhum ponto marcado';
          if(status){status.textContent=!filled?'sem eco':returned?'retorno usado':'retorno disponível';status.classList.toggle('good',filled&&!returned)}
        }
      }
      save();
    });
    document.querySelectorAll('[data-ability-tool-field]').forEach(input=>input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();input.blur()}});
    document.querySelectorAll('[data-ability-tool-clear]').forEach(btn=>btn.onclick=()=>{
      state.choiceDetails=state.choiceDetails||{};
      const key=btn.dataset.abilityToolClear;if(!key)return;
      const old=state.choiceDetails[key];delete state.choiceDetails[key];save();renderSheet();
      if(old)notify('Registro removido.');
    });
    document.querySelectorAll('[data-ability-tool-clear-many]').forEach(btn=>btn.onclick=()=>{
      state.choiceDetails=state.choiceDetails||{};
      const keys=String(btn.dataset.abilityToolClearMany||'').split('|').filter(Boolean);
      keys.forEach(key=>delete state.choiceDetails[key]);save();renderSheet();
    });
    document.querySelectorAll('[data-ability-tool-toggle]').forEach(input=>input.onchange=()=>{
      state.choiceDetails=state.choiceDetails||{};
      const key=input.dataset.abilityToolToggle;if(!key)return;
      if(input.checked)state.choiceDetails[key]='1';else delete state.choiceDetails[key];
      save();renderSheet();
    });
    document.querySelectorAll('[data-ability-tool-number]').forEach(btn=>btn.onclick=()=>{
      state.choiceDetails=state.choiceDetails||{};
      const raw=String(btn.dataset.abilityToolNumber||''),idx=raw.lastIndexOf(':'),key=raw.slice(0,idx),delta=Number(raw.slice(idx+1));
      if(!key||!Number.isFinite(delta))return;
      const max=Number(btn.dataset.toolMax)||3,current=clamp(Number(state.choiceDetails[key])||0,0,max);
      state.choiceDetails[key]=String(clamp(current+delta,0,max));save();renderSheet();
    });
    document.querySelectorAll('[data-ability-tool-set]').forEach(btn=>btn.onclick=()=>{
      state.choiceDetails=state.choiceDetails||{};
      const raw=String(btn.dataset.abilityToolSet||''),idx=raw.lastIndexOf(':'),key=raw.slice(0,idx),value=Number(raw.slice(idx+1));
      if(!key||!Number.isFinite(value))return;
      state.choiceDetails[key]=String(Math.max(0,value));save();renderSheet();
    });
    document.querySelectorAll('[data-stakes]').forEach(input=>input.onchange=()=>{state.abilityStakes[input.dataset.stakes]=clamp(Number(input.value),0,Number(input.dataset.stakeMax)||30);save();renderSheet()});
    document.querySelectorAll('[data-core-stakes]').forEach(input=>input.onchange=()=>{state.abilityStakes[input.dataset.coreStakes]=clamp(Number(input.value),0,30);save();renderSheet()});
    document.querySelectorAll('[data-core-stake-set]').forEach(btn=>btn.onclick=()=>{const raw=btn.dataset.coreStakeSet||'',idx=raw.lastIndexOf(':'),key=raw.slice(0,idx),value=Number(raw.slice(idx+1));if(!key)return;state.abilityStakes[key]=clamp(value,0,30);save();renderSheet()});
    document.querySelectorAll('[data-stake-set]').forEach(b=>b.onclick=()=>{const idx=b.dataset.stakeSet.lastIndexOf(':'),key=b.dataset.stakeSet.slice(0,idx),v=Number(b.dataset.stakeSet.slice(idx+1)),limit=Number(b.dataset.stakeLimit)||30;state.abilityStakes[key]=clamp(v,0,limit);save();renderSheet()});
    document.querySelectorAll('[data-use-ability]').forEach(b=>b.onclick=()=>useAbility(b.dataset.useAbility,Number(b.dataset.cost)));
    document.querySelectorAll('[data-condition]').forEach(c=>c.onchange=()=>toggleCondition(c.dataset.condition,c.checked));
    document.querySelectorAll('[data-remove-condition]').forEach(b=>b.onclick=()=>toggleCondition(b.dataset.removeCondition,false));
    const addConditionBtn=byId('addConditionBtn'); if(addConditionBtn) addConditionBtn.onclick=()=>{const sel=byId('conditionSelect'); if(sel&&sel.value) toggleCondition(sel.value,true)};
    document.querySelectorAll('[data-exhaustion]').forEach(b=>b.onclick=()=>{state.exhaustion=Number(b.dataset.exhaustion);syncCurrentCaps();save();renderSheet()});
    const exSel=byId('combatExhaustionSelect'); if(exSel) exSel.onchange=e=>{state.exhaustion=Number(e.target.value)||0; syncCurrentCaps(); save(); renderSheet()};

    const td=byId('tempDefense');if(td)td.onchange=e=>{state.tempMods.defense=Number(e.target.value)||0;save();renderSheet()};
    const railDef=byId('railDefenseAdjust');if(railDef)railDef.onchange=e=>{state.tempMods.defense=Number(e.target.value)||0;save();renderSheet()};
    const fortunaBlessingToggle=byId('fortunaBlessingToggle');if(fortunaBlessingToggle)fortunaBlessingToggle.onclick=()=>{const activating=!fortunaBlessingIsCurrent();state.fortunaBlessing=activating;state.fortunaBlessingMonth=activating?currentMonthKey():'';syncCurrentCaps();save();renderSheet();notify(activating?'Bênção de Fortuna ativa: +10 no HP máximo até o fim do mês.':'Bênção de Fortuna removida: HP máximo normal restaurado.')};
    const tdr=byId('tempReduction');if(tdr)tdr.onchange=e=>{state.tempMods.damageReduction=Number(e.target.value)||0;save();renderSheet()};
    const pBtn=byId('uploadPortraitBtn'); const pInput=byId('portraitUploadInput'); if(pBtn&&pInput){pBtn.onclick=()=>pInput.click(); pInput.onchange=e=>readImageToHistory(e.target.files?.[0],'portraitUrl')}
    const bBtn=byId('uploadBannerBtn'); const bInput=byId('bannerUploadInput'); if(bBtn&&bInput){bBtn.onclick=()=>bInput.click(); bInput.onchange=e=>readImageToHistory(e.target.files?.[0],'bannerUrl')}
    const heroBtn=byId('heroPortraitUploadBtn'); if(heroBtn&&pInput){heroBtn.onclick=()=>pInput.click()}
    const short=byId('shortRest');if(short)short.onclick=shortRest;const long=byId('longRest');if(long)long.onclick=longRest;const resetUses=byId('resetAbilityUses');if(resetUses)resetUses.onclick=()=>{state.abilityUses={};save();renderSheet();notify('Contadores de uso da cena/combate resetados.')}
    const rd=byId('rollDefense');if(rd)rd.onclick=rollDefense;const ri=byId('rollInitiative');if(ri)ri.onclick=rollInitiative;

    document.querySelectorAll('[data-attr-extra]').forEach(el=>el.onchange=()=>{state.attributeExtras[el.dataset.attrExtra]=clamp(Number(el.value)||0,-10,10);syncCurrentCaps();save();renderSheet()});
    document.querySelectorAll('[data-history]').forEach(el=>el.oninput=()=>{state.history[el.dataset.history]=el.value;save()});
    const notes=byId('notesField');if(notes)notes.oninput=e=>{state.notes=e.target.value;save()};
    bindDeath();
    document.querySelectorAll('[data-consume-item]').forEach(b=>b.onclick=()=>consumeInventoryItem(b.dataset.consumeItem));
    bindActivePane(state.activeTab);
  }

  function bindArmor(){
    byId('armorEquipped').onchange=e=>{state.armor.equipped=e.target.checked;save();renderSheet()};
    byId('armorName').onchange=e=>{state.armor.name=e.target.value;save()};
    byId('armorType').onchange=e=>{state.armor.type=e.target.value;save();renderSheet()};
    byId('armorMaterial').onchange=e=>{state.armor.material=e.target.value;state.armor.resistanceCurrent=materialResistance(state.armor);save();renderSheet()};
    byId('armorVulcano').onchange=e=>{toggleVulcanoForging(state.armor,e.target.checked);save();renderSheet()};
    const upload=byId('uploadArmorImage');if(upload)upload.onclick=()=>chooseStoredImage(url=>{const previous=state.armor.imageUrl;state.armor.imageUrl=url;if(!save()){state.armor.imageUrl=previous;return}renderSheet();notify('Imagem da armadura atualizada.')});
    const clear=byId('clearArmorImage');if(clear)clear.onclick=()=>{state.armor.imageUrl='';save();renderSheet()};
    document.querySelectorAll('[data-armor-res]').forEach(b=>b.onclick=()=>{const m=material(state.armor.material);if(m.unbreakable)return;state.armor.resistanceCurrent=clamp((Number(state.armor.resistanceCurrent)||0)+Number(b.dataset.armorRes),0,materialResistance(state.armor));save();renderSheet()});
  }
  function bindShield(){
    byId('shieldEquipped').onchange=e=>{state.shield.equipped=e.target.checked;save();renderSheet()};
    byId('shieldName').onchange=e=>{state.shield.name=e.target.value;save()};
    byId('shieldMaterial').onchange=e=>{state.shield.material=e.target.value;state.shield.resistanceCurrent=materialResistance(state.shield);save();renderSheet()};
    byId('shieldVulcano').onchange=e=>{toggleVulcanoForging(state.shield,e.target.checked);save();renderSheet()};
    byId('shieldStakes').onchange=e=>{state.shield.stakes=clamp(Number(e.target.value),0,30);save();renderSheet()};
    const upload=byId('uploadShieldImage');if(upload)upload.onclick=()=>chooseStoredImage(url=>{const previous=state.shield.imageUrl;state.shield.imageUrl=url;if(!save()){state.shield.imageUrl=previous;return}renderSheet();notify('Imagem do escudo atualizada.')});
    const clear=byId('clearShieldImage');if(clear)clear.onclick=()=>{state.shield.imageUrl='';save();renderSheet()};
    document.querySelectorAll('[data-shield-res]').forEach(b=>b.onclick=()=>{const m=material(state.shield.material);if(m.unbreakable)return;state.shield.resistanceCurrent=clamp((Number(state.shield.resistanceCurrent)||0)+Number(b.dataset.shieldRes),0,materialResistance(state.shield));save();renderSheet()});
  }
  function bindWeapons(){
    const addWeapon=byId('addWeapon');if(addWeapon)addWeapon.onclick=()=>{const m=material('ferro-aco');state.weapons.push({id:uid('weapon'),name:'Nova arma',type:'corpo-a-corpo',attr:'for',material:'ferro-aco',stakes:0,resistanceCurrent:m.resistance,attackExtra:0,damageExtra:0,equipped:true,imageUrl:'',isHeritage:false,notes:''});save();renderSheet()};
    document.querySelectorAll('[data-remove-weapon]').forEach(b=>b.onclick=()=>{state.weapons=state.weapons.filter(w=>w.id!==b.dataset.removeWeapon);save();renderSheet()});
    document.querySelectorAll('[data-weapon-equipped]').forEach(el=>el.onchange=()=>{const w=state.weapons.find(x=>x.id===el.dataset.weaponEquipped);if(!w)return;w.equipped=el.checked;save();renderSheet()});
    document.querySelectorAll('[data-weapon-heritage]').forEach(el=>el.onchange=()=>{const w=state.weapons.find(x=>x.id===el.dataset.weaponHeritage);if(!w)return;w.isHeritage=el.checked;save();renderSheet()});
    document.querySelectorAll('[data-weapon-vulcano]').forEach(el=>el.onchange=()=>{const w=state.weapons.find(x=>x.id===el.dataset.weaponVulcano);if(!w)return;toggleVulcanoForging(w,el.checked);save();renderSheet()});
    document.querySelectorAll('[data-weapon-field]').forEach(el=>{const handler=()=>{const [id,field]=el.dataset.weaponField.split(':'),w=state.weapons.find(x=>x.id===id);if(!w)return;let value=el.value;if(['stakes','attackExtra','damageExtra'].includes(field))value=Number(value)||0;if(field==='stakes')value=clamp(value,0,30);w[field]=value;if(field==='material'){const m=material(value);w.resistanceCurrent=materialResistance(w)}save();if(field!=='notes'&&field!=='name')renderSheet()};el.onchange=handler;if(el.tagName==='TEXTAREA'||(el.dataset.weaponField||'').endsWith(':name'))el.oninput=handler});
    document.querySelectorAll('[data-upload-weapon-image]').forEach(b=>b.onclick=()=>{const w=state.weapons.find(x=>x.id===b.dataset.uploadWeaponImage);if(!w)return;chooseStoredImage(url=>{const previous=w.imageUrl;w.imageUrl=url;if(!save()){w.imageUrl=previous;return}renderSheet();notify('Imagem da arma atualizada.')})});
    document.querySelectorAll('[data-clear-weapon-image]').forEach(b=>b.onclick=()=>{const w=state.weapons.find(x=>x.id===b.dataset.clearWeaponImage);if(!w)return;w.imageUrl='';save();renderSheet()});
    document.querySelectorAll('[data-weapon-res]').forEach(b=>b.onclick=()=>{const idx=b.dataset.weaponRes.lastIndexOf(':'),id=b.dataset.weaponRes.slice(0,idx),delta=Number(b.dataset.weaponRes.slice(idx+1)),w=state.weapons.find(x=>x.id===id);if(!w)return;const m=material(w.material);if(m.unbreakable)return;w.resistanceCurrent=clamp((Number(w.resistanceCurrent)||0)+delta,0,materialResistance(w));save();renderSheet()});
  }
  function bindSkillMatrix(){
    document.querySelectorAll('[data-skill-manual]').forEach(el=>el.onchange=()=>{const name=el.dataset.skillManual,m=skillMetaFor(name);m.proficient=el.checked;if(!m.proficient)m.expertise=false;save();renderSheet()});
    document.querySelectorAll('[data-skill-expertise]').forEach(el=>el.onchange=()=>{const name=el.dataset.skillExpertise,m=skillMetaFor(name);if(!skillIsProficient(name))return;m.expertise=el.checked;save();renderSheet()});
    document.querySelectorAll('[data-skill-source]').forEach(el=>el.onchange=()=>{const name=el.dataset.skillSource,m=skillMetaFor(name),src=el.value;if(src==='nivel-20'&&state.level<20){notify('A origem Nível 20 só pode ser usada a partir do nível 20.');renderSheet();return}if(src==='nivel-40'&&state.level<40){notify('A origem Nível 40 só pode ser usada a partir do nível 40.');renderSheet();return}if(src==='nivel-20'||src==='nivel-40'){for(const [otherName,other] of Object.entries(state.skillMeta||{})){if(otherName!==name&&other?.proficient&&other?.source===src){other.source='extras';notify(`A origem ${src==='nivel-20'?'Nível 20':'Nível 40'} foi movida para ${name}.`);}}}m.source=src;m.proficient=true;save();renderSheet()});
    document.querySelectorAll('[data-skill-detail]').forEach(el=>el.oninput=()=>{const m=skillMetaFor(el.dataset.skillDetail);m.detail=el.value;save()});
  }
  function bindSkillTraining(){
    const add=byId('addSkillTraining');if(add)add.onclick=()=>{const sel=byId('newTrainingSkill'),name=sel.value;if(!name||availableSkillTrainingSlots()<=0)return;state.skillTrainings.push({id:uid('skill'),name,stakes:0});save();renderSheet()};
    document.querySelectorAll('[data-skill-training]').forEach(el=>el.onchange=()=>{const t=state.skillTrainings.find(x=>x.id===el.dataset.skillTraining);if(!t)return;t.stakes=clamp(Number(el.value),0,30);save();renderSheet()});
    document.querySelectorAll('[data-remove-skill-training]').forEach(b=>b.onclick=()=>{state.skillTrainings=state.skillTrainings.filter(t=>t.id!==b.dataset.removeSkillTraining);save();renderSheet()});
  }
  function bindDeath(){
    const r=byId('rollDeath');if(r)r.onclick=rollDeathSave;
    const ds=byId('deathSuccessManual');if(ds)ds.onclick=()=>addDeathSuccesses(1);
    const df=byId('deathFailureManual');if(df)df.onclick=()=>addDeathFailures(1);
    const dd=byId('deathDamage');if(dd)dd.onclick=()=>addDeathFailures(1);
    const dc=byId('deathCrit');if(dc)dc.onclick=()=>addDeathFailures(2);
    const med=byId('medicineStabilize');if(med)med.onclick=()=>{state.death.stable=true;state.death.successes=3;save();renderSheet();notify('Estabilizado por Medicina DT 10.')};
    const sr=byId('stableRecover');if(sr)sr.onclick=()=>{setHp(1);save();renderSheet();notify('1 HP recuperado após estabilização.')};
    const nr=byId('narrativeRestore');if(nr)nr.onclick=()=>{state.death.dead=false;state.death.atZero=true;setHp(1);save();renderSheet();notify('Restaurado por intervenção narrativa.')};
  }


function useAbility(key,cost){
  const set=effectiveAbilitySet(),a=[...(set?.passives||[]),...(set?.actives||[])].find(x=>abilityKey(x)===key),rule=a?abilityUsageRule(a):null;
  if(rule&&abilityUses(a)>=rule.max){notify(`Limite de ${rule.max} uso(s) por ${rule.label} atingido.`);return}
  if(state.currentEnergy<cost){notify('Energia insuficiente.');return}
  setEnergy(state.currentEnergy-cost);if(rule)state.abilityUses[abilityUsageKey(a)]=abilityUses(a)+1;save();renderSheet();notify(`Habilidade usada: −${cost} EN${rule?` · ${abilityUses(a)}/${rule.max} uso(s)`:''}.`)
}
  function changeLevelAttr(k,d){if(d>0){if(remainingLevelPoints()<=0||ordinaryAttrRaw(k)>=CORE_ATTR_MAX)return;state.levelAttributes[k]++}else{if(state.levelAttributes[k]<=0)return;state.levelAttributes[k]--}syncCurrentCaps();save();renderSheet()}
  function compactDataImage(source,maxDimension=480,targetLength=150000){
    return new Promise(resolve=>{const src=String(source||'');if(!/^data:image\//i.test(src)){resolve(src);return}const img=new Image();img.onload=()=>{try{let width=img.naturalWidth||img.width||1,height=img.naturalHeight||img.height||1,scale=Math.min(1,maxDimension/Math.max(width,height));width=Math.max(1,Math.round(width*scale));height=Math.max(1,Math.round(height*scale));const encode=(w,h,q)=>{const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;const ctx=canvas.getContext('2d');if(!ctx)throw new Error('canvas');ctx.drawImage(img,0,0,w,h);return canvas.toDataURL('image/webp',q)};let quality=.78,result=encode(width,height,quality);while(result.length>targetLength&&quality>.46){quality-=.08;result=encode(width,height,quality)}if(result.length>targetLength){const shrink=Math.max(.45,Math.min(.92,Math.sqrt(targetLength/result.length)*.92));width=Math.max(1,Math.round(width*shrink));height=Math.max(1,Math.round(height*shrink));result=encode(width,height,.68)}resolve(result&&result!=='data:,'?result:src)}catch(err){console.warn('[Ficha] Não foi possível compactar a imagem.',err);resolve(src)}};img.onerror=()=>resolve(src);img.src=src})
  }
  function readImageToHistory(file,key){if(!file)return;const reader=new FileReader();reader.onload=async()=>{const src=String(reader.result||''),isPortrait=key==='portraitUrl',compact=await compactDataImage(src,isPortrait?900:1400,isPortrait?420000:900000),previous=state.history[key];state.history[key]=compact;if(!save()){state.history[key]=previous;return}renderSheet();notify(isPortrait?'Retrato atualizado.':'Banner atualizado.')};reader.readAsDataURL(file)}
  function chooseStoredImage(onReady,maxDimension=480,targetLength=150000){
    const input=document.createElement('input');input.type='file';input.accept='image/*';
    input.onchange=()=>{const file=input.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=async()=>{const src=String(reader.result||''),compact=await compactDataImage(src,maxDimension,targetLength);onReady(compact)};reader.onerror=()=>notify('Não foi possível ler essa imagem.');reader.readAsDataURL(file)};input.click();
  }
  async function compactStoredEquipmentImages(){
    const refs=[state.armor,state.shield,...(state.weapons||[]),...(state.inventory?.items||[])].filter(Boolean);let changed=false;
    for(const ref of refs){const src=String(ref.imageUrl||'');if(!/^data:image\//i.test(src)||src.length<=180000)continue;const compact=await compactDataImage(src,480,150000);if(compact&&compact.length<src.length){ref.imageUrl=compact;changed=true}}
    const portrait=String(state.history?.portraitUrl||'');if(/^data:image\//i.test(portrait)&&portrait.length>520000){const compact=await compactDataImage(portrait,900,420000);if(compact&&compact.length<portrait.length){state.history.portraitUrl=compact;changed=true}}
    if(changed){console.info('[Ficha] Imagens antigas compactadas para reduzir o uso de armazenamento local.');save()}
  }
  function toggleCondition(name,on){if(on&&!state.conditions.includes(name))state.conditions.push(name);if(!on)state.conditions=state.conditions.filter(x=>x!==name);save();renderSheet()}

function shortRest(){
  if(state.death.dead){notify('Personagem morto não pode descansar.');return}if(state.currentHp===0){notify('Em 0 HP, estabilize e recupere 1 HP antes de descansar.');return}
  const hp=Number(system.rests?.short?.hp??25),en=Number(system.rests?.short?.energy??150),hasEnergy=energyMax()>0;
  setHp(state.currentHp+hp);if(hasEnergy)setEnergy(state.currentEnergy+en);
  const set=effectiveAbilitySet();for(const a of [...(set?.passives||[]),...(set?.actives||[])]){const rule=abilityUsageRule(a);if(rule?.period==='descanso curto')state.abilityUses[abilityUsageKey(a)]=0}
  save();renderSheet();notify(hasEnergy?`Descanso curto: +${hp} HP e +${en} Energia.`:`Descanso curto: +${hp} HP.`)
}

function longRest(){
  if(state.death.dead){notify('Personagem morto não pode descansar.');return}if(state.currentHp===0){notify('Em 0 HP, estabilize e recupere 1 HP antes de descansar.');return}
  const hasEnergy=energyMax()>0;
  setHp(hpMax());if(hasEnergy)setEnergy(energyMax());if(state.magic?.enabled)state.magic.highCircleUsed={6:0,7:0,8:0,9:0};state.abilityUses={};save();renderSheet();notify(hasEnergy?'Descanso longo: HP e Energia completos; usos limitados restaurados.':'Descanso longo: HP completo; usos limitados restaurados.')
}
  function rollD20(label,modifier){const die=Math.floor(Math.random()*20)+1,total=die+modifier;state.lastRoll={label,die,modifier,total};save();renderSheet();notify(`${label}: ${total} (${die} no d20).`)}
  function rollDefense(){const f=fixedDefense();if(f!==null){state.lastRoll={label:'Defesa fixa',die:'—',modifier:0,total:f};save();renderSheet();notify(`Defesa fixa: ${f}.`);return}rollD20('Defesa',defenseBonus())}
  function rollInitiative(){rollD20('Iniciativa',initiativeBonus())}
  function rollDeathSave(){if(state.currentHp!==0||state.death.dead||state.death.stable)return;const d=Math.floor(Math.random()*20)+1;state.death.lastRoll=d;if(d===20){setHp(1);save();renderSheet();notify('20 natural: recupera 1 HP e pode agir.');return}if(d===1)state.death.failures+=2;else if(d>=10)state.death.successes+=1;else state.death.failures+=1;if(state.death.successes>=3){state.death.successes=3;state.death.stable=true}if(state.death.failures>=3){state.death.failures=3;state.death.dead=true}save();renderSheet()}
  function addDeathSuccesses(n){if(state.death.dead||state.death.stable||state.currentHp!==0)return;state.death.successes=clamp(state.death.successes+n,0,3);if(state.death.successes>=3){state.death.successes=3;state.death.stable=true}save();renderSheet()}
  function addDeathFailures(n){if(state.death.dead||state.currentHp!==0)return;state.death.failures=clamp(state.death.failures+n,0,3);if(state.death.failures>=3)state.death.dead=true;save();renderSheet()}
  function signed(n){const v=Number(n)||0;return v>=0?`+${v}`:`−${Math.abs(v)}`}

  let bannerDraft=null;
  function syncShellChrome(){
    const h=state.history||{},src=String(h.bannerSourceUrl||h.bannerUrl||''),x=clamp(Number(h.bannerPositionX)||50,0,100),y=clamp(Number(h.bannerPositionY)||50,0,100),zoom=clamp(Number(h.bannerScale)||100,100,220);
    const mode=state.appearance?.mode==='light'?'light':'dark',palette=THEME_PALETTES[state.appearance?.palette]?state.appearance.palette:'red',special=['fire','snow'].includes(state.appearance?.special)?state.appearance.special:'none',exclusiveId=normalizeExclusiveThemeId(state.appearance?.exclusiveThemeId||''),exclusiveTheme=exclusiveThemes.get(exclusiveId)||null,effectiveMode=exclusiveTheme?(exclusiveTheme.preferredMode||mode):(special==='fire'?'dark':special==='snow'?'light':mode);
    document.body.dataset.theme=effectiveMode==='light'?'light':'standard';document.body.dataset.mode=effectiveMode;document.body.dataset.palette=palette;document.body.dataset.special=exclusiveTheme?'none':special;document.documentElement.style.colorScheme=effectiveMode==='light'?'light':'dark';applyExclusiveThemeNow(exclusiveId);
    const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=effectiveMode==='light'?'#f4eee8':'#050505';
    const paletteLabel=byId('themePaletteLabel'),paletteSwatch=byId('themePaletteSwatch'),specialLabel=byId('themeSpecialLabel'),specialSwatch=byId('themeSpecialSwatch');
    if(paletteLabel)paletteLabel.textContent=`${THEME_PALETTES[palette].label} · ${effectiveMode==='light'?'Light':'Dark'}`;if(paletteSwatch){paletteSwatch.dataset.palette=palette;paletteSwatch.dataset.mode=effectiveMode}if(specialLabel)specialLabel.textContent=exclusiveTheme?exclusiveTheme.name:(exclusiveId?'Tema ausente':special==='fire'?'Fogo':special==='snow'?'Neve':'Nenhum');if(specialSwatch){specialSwatch.textContent=exclusiveTheme?(exclusiveTheme.icon||'✦'):(exclusiveId?'?':special==='fire'?'🔥':special==='snow'?'❄':'✦');specialSwatch.dataset.special=exclusiveTheme?'exclusive':special}
    document.querySelectorAll('[data-palette-choice]').forEach(btn=>{const selected=!exclusiveId&&special==='none'&&btn.dataset.paletteChoice===palette&&(btn.dataset.themeMode||'dark')===mode;btn.classList.toggle('active',selected);btn.setAttribute('aria-selected',selected?'true':'false')});
    document.querySelectorAll('.theme-preset-card').forEach(card=>{const selected=!exclusiveId&&special==='none'&&card.dataset.presetPalette===palette;card.classList.toggle('active',selected)});
    document.querySelectorAll('[data-special-choice]').forEach(btn=>{const selected=!exclusiveId&&btn.dataset.specialChoice===special;btn.classList.toggle('active',selected);btn.setAttribute('aria-selected',selected?'true':'false')});renderExclusiveThemeList();
    const img=byId('siteBannerImage'),empty=byId('siteBannerEmpty'),edit=byId('editBannerBtn'),clear=byId('clearBannerBtn'),bannerBtn=byId('bannerBtn'),banner=byId('siteBanner');
    if(img){if(src){img.src=src;img.classList.remove('hidden');img.style.objectPosition=`${x}% ${y}%`;img.style.transform=`scale(${zoom/100})`}else{img.removeAttribute('src');img.classList.add('hidden');img.style.transform='none'}}
    if(banner)banner.classList.toggle('is-empty',!src);if(empty)empty.classList.toggle('hidden',!!src);if(edit)edit.classList.toggle('hidden',!src);if(clear)clear.classList.toggle('hidden',!src);if(bannerBtn)bannerBtn.textContent=src?'Trocar imagem':'Adicionar banner';
  }
  function readBannerImage(file,onReady,onError){
    if(!file)return;
    if(!String(file.type||'').startsWith('image/')){onError?.('Selecione um arquivo de imagem válido.');return}
    const reader=new FileReader();
    reader.onerror=()=>onError?.('Não foi possível ler a imagem do banner.');
    reader.onload=()=>{
      const source=String(reader.result||''),img=new Image();
      img.onload=()=>{
        try{
          let width=img.naturalWidth||img.width||1,height=img.naturalHeight||img.height||1;
          const maxW=1800,maxH=900,scale=Math.min(1,maxW/width,maxH/height);
          width=Math.max(1,Math.round(width*scale));height=Math.max(1,Math.round(height*scale));
          const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
          const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw new Error('canvas');
          ctx.drawImage(img,0,0,width,height);
          let quality=.86,result=canvas.toDataURL('image/webp',quality);
          while(result.length>1800000&&quality>.58){quality-=.07;result=canvas.toDataURL('image/webp',quality)}
          if(result.length>2400000){
            const shrink=Math.sqrt(2100000/result.length),w=Math.max(1,Math.round(width*shrink)),h=Math.max(1,Math.round(height*shrink)),c2=document.createElement('canvas');c2.width=w;c2.height=h;c2.getContext('2d',{alpha:false}).drawImage(canvas,0,0,w,h);result=c2.toDataURL('image/webp',.72)
          }
          onReady(result);
        }catch(_){onReady(source)}
      };
      img.onerror=()=>onError?.('A imagem selecionada não pôde ser carregada.');
      img.src=source;
    };
    reader.readAsDataURL(file)
  }
  function openBannerCrop(source,x=50,y=50,scale=100){if(!source)return;bannerDraft={source,x:clamp(Number(x)||50,0,100),y:clamp(Number(y)||50,0,100),scale:clamp(Number(scale)||100,100,220)};const xi=byId('bannerCropX'),yi=byId('bannerCropY'),si=byId('bannerCropScale');if(xi)xi.value=String(bannerDraft.x);if(yi)yi.value=String(bannerDraft.y);if(si)si.value=String(bannerDraft.scale);const dialog=byId('bannerCropDialog');updateBannerCropPreview();if(dialog?.showModal)dialog.showModal()}
  function updateBannerCropPreview(){if(!bannerDraft)return;const img=byId('bannerCropPreview'),x=byId('bannerCropX'),y=byId('bannerCropY'),scale=byId('bannerCropScale');if(x)bannerDraft.x=clamp(Number(x.value)||bannerDraft.x,0,100);if(y)bannerDraft.y=clamp(Number(y.value)||bannerDraft.y,0,100);if(scale)bannerDraft.scale=clamp(Number(scale.value)||bannerDraft.scale,100,220);if(img){img.src=bannerDraft.source;img.style.objectPosition=`${bannerDraft.x}% ${bannerDraft.y}%`;img.style.transform=`scale(${bannerDraft.scale/100})`}if(x)x.value=bannerDraft.x;if(y)y.value=bannerDraft.y;if(scale)scale.value=bannerDraft.scale;const xv=byId('bannerCropXValue'),yv=byId('bannerCropYValue'),sv=byId('bannerCropScaleValue');if(xv)xv.textContent=`${bannerDraft.x}%`;if(yv)yv.textContent=`${bannerDraft.y}%`;if(sv)sv.textContent=`${bannerDraft.scale}%`}
  function bindShellChrome(){
    const themeDialog=byId('themeDialog'),helpDialog=byId('helpDialog'),paletteBtn=byId('themePaletteBtn'),specialBtn=byId('themeSpecialBtn'),upload=byId('bannerUploadInput'),exclusiveInput=byId('exclusiveThemeInput');
    if(byId('helpBtn'))byId('helpBtn').onclick=()=>helpDialog?.showModal?.();
    if(paletteBtn)paletteBtn.onclick=()=>{syncShellChrome();themeDialog?.showModal?.()};if(specialBtn)specialBtn.onclick=()=>{syncShellChrome();themeDialog?.showModal?.()};
    document.querySelectorAll('[data-palette-choice]').forEach(btn=>btn.onclick=()=>{const palette=btn.dataset.paletteChoice,mode=btn.dataset.themeMode==='light'?'light':'dark';if(!THEME_PALETTES[palette])return;state.appearance.mode=mode;state.appearance.palette=palette;state.appearance.special='none';state.appearance.exclusiveThemeId='';save();syncShellChrome();notify(`Tema ${THEME_PALETTES[palette].label} · ${mode==='light'?'Light':'Dark'} ativado.`)});
    document.querySelectorAll('[data-special-choice]').forEach(btn=>btn.onclick=()=>{const c=btn.dataset.specialChoice;state.appearance.special=c==='fire'?'fire':c==='snow'?'snow':'none';state.appearance.exclusiveThemeId='';save();syncShellChrome();notify(state.appearance.special==='fire'?'Tema Fogo ativado.':state.appearance.special==='snow'?'Tema Neve ativado.':'Tema especial desativado.')});
    if(exclusiveInput)exclusiveInput.onchange=async e=>{const file=e.target.files?.[0];e.target.value='';if(!file)return;try{const theme=await importExclusiveThemeFile(file);renderExclusiveThemeList();notify(`Tema exclusivo ${theme.name} instalado e ativado.`)}catch(err){console.warn(err);notify(err?.message||'Não foi possível instalar este tema exclusivo.')}};
    if(byId('exclusiveThemeDeactivate'))byId('exclusiveThemeDeactivate').onclick=()=>{state.appearance.exclusiveThemeId='';save();syncShellChrome();notify('Tema exclusivo desativado.')};
    const bannerControl=byId('bannerBtn');
    if(bannerControl){
      bannerControl.onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&upload){e.preventDefault();upload.value='';upload.click()}};
    }
    if(upload)upload.onchange=e=>{
      const file=e.target.files?.[0];
      e.target.value='';
      if(!file)return;
      notify('Preparando banner…');
      readBannerImage(file,src=>openBannerCrop(src,50,50,100),msg=>notify(msg||'Não foi possível abrir o banner.'))
    };
    if(byId('editBannerBtn'))byId('editBannerBtn').onclick=()=>{const h=state.history||{};openBannerCrop(h.bannerSourceUrl||h.bannerUrl,h.bannerPositionX,h.bannerPositionY,h.bannerScale)};
    if(byId('clearBannerBtn'))byId('clearBannerBtn').onclick=()=>{state.history.bannerUrl='';state.history.bannerSourceUrl='';state.history.bannerPositionX=50;state.history.bannerPositionY=50;state.history.bannerScale=100;save();syncShellChrome();notify('Banner removido.')};
    ['bannerCropX','bannerCropY','bannerCropScale'].forEach(id=>{const el=byId(id);if(el)el.oninput=updateBannerCropPreview});
    if(byId('bannerCropSave'))byId('bannerCropSave').onclick=()=>{if(!bannerDraft)return;state.history.bannerSourceUrl=bannerDraft.source;state.history.bannerUrl=bannerDraft.source;state.history.bannerPositionX=bannerDraft.x;state.history.bannerPositionY=bannerDraft.y;state.history.bannerScale=bannerDraft.scale;save();byId('bannerCropDialog')?.close();bannerDraft=null;syncShellChrome();notify('Recorte do banner salvo.')};
    if(byId('bannerCropCancel'))byId('bannerCropCancel').onclick=()=>{byId('bannerCropDialog')?.close();bannerDraft=null};
  }
  function render(){syncShellChrome();creationView.classList.toggle('hidden',state.isCreated);sheetView.classList.toggle('hidden',!state.isCreated);if(state.isCreated)renderSheet();else renderCreation()}
  function byId(id){return document.getElementById(id)}
  function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
  function initials(name=''){const parts=String(name||'').trim().split(/\s+/).filter(Boolean);if(!parts.length)return 'XII';return (parts[0][0]||'').concat(parts.length>1?(parts[parts.length-1][0]||''):'').toUpperCase()}

  byId('backupsBtn').onclick=async()=>{await renderBackupDialog();byId('backupDialog').showModal()};
  byId('backupNowBtn').onclick=async()=>{const ok=await storeSheetBackup(state,'Backup manual',true);await renderBackupDialog();await updateBackupButtonCount();notify(ok?'Backup criado.':'Não havia conteúdo para salvar em backup.')};
  byId('backupList').onclick=e=>{const button=e.target.closest?.('button');if(!button)return;if(button.dataset.protectBackup)setBackupProtected(button.dataset.protectBackup,button.getAttribute('aria-pressed')!=='true');else if(button.dataset.deleteBackup)deleteSheetBackup(button.dataset.deleteBackup);else if(button.dataset.restoreBackup)restoreSheetBackup(button.dataset.restoreBackup)};
  byId('exportBtn').onclick=()=>{save();const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`duodecima-${(state.name||'personagem').toLowerCase().replace(/[^a-z0-9]+/g,'-')}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
  // A importação é tratada pela janela segura de io-recovery-v51515.js.
  byId('importInput').onchange=()=>{if(!window.DUODECIMA_SAFE_IMPORT_READY)notify('Importação protegida indisponível. Recarregue a página antes de importar.');};
  byId('resetBtn').onclick=async()=>{if(!confirm('Criar uma ficha nova? A ficha atual será salva automaticamente em Backups antes de ser limpa.'))return;const backed=hasMeaningfulSheetData(state)?await storeSheetBackup(state,'Antes de resetar / criar outra ficha',true):true;if(!backed){notify('Reset cancelado: não foi possível criar backup. Exporte o JSON antes de continuar.');return}state=defaultState();save();render();await updateBackupButtonCount();notify(backed?'Ficha anterior salva em Backups.':'Ficha resetada.')};

  await load();
  window.DUODECIMA_BACKUP_API={
    activeStorageKey:STORAGE_KEY,
    hasMeaningful:()=>hasMeaningfulSheetData(state),
    create:reason=>hasMeaningfulSheetData(state)?storeSheetBackup(state,String(reason||'Backup manual'),true):Promise.resolve(true),
    stats:backupStats
  };
  await storeSheetBackup(state,'Backup de segurança ao abrir');
  await updateBackupButtonCount();
  setInterval(()=>{storeSheetBackup(state,'Backup automático').then(updateBackupButtonCount)},5*60*1000);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')storeSheetBackup(state,'Backup automático').then(updateBackupButtonCount)});
  await compactStoredEquipmentImages();
  await initExclusiveThemes();
  bindShellChrome();
  render();
})();
