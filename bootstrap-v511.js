(async () => {
  'use strict';

  // O importador é carregado diretamente pelo index.html, depois do seletor
  // de personagens. Não depender de injeção dinâmica para abrir arquivos JSON.

  try { await window.DUODECIMA_CORE_READY; } catch (_) {}

  if(!document.querySelector('link[data-duodecima-polish="5.15.2"]')){
    const polish=document.createElement('link');
    polish.rel='stylesheet';
    polish.href='polish-v5152.css?v=5.16.3';
    polish.dataset.duodecimaPolish='5.15.2';
    document.head.appendChild(polish);
  }

  if(!document.querySelector('link[data-duodecima-rebento="5.16.0"]')){
    const rebentoCss=document.createElement('link');
    rebentoCss.rel='stylesheet';
    rebentoCss.href='rebento-mechanics-v516.css?v=5.16.3';
    rebentoCss.dataset.duodecimaRebento='5.16.0';
    document.head.appendChild(rebentoCss);
  }
  if(!document.querySelector('link[data-duodecima-rebento-visual="5.16.3"]')){
    const rebentoVisual=document.createElement('link');
    rebentoVisual.rel='stylesheet';
    rebentoVisual.href='rebento-visual-v5163.css?v=5.16.3';
    rebentoVisual.dataset.duodecimaRebentoVisual='5.16.3';
    document.head.appendChild(rebentoVisual);
  }
  if(!document.querySelector('link[data-duodecima-rules="5.16.0"]')){
    const rulesCss=document.createElement('link');
    rulesCss.rel='stylesheet';
    rulesCss.href='rules-sync-v516.css?v=5.16.3';
    rulesCss.dataset.duodecimaRules='5.16.0';
    document.head.appendChild(rulesCss);
  }

  // v5.18.1 · a consistência de paleta vence os CSS legados.
  const paletteConsistency=document.querySelector('link[href*="theme-consistency-v518.css"]');
  if(paletteConsistency)document.head.appendChild(paletteConsistency);

  // v5.19.0 · a camada crítica de usabilidade vem depois do legado.
  const criticalUsability=document.querySelector('link[href*="critical-usability-v519.css"]');
  if(criticalUsability)document.head.appendChild(criticalUsability);

  // v5.21.1 · polimento do baralho e dos banners de habilidades vence as camadas anteriores.
  const visualPolish=document.querySelector('link[href*="visual-polish-v5191.css"]');
  if(visualPolish)document.head.appendChild(visualPolish);

  async function syncMagicRules(){
    const fallback=window.DUODECIMA_MAGIC||{};
    const state=window.DUODECIMA_CORE_STATE||{};
    const base=String(state.base||'https://stsedd.github.io/duodecima-core/').replace(/\/+$/,'')+'/';
    const version=encodeURIComponent(state.version||'current');
    try{
      const response=await fetch(`${base}data/magia.json?v=${version}`,{cache:'default'});
      if(!response.ok)throw new Error(`${response.status} ${response.statusText}`);
      const magic=await response.json();
      const awakening=magic.awakening||{};
      window.DUODECIMA_MAGIC={
        ...fallback,...magic,
        sacrificeEnergyEach:Number(awakening.sacrificeEnergyEach??fallback.sacrificeEnergyEach??25),
        maxSacrifices:Number(awakening.maxSacrifices??fallback.maxSacrifices??3),
        sacrificialAttributes:[...(awakening.sacrificialAttributes||fallback.sacrificialAttributes||['for','des','con'])],
        sacrificeCanGoBelowZero:awakening.canReduceBelowZero!==false,
        divineBonusesSacrificable:awakening.divineBonusesSacrificable===true,
        rebentoBonusesSacrificable:awakening.rebentoBonusesSacrificable===true,
        protectedBonusSources:[...(awakening.protectedBonusSources||fallback.protectedBonusSources||['divine','rebento'])],
        hpProgressionPenalty:Number(awakening.hpProgressionPenalty??fallback.hpProgressionPenalty??2),
        highCircleUses:{...(fallback.highCircleUses||{}),...(magic.highCircleUses||{})}
      };
    }catch(err){console.warn('[Ficha] Regras estruturadas de Magia indisponíveis; mantendo cópia local sincronizada.',err)}
  }
  await syncMagicRules();

  try{
    await new Promise((resolve,reject)=>{
      const guard=document.createElement('script');
      guard.src=`contract-guard-v516.js?v=5.16.3-${encodeURIComponent(window.DUODECIMA_CORE_STATE?.version || 'fallback')}`;
      guard.onload=resolve;guard.onerror=()=>reject(new Error('Falha ao carregar guarda de contrato do Core'));
      document.body.appendChild(guard);
    });
    try{await window.DUODECIMA_CONTRACT_GUARD_READY}catch(_){}
  }catch(err){console.warn('[Ficha] Guarda de contrato do Core indisponível; seguindo com as regras empacotadas.',err)}

  try {
    await new Promise((resolve,reject)=>{
      const patch=document.createElement('script');
      patch.src=`lineage-creation-v515.js?v=5.40.2-${encodeURIComponent(window.DUODECIMA_CORE_STATE?.version || 'fallback')}`;
      patch.onload=resolve;patch.onerror=()=>reject(new Error('Falha ao carregar automação de Legados'));
      document.body.appendChild(patch);
    });
    try { await window.DUODECIMA_LINEAGE_CREATION_READY; } catch (_) {}
  } catch (err) {console.warn('[Ficha] Automação de Legados indisponível; carregando ficha base.',err)}

  // Sucessor implementado no app principal; a camada de criacao antiga foi desativada.

  try{
    await new Promise((resolve,reject)=>{
      const patch=document.createElement('script');
      patch.src=`rebento-mechanics-v516.js?v=5.40.2-${encodeURIComponent(window.DUODECIMA_CORE_STATE?.version || 'fallback')}`;
      patch.onload=resolve;patch.onerror=()=>reject(new Error('Falha ao carregar mecânicas de Rebento'));
      document.body.appendChild(patch);
    });
  }catch(err){console.warn('[Ficha] Mecânicas de Rebento indisponíveis; carregando ficha base.',err)}

  try{
    await new Promise((resolve,reject)=>{
      const visual=document.createElement('script');
      visual.src='rebento-visual-v5163.js?v=5.26.0';
      visual.onload=resolve;visual.onerror=()=>reject(new Error('Falha ao carregar visual de Rebento'));
      document.body.appendChild(visual);
    });
  }catch(err){console.warn('[Ficha] Camada visual de Rebento indisponível.',err)}

  // v6.0 · Árvore de Habilidades (kits novos do Core): troca o kit do personagem pela árvore dele antes do app.
  try{
    await new Promise((resolve,reject)=>{
      const patch=document.createElement('script');
      patch.src=`kits-arvore-v600.js?v=6.0.1-${encodeURIComponent(window.DUODECIMA_CORE_STATE?.version || 'fallback')}`;
      patch.onload=resolve;patch.onerror=()=>reject(new Error('Falha ao carregar a Árvore de Habilidades'));
      document.body.appendChild(patch);
    });
    try{await window.DUODECIMA_KITS_ARVORE_READY}catch(_){}
  }catch(err){console.warn('[Ficha] Árvore de Habilidades indisponível; seguindo com os kits do Core.',err)}

  const script=document.createElement('script');
  script.src=`app-v511.js?v=5.40.1-${encodeURIComponent(window.DUODECIMA_CORE_STATE?.version || 'fallback')}`;
  script.defer=false;
  script.onload=async()=>{
    try{
      await new Promise((resolve,reject)=>{
        const patch=document.createElement('script');
        patch.src=`rules-sync-v516.js?v=5.33.0-${encodeURIComponent(window.DUODECIMA_CORE_STATE?.version || 'fallback')}`;
        patch.onload=resolve;patch.onerror=()=>reject(new Error('Falha ao carregar sincronização das regras de combate'));
        document.body.appendChild(patch);
      });
    }catch(err){console.warn('[Ficha] Sincronização das regras de combate indisponível.',err)}
    try{
      await new Promise((resolve,reject)=>{
        const patch=document.createElement('script');
        patch.src=`stabilization-v516.js?v=5.33.0-${encodeURIComponent(window.DUODECIMA_CORE_STATE?.version || 'fallback')}`;
        patch.onload=resolve;patch.onerror=()=>reject(new Error('Falha ao carregar camada de estabilização'));
        document.body.appendChild(patch);
      });
      try{await window.DUODECIMA_STABILIZATION_READY}catch(_){}
    }catch(err){console.warn('[Ficha] Camada de estabilização indisponível.',err)}
    try{
      await new Promise((resolve,reject)=>{
        const patch=document.createElement('script');
        patch.src='qol-v5171.js?v=5.33.0-stable';
        patch.onload=resolve;patch.onerror=()=>reject(new Error('Falha ao carregar ajustes de reset, descansos e Sanidade'));
        document.body.appendChild(patch);
      });
    }catch(err){console.warn('[Ficha] Ajustes de qualidade de vida indisponíveis.',err)}
  };
  document.body.appendChild(script);
})();