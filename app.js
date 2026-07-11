// ── CONSTANTES DE NEGÓCIO ──
// Não são preenchidas pelo usuário — ficam como configuração nomeada no código,
// ajustável sem quebrar o contrato de entrada.
const CONST = {
  METROS_POR_CAIXA_CABO: 305,
  MARGEM_LANCE_BACKBONE: 1.20,
  MARGEM_RACK: 1.5,
  PORTAS_PATCH_PANEL: 24,
  PORTAS_DIO_CHASSI: 24,
  PORTAS_POR_SWITCH: 24,
  PORTAS_POR_SWITCH_CORE: 24,
  EMENDAS_POR_CAIXA: 12,
  CAPACIDADE_TO: 4,
  TOMADAS_POR_ESPELHO: 2,
  FUSOES_POR_FIBRA_ATIVA: 2,
  RACKS_COMERCIAIS_U: [12, 24, 36, 44]
};

// ── DOM REFERENCES ──
const form = document.getElementById('calc-form');
const btnExport = document.getElementById('btn-export');
const btnClear = document.getElementById('btn-clear');
const btnPrint = document.getElementById('btn-print');
const resultPanel = document.getElementById('result-panel');
const resultContent = document.getElementById('result-content');
const appContent = document.getElementById('app-content');

const pavimentosInput = document.getElementById('mh-pavimentos');
const pavimentosContainer = document.getElementById('pavimentos-container');

const bbPrimario = document.getElementById('bb-primario');
const bbSecundario = document.getElementById('bb-secundario');
const bbFieldsWrapper = document.getElementById('bb-fields');

// ── INIT E EVENTOS ──
function init() {
  setupEventListeners();
  syncBackboneState();
  checkFormValidity();
}

function setupEventListeners() {
  form.addEventListener('input', checkFormValidity);
  form.addEventListener('change', checkFormValidity);
  pavimentosInput.addEventListener('input', generatePavimentos);
  bbPrimario.addEventListener('change', syncBackboneState);
  bbSecundario.addEventListener('change', syncBackboneState);

  btnExport.addEventListener('click', executarCalculoEExportar);

  btnClear.addEventListener('click', () => {
    form.reset();
    pavimentosContainer.innerHTML = '<p class="hint">↑ Preencha o número de pavimentos acima para configurar os pontos de rede.</p>';
    resultPanel.style.display = 'none';
    appContent.classList.remove('has-results');
    syncBackboneState();
    checkFormValidity();
  });

  btnPrint.addEventListener('click', () => window.print());

  pavimentosContainer.addEventListener('click', (e) => {
    const target = e.target;
    if (target.classList.contains('btn-add-servico') || target.closest('.btn-add-servico')) {
      const card = target.closest('.pavimento-card');
      const list = card.querySelector('.servicos-list');
      addServicoRow(list, '');
      checkFormValidity();
    } else if (target.classList.contains('btn-remove-servico') || target.closest('.btn-remove-servico')) {
      target.closest('.servico-item').remove();
      checkFormValidity();
    }
  });
}

function syncBackboneState() {
  const isActive = bbPrimario.checked || bbSecundario.checked;
  const inputs = bbFieldsWrapper.querySelectorAll('input, select');
  if (isActive) {
    bbFieldsWrapper.classList.remove('disabled-state');
    bbFieldsWrapper.classList.add('enabled-state');
    inputs.forEach(el => el.disabled = false);
  } else {
    bbFieldsWrapper.classList.add('disabled-state');
    bbFieldsWrapper.classList.remove('enabled-state');
    inputs.forEach(el => el.disabled = true);
  }
  checkFormValidity();
}

function generatePavimentos() {
  const num = Math.max(0, Math.min(50, parseInt(pavimentosInput.value) || 0));
  const existingCards = pavimentosContainer.querySelectorAll('.pavimento-card');
  const currentCount = existingCards.length;
  const hint = pavimentosContainer.querySelector('.hint');
  if (hint && num > 0) hint.remove();

  if (num > currentCount) {
    for (let i = currentCount + 1; i <= num; i++) {
      pavimentosContainer.appendChild(createPavimentoCard(i));
    }
  } else if (num < currentCount) {
    for (let i = currentCount; i > num; i--) {
      existingCards[i - 1].remove();
    }
  }

  if (num === 0 && !pavimentosContainer.querySelector('.hint')) {
    pavimentosContainer.innerHTML = '<p class="hint">↑ Preencha o número de pavimentos acima para configurar os pontos de rede.</p>';
  }
}

function createPavimentoCard(index) {
  const card = document.createElement('div');
  card.className = 'pavimento-card';
  card.dataset.index = index;
  card.innerHTML = `
    <div class="pavimento-header">
      <input type="text" class="pav-nome" value="Pavimento ${index}" placeholder="Nome do pavimento">
      <select class="pav-blindagem" style="margin-left:10px;">
        <option value="UTP">UTP</option>
        <option value="STP">STP (Blindado)</option>
      </select>
      <button type="button" class="btn-icon btn-add-servico" title="Adicionar serviço">+</button>
    </div>
    <div class="servico-label">Serviços / Pontos de Rede</div>
    <div class="servicos-list"></div>
  `;
  addServicoRow(card.querySelector('.servicos-list'), 'Dados');
  return card;
}

function addServicoRow(container, nome) {
  const row = document.createElement('div');
  row.className = 'servico-item';
  const selDados = nome === 'Dados' ? 'selected' : '';
  const selVOIP = nome === 'VOIP' ? 'selected' : '';
  const selCFTV = nome === 'CFTV' ? 'selected' : '';
  row.innerHTML = `
    <select class="srv-nome">
      <option value="Dados" ${selDados}>Dados</option>
      <option value="VOIP" ${selVOIP}>VOIP</option>
      <option value="CFTV" ${selCFTV}>CFTV</option>
    </select>
    <input type="number" class="srv-qtd" min="0" placeholder="Qtd pontos">
    <button type="button" class="btn-icon btn-remove-servico" title="Remover serviço">×</button>
  `;
  container.appendChild(row);
}

function checkFormValidity() {
  let isValid = true;
  const numPav = parseInt(pavimentosInput.value);
  if (!numPav || numPav < 1) isValid = false;

  const medida = parseFloat(document.getElementById('mh-medida').value);
  if (!medida || medida <= 0) isValid = false;

  const qtds = Array.from(pavimentosContainer.querySelectorAll('.srv-qtd'));
  if (qtds.length === 0 || !qtds.some(q => parseInt(q.value) > 0)) {
    isValid = false;
  }

  if (bbPrimario.checked || bbSecundario.checked) {
    const pares = parseInt(document.getElementById('bb-pares').value);
    const lanceMedida = parseFloat(document.getElementById('bb-medida').value);
    const bbQtd = parseInt(document.getElementById('bb-qtd').value);
    if (!pares || pares < 1) isValid = false;
    if (!lanceMedida || lanceMedida <= 0) isValid = false;
    if (!bbQtd || bbQtd < 1) isValid = false;
  }
  btnExport.disabled = !isValid;
}

function coletarDados() {
  const pavimentosNodes = pavimentosContainer.querySelectorAll('.pavimento-card');
  const pavimentos = Array.from(pavimentosNodes).map(card => {
    const nome = card.querySelector('.pav-nome').value || 'Pavimento';
    const blindagem = card.querySelector('.pav-blindagem').value;
    const srvNodes = card.querySelectorAll('.servico-item');
    const pontos = Array.from(srvNodes).map(srv => ({
      servico: srv.querySelector('.srv-nome').value || 'Ponto',
      quantidade: parseInt(srv.querySelector('.srv-qtd').value) || 0
    })).filter(p => p.quantidade > 0);
    return { nome, blindagem, pontos };
  });

  return {
    mhInput: {
      numeroPavimentos: parseInt(pavimentosInput.value),
      medidaBasicaDistancia: parseFloat(document.getElementById('mh-medida').value),
      categoriaCabo: document.getElementById('mh-categoria').value,
      pavimentos
    },
    backboneInput: {
      existeBackbonePrimario: bbPrimario.checked,
      existeBackboneSecundario: bbSecundario.checked,
      numeroPavimentos: parseInt(pavimentosInput.value),
      paresDeFibraDisponiveis: parseInt(document.getElementById('bb-pares').value) || 0,
      medidaBasicaLance: parseFloat(document.getElementById('bb-medida').value) || 0,
      qtdBackbonesPorAndar: parseInt(document.getElementById('bb-qtd').value) || 0,
      especificacaoFibra: document.getElementById('bb-spec').value,
      caracteristicaFibra: document.getElementById('bb-caract').value || '',
      velocidade: parseInt(document.getElementById('bb-velocidade').value) || 1
    }
  };
}

// ── LÓGICA DE NORMAS ÓPTICAS (IEEE 802.3) ──
function classificarFibra(tipo, caracteristica, velocidadeGbps, distancia) {
  let classe = '';
  let modulo = '';
  let erro = null;

  if (tipo === 'SM') {
    classe = 'OS2';
    if (velocidadeGbps === 1) modulo = 'Transceiver SFP 1000BASE-LX (1310nm)';
    if (velocidadeGbps === 10) modulo = 'Transceiver SFP+ 10GBASE-LR (1310nm)';
    
    if (distancia > 10000) erro = `O lance de ${distancia.toFixed(1)}m excede o limite comum de 10km para transceivers LR padrão.`;
  } else {
    // MM
    if (velocidadeGbps === 1) {
      modulo = 'Transceiver SFP 1000BASE-SX (850nm)';
      if (caracteristica.includes('62.5')) {
        classe = 'OM1';
        if (distancia > 275) erro = `Fibras OM1 (62.5/125) a 1 Gbps suportam no máximo 275m. Lance calculado: ${distancia.toFixed(1)}m.`;
      } else {
        if (distancia <= 550) classe = 'OM2';
        else if (distancia <= 860) classe = 'OM3';
        else erro = `Distância de ${distancia.toFixed(1)}m não suportada por 1000BASE-SX em MM (limite 860m). Considere usar Monomodo (SM).`;
      }
    } else if (velocidadeGbps === 10) {
      modulo = 'Transceiver SFP+ 10GBASE-SR (850nm)';
      if (caracteristica.includes('62.5')) {
        classe = 'OM1';
        if (distancia > 33) erro = `Fibras OM1 (62.5/125) a 10 Gbps suportam no máximo 33m. Lance calculado: ${distancia.toFixed(1)}m.`;
      } else {
        if (distancia <= 82) classe = 'OM2';
        else if (distancia <= 300) classe = 'OM3';
        else if (distancia <= 400) classe = 'OM4';
        else erro = `Distância de ${distancia.toFixed(1)}m não suportada por 10GBASE-SR em MM (limite 400m em OM4). Considere usar Monomodo (SM).`;
      }
    }
  }
  
  // Fallback caso a característica não seja reconhecida, assume classe base sem falhar, 
  // mas o erro terá prioridade se a distância for inválida para as regras estabelecidas.
  if (!classe) classe = tipo === 'MM' ? 'OM' : 'OS';

  return { classe, modulo, erro };
}

// ── MOTOR DE CÁLCULO (MONOLITO) ──
function obterRack(uFinal) {
  for (let u of CONST.RACKS_COMERCIAIS_U) {
    if (u >= uFinal) return u;
  }
  return null; // nenhum rack comercial da lista comporta
}

function calcularPlanilha({ mhInput, backboneInput }) {
  // 1. Cálculos de Malha Horizontal
  let totalPontosGeral = 0;
  let patchPanelsTotal = 0;
  let espelhosTotal = 0;
  
  let metrosTotaisUTP = 0;
  let metrosTotaisSTP = 0;
  
  let qtdDadosUTP = 0;
  let qtdVOIPUTP = 0;
  let qtdCFTVUTP = 0;
  let qtdDadosSTP = 0;
  let qtdVOIPSTP = 0;
  let qtdCFTVSTP = 0;
  
  const pavimentosCalc = mhInput.pavimentos.map(p => {
    let ptsDadosAndar = 0;
    let ptsVOIPAndar = 0;
    let ptsCFTVAndar = 0;

    p.pontos.forEach(srv => {
      if (srv.servico === 'Dados') ptsDadosAndar += srv.quantidade;
      if (srv.servico === 'VOIP') ptsVOIPAndar += srv.quantidade;
      if (srv.servico === 'CFTV') ptsCFTVAndar += srv.quantidade;
    });

    const pts = ptsDadosAndar + ptsVOIPAndar + ptsCFTVAndar;
    const isSTP = p.blindagem === 'STP';
    
    if (isSTP) {
      qtdDadosSTP += ptsDadosAndar;
      qtdVOIPSTP += ptsVOIPAndar;
      qtdCFTVSTP += ptsCFTVAndar;
      metrosTotaisSTP += (pts * mhInput.medidaBasicaDistancia);
    } else {
      qtdDadosUTP += ptsDadosAndar;
      qtdVOIPUTP += ptsVOIPAndar;
      qtdCFTVUTP += ptsCFTVAndar;
      metrosTotaisUTP += (pts * mhInput.medidaBasicaDistancia);
    }

    totalPontosGeral += pts;
    
    const patchPanels = Math.ceil(pts / CONST.PORTAS_PATCH_PANEL);
    patchPanelsTotal += patchPanels;
    
    // Espelhos por pavimento: ceil(pontos_deste_andar / TOMADAS_POR_ESPELHO)
    // Não pode agrupar tomadas de andares diferentes num espelho físico
    const espelhosPav = Math.ceil(pts / CONST.TOMADAS_POR_ESPELHO);
    espelhosTotal += espelhosPav;
    
    return { 
      nome: p.nome, 
      blindagem: p.blindagem,
      pontos: pts, 
      patchPanels,
      espelhos: espelhosPav,
      ptsDados: ptsDadosAndar,
      ptsVOIP: ptsVOIPAndar,
      ptsCFTV: ptsCFTVAndar
    };
  });

  const caixasCaboUTP = Math.ceil(metrosTotaisUTP / CONST.METROS_POR_CAIXA_CABO);
  const caixasCaboSTP = Math.ceil(metrosTotaisSTP / CONST.METROS_POR_CAIXA_CABO);
  const tomadasUTP = qtdDadosUTP + qtdVOIPUTP + qtdCFTVUTP;
  const tomadasSTP = qtdDadosSTP + qtdVOIPSTP + qtdCFTVSTP;
  const espelhos = espelhosTotal;

  // 2. Cálculos de Backbone
  let fibrasAtivasTotais = 0;
  let nDIOchassis = 0;
  let numFusoesNecessarias = 0;
  let qtdCabosPrimario = 0;
  let qtdCabosSecundario = 0;
  let lancePavimento = 0;
  let totalBackbones = 0;
  
  let classeOptica = '';
  let moduloTransceiver = '';
  let erroOtico = null;
  
  const temBB = backboneInput.existeBackbonePrimario || backboneInput.existeBackboneSecundario;
  
  if (temBB) {
    lancePavimento = backboneInput.medidaBasicaLance * CONST.MARGEM_LANCE_BACKBONE;
    
    const validacaoOptica = classificarFibra(
      backboneInput.especificacaoFibra, 
      backboneInput.caracteristicaFibra, 
      backboneInput.velocidade, 
      lancePavimento
    );
    
    classeOptica = validacaoOptica.classe;
    moduloTransceiver = validacaoOptica.modulo;
    erroOtico = validacaoOptica.erro;

    const fibrasAtivasPorBackbone = backboneInput.paresDeFibraDisponiveis * 2;
    
    if (backboneInput.existeBackboneSecundario) {
      qtdCabosSecundario = backboneInput.numeroPavimentos * backboneInput.qtdBackbonesPorAndar;
    }
    if (backboneInput.existeBackbonePrimario) {
      qtdCabosPrimario = backboneInput.numeroPavimentos * backboneInput.qtdBackbonesPorAndar;
    }
    
    totalBackbones = qtdCabosPrimario + qtdCabosSecundario;
    fibrasAtivasTotais = fibrasAtivasPorBackbone * totalBackbones;
    
    nDIOchassis = Math.ceil(fibrasAtivasTotais / CONST.PORTAS_DIO_CHASSI);
    numFusoesNecessarias = fibrasAtivasTotais * CONST.FUSOES_POR_FIBRA_ATIVA; // 2 fusões por fibra ativa (SEQ e SET)
  }

  // 3. Montagem do Material SEQ / SET
  const seqMaterial = [];
  const setsMaterial = [];
  const alertasRack = [];
  
  let reguasTotais = 0;
  let porcasTotais = 0;

  // 3a. O SEQ (Central)
  const U_DIO = nDIOchassis * 1;
  const U_switchCore = Math.ceil(mhInput.numeroPavimentos / CONST.PORTAS_POR_SWITCH_CORE);
  const U_BANDEJA = 1;
  const U_NOBREAK = 2;
  const U_REGUA = 1;
  const U_subtotalSEQ = U_DIO + U_switchCore + U_BANDEJA + U_NOBREAK + U_REGUA;
  const U_finalSEQ = Math.ceil(U_subtotalSEQ * CONST.MARGEM_RACK);
  const rackSEQ = obterRack(U_finalSEQ);

  if (rackSEQ === null) {
    alertasRack.push(`SEQ (Central) necessita ${U_finalSEQ}U, que excede o maior rack comercial disponível (${CONST.RACKS_COMERCIAIS_U[CONST.RACKS_COMERCIAIS_U.length - 1]}U). Considere dividir em múltiplos racks.`);
  }

  const rackSEQLabel = rackSEQ || U_finalSEQ;

  seqMaterial.push(
    { item: `Switch Core (Acesso) ${CONST.PORTAS_POR_SWITCH_CORE} portas`, unid: 'pç', qtde: U_switchCore },
    { item: `Bandeja de Fixação Universal 19" (1U)`, unid: 'pç', qtde: 1 },
    { item: `No-break Senoidal Padrão Rack (2U)`, unid: 'pç', qtde: 1 },
    { item: `Rack Fechado de Piso ${rackSEQLabel}U x 19" (Central)`, unid: 'pç', qtde: 1 }
  );

  if (temBB) {
    // Fibras ativas apenas por BB (para dimensionar componentes individuais por cabo)
    const fibrasPorCabo = backboneInput.paresDeFibraDisponiveis * 2;
    const paresPorCabo = backboneInput.paresDeFibraDisponiveis;

    if (backboneInput.existeBackboneSecundario) {
      seqMaterial.unshift({ 
        item: `Cabo Óptico Secundário Backbone ${backboneInput.especificacaoFibra} ${backboneInput.caracteristicaFibra} ${classeOptica} — Lance: ${lancePavimento.toFixed(1)}m — com ${fibrasPorCabo} fibras`, 
        unid: 'm', qtde: lancePavimento * qtdCabosSecundario 
      });
    }
    if (backboneInput.existeBackbonePrimario) {
      seqMaterial.unshift({ 
        item: `Cabo Óptico Primário Backbone ${backboneInput.especificacaoFibra} ${backboneInput.caracteristicaFibra} ${classeOptica} — Lance: ${lancePavimento.toFixed(1)}m — com ${fibrasPorCabo} fibras`, 
        unid: 'm', qtde: lancePavimento * qtdCabosPrimario 
      });
    }
    
    const caixasEmenda = Math.ceil(numFusoesNecessarias / CONST.EMENDAS_POR_CAIXA);
    const acopladores = fibrasAtivasTotais;
    const pigtailsSimples = fibrasAtivasTotais; // Ponta do DIO
    const cordoesOpticos = fibrasAtivasTotais;

    seqMaterial.push(
      { item: `DIO (Distribuidor Interno Óptico) ${CONST.PORTAS_DIO_CHASSI} portas`, unid: 'pç', qtde: nDIOchassis },
      { item: `Organizador de Fibra Óptica / Bandeja`, unid: 'pç', qtde: nDIOchassis },
      { item: `Caixa de Emenda Óptica`, unid: 'pç', qtde: caixasEmenda },
      { item: `Acoplador Óptico ${backboneInput.especificacaoFibra} ${classeOptica}`, unid: 'pç', qtde: acopladores },
      { item: `Pigtail Simples ${backboneInput.especificacaoFibra} ${backboneInput.caracteristicaFibra} ${classeOptica}`, unid: 'pç', qtde: pigtailsSimples },
      { item: `Cordão Óptico Duplex ${backboneInput.especificacaoFibra} ${backboneInput.caracteristicaFibra} ${classeOptica}`, unid: 'pç', qtde: cordoesOpticos }
    );

    // Módulos Transceivers no SEQ (1 por par de fibra para cada backbone)
    const totalPares = totalBackbones * paresPorCabo;
    if (totalPares > 0) {
      seqMaterial.push({ item: moduloTransceiver, unid: 'pç', qtde: totalPares });
    }
  }

  reguasTotais += Math.max(0, (rackSEQ || U_subtotalSEQ) - U_subtotalSEQ);
  porcasTotais += Math.ceil(((rackSEQ || U_subtotalSEQ) * 4) / 10);

  // 3b. Os SETs (Locais) - um por pavimento
  let toUnidadesTotal = 0;
  let pigtailsDuploTotal = 0;

  pavimentosCalc.forEach(p => {
    const U_patchPanel = p.patchPanels * 1;
    const U_organizadores = p.patchPanels * 2;
    const U_switchLocal = Math.ceil(p.pontos / CONST.PORTAS_POR_SWITCH);
    
    const U_subtotalSET = U_patchPanel + U_organizadores + U_switchLocal + U_BANDEJA + U_NOBREAK + U_REGUA;
    const U_finalSET = Math.ceil(U_subtotalSET * CONST.MARGEM_RACK);
    const rackSET = obterRack(U_finalSET);

    if (rackSET === null) {
      alertasRack.push(`SET "${p.nome}" necessita ${U_finalSET}U, que excede o maior rack comercial disponível (${CONST.RACKS_COMERCIAIS_U[CONST.RACKS_COMERCIAIS_U.length - 1]}U). Considere dividir em múltiplos racks.`);
    }

    const rackSETLabel = rackSET || U_finalSET;

    const descBlindagem = p.blindagem === 'STP' ? 'Blindado (STP)' : '(UTP)';
    const tagBlindagem = p.blindagem === 'STP' ? 'STP' : 'UTP';

    const setObj = {
      nome: p.nome,
      itens: [
        { item: `Patch Panel ${mhInput.categoriaCabo} ${descBlindagem}, ${CONST.PORTAS_PATCH_PANEL} portas (PPMH - Patch de malha Horizontal)`, unid: 'unid', qtde: p.patchPanels },
        { item: `Organizador de cabo frontal - 1U`, unid: 'unid', qtde: U_organizadores },
        { item: `Switch Local (Acesso) ${CONST.PORTAS_POR_SWITCH} portas`, unid: 'unid', qtde: U_switchLocal },
        { item: `Bandeja de Fixação Universal 19" (1U)`, unid: 'unid', qtde: 1 },
        { item: `No-break Senoidal Padrão Rack (2U)`, unid: 'unid', qtde: 1 },
        { item: `Rack fechado, largura de 19" e tamanho de ${rackSETLabel}U`, unid: 'unid', qtde: 1 }
      ]
    };

    // Patch cables do andar (separados por cor e blindagem)
    if (p.ptsDados > 0) setObj.itens.push({ item: `Patch Cable ${mhInput.categoriaCabo} ${tagBlindagem}, azul - 2,5m`, unid: 'unid', qtde: p.ptsDados });
    if (p.ptsVOIP > 0) setObj.itens.push({ item: `Patch Cable ${mhInput.categoriaCabo} ${tagBlindagem}, amarelo - 2,5m`, unid: 'unid', qtde: p.ptsVOIP });
    if (p.ptsCFTV > 0) setObj.itens.push({ item: `Patch Cable ${mhInput.categoriaCabo} ${tagBlindagem}, vermelho - 2,5m`, unid: 'unid', qtde: p.ptsCFTV });

    if (temBB) {
      // Fibras que terminam neste SET (vindas de qualquer backbone ativo)
      const fibrasChegando = backboneInput.paresDeFibraDisponiveis * 2 * backboneInput.qtdBackbonesPorAndar;
      const paresChegando = backboneInput.paresDeFibraDisponiveis * backboneInput.qtdBackbonesPorAndar;
      
      const TOs = Math.ceil(fibrasChegando / CONST.CAPACIDADE_TO);
      const pigtailsDuplo = Math.ceil(fibrasChegando / 2);
      
      toUnidadesTotal += TOs;
      pigtailsDuploTotal += pigtailsDuplo;

      setObj.itens.push(
        { item: `Terminador Óptico (TO) - ${CONST.CAPACIDADE_TO} fibras`, unid: 'pç', qtde: TOs },
        { item: `Pigtail Duplo ${backboneInput.especificacaoFibra} ${backboneInput.caracteristicaFibra} ${classeOptica}`, unid: 'pç', qtde: pigtailsDuplo }
      );
      
      if (paresChegando > 0) {
        setObj.itens.push({ item: moduloTransceiver, unid: 'pç', qtde: paresChegando });
      }
    }
    
    reguasTotais += Math.max(0, (rackSET || U_subtotalSET) - U_subtotalSET);
    porcasTotais += Math.ceil(((rackSET || U_subtotalSET) * 4) / 10);

    setsMaterial.push(setObj);
  });

  // 4. Miscelânea
  const tomadasTotais = tomadasUTP + tomadasSTP;
  const etiquetasPortaPatchPanel = patchPanelsTotal * CONST.PORTAS_PATCH_PANEL;
  const etiquetasPatchCable = totalPontosGeral * 2;
  const etiquetasPatchPanel = patchPanelsTotal;
  const etiquetasTomadaEspelho = tomadasTotais + espelhos;
  const etiquetasCaboUTP = totalPontosGeral * 2;

  const totalRacks = 1 + pavimentosCalc.length; // 1 SEQ + N SETs

  const miscelanea = [
    { item: 'Etiquetas para Portas do Patch Panel', unid: 'un', qtde: etiquetasPortaPatchPanel },
    { item: 'Etiquetas para Patch Cables (Ambas as pontas)', unid: 'un', qtde: etiquetasPatchCable },
    { item: 'Etiquetas para Identificação do Patch Panel', unid: 'un', qtde: etiquetasPatchPanel },
    { item: 'Etiquetas para Tomadas/Espelhos', unid: 'un', qtde: etiquetasTomadaEspelho },
    { item: 'Etiquetas para Cabos UTP', unid: 'un', qtde: etiquetasCaboUTP },
    { item: 'Abraçadeiras plásticas, pacote 100 unidades', unid: 'pacote', qtde: totalRacks },
    { item: 'Abraçadeiras de velcro, rolo 3 m', unid: 'rolo', qtde: totalRacks },
    { item: 'Régua com 8 tomadas - filtro de linha', unid: 'unid', qtde: totalRacks },
    { item: 'Régua de Fechamento (1U)', unid: 'pç', qtde: reguasTotais },
    { item: 'Pacote Porca Gaiola (10 un)', unid: 'pct', qtde: porcasTotais }
  ];

  if (temBB) {
    const etiquetasPortaDIO = nDIOchassis * CONST.PORTAS_DIO_CHASSI;
    const etiquetasCaboBackbone = totalBackbones * 2;
    const etiquetasCordaoOptico = fibrasAtivasTotais * 2;
    const etiquetasPigtail = fibrasAtivasTotais + (pigtailsDuploTotal * 2);
    const caixasEmenda = Math.ceil(numFusoesNecessarias / CONST.EMENDAS_POR_CAIXA);
    const etiquetasCaixaEmenda = caixasEmenda;
    
    miscelanea.push(
      { item: 'Etiquetas para Portas do DIO', unid: 'un', qtde: etiquetasPortaDIO },
      { item: 'Etiquetas para Cabos de Backbone', unid: 'un', qtde: etiquetasCaboBackbone },
      { item: 'Etiquetas para Cordões Ópticos', unid: 'un', qtde: etiquetasCordaoOptico },
      { item: 'Etiquetas para Pigtails', unid: 'un', qtde: etiquetasPigtail },
      { item: 'Etiquetas para Caixas de Emenda', unid: 'un', qtde: etiquetasCaixaEmenda },
      { item: 'Etiquetas para TO', unid: 'un', qtde: toUnidadesTotal }
    );
  }

  // 5. Estrutura Final da Planilha
  const areaTrabalho = [
    { item: 'Espelhos 4x4 - 2 furações/entradas', unid: 'unid', qtde: espelhos }
  ];

  if (tomadasUTP > 0) {
    areaTrabalho.unshift({ item: `Tomada RJ45 femêa ${mhInput.categoriaCabo} (UTP)`, unid: 'unid', qtde: tomadasUTP });
    areaTrabalho.push({ item: `Patch Cord ${mhInput.categoriaCabo} (UTP), 3m`, unid: 'unid', qtde: tomadasUTP });
  }
  
  if (tomadasSTP > 0) {
    areaTrabalho.unshift({ item: `Tomada RJ45 femêa ${mhInput.categoriaCabo} Blindada (STP)`, unid: 'unid', qtde: tomadasSTP });
    areaTrabalho.push({ item: `Patch Cord ${mhInput.categoriaCabo} Blindado (STP), 3m`, unid: 'unid', qtde: tomadasSTP });
  }

  const cabeamentoHorizontal = [];
  if (caixasCaboUTP > 0) {
    cabeamentoHorizontal.push({ item: `Cabo UTP par trançado ${mhInput.categoriaCabo} (MH) (Caixa 305m)`, unid: 'cxs', qtde: caixasCaboUTP });
  }
  if (caixasCaboSTP > 0) {
    cabeamentoHorizontal.push({ item: `Cabo STP Blindado par trançado ${mhInput.categoriaCabo} (MH) (Caixa 305m)`, unid: 'cxs', qtde: caixasCaboSTP });
  }

  return {
    areaTrabalho,
    cabeamentoHorizontal,
    seqMaterial,
    setsMaterial,
    miscelanea,
    erroOtico,
    alertasRack
  };
}

// ── UI RENDERING & EXCEL ──
function executarCalculoEExportar() {
  if (btnExport.disabled) return;
  const { mhInput, backboneInput } = coletarDados();
  const planilha = calcularPlanilha({ mhInput, backboneInput });

  if (planilha.erroOtico) {
    const proceder = confirm(`[Alerta de Dimensionamento IEEE 802.3]\n\n${planilha.erroOtico}\n\nDeseja exportar a planilha mesmo assim?`);
    if (!proceder) return;
  }

  if (planilha.alertasRack && planilha.alertasRack.length > 0) {
    const msg = planilha.alertasRack.join('\n\n');
    const proceder = confirm(`[Alerta de Dimensionamento de Rack]\n\n${msg}\n\nDeseja exportar a planilha mesmo assim?`);
    if (!proceder) return;
  }

  renderizarHTML(planilha);
  gerarXLS(planilha);

  resultPanel.style.display = '';
  appContent.classList.add('has-results');
  resultPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function getNextLetter(currentIdx) {
  const letters = 'abcdefghijklmnopqrstuvwxyz';
  return letters[currentIdx];
}

function renderizarHTML(planilha) {
  resultContent.innerHTML = '';

  const categorias = [
    { key: 'areaTrabalho', num: '1', title: 'Área de Trabalho' },
    { key: 'cabeamentoHorizontal', num: '2', title: 'Cabeamento Horizontal' },
    { key: 'seq', num: '3.a', title: 'Sala de Equipamentos (SEQ)' },
    // SETs renders dynamically
    { key: 'miscelanea', num: '4', title: 'Miscelânea' }
  ];

  const buildTableHtml = (itens, prefix) => {
    let html = '';
    let idx = 0;
    itens.forEach(item => {
      if (item.qtde <= 0) return;
      const code = `${prefix}.${getNextLetter(idx)}`;
      idx++;
      const info = item.info ? `<br><small style="color:var(--text-muted)">${item.info}</small>` : '';
      const qtdeFormat = typeof item.qtde === 'number' && !Number.isInteger(item.qtde) ? item.qtde.toFixed(1) : item.qtde;
      html += `<tr><td>${code}</td><td>${item.item}${info}</td><td class="col-unid">${item.unid}</td><td class="col-qtd">${qtdeFormat}</td></tr>`;
    });
    return html;
  };

  const drawCategory = (num, title, htmlRows) => {
    if (!htmlRows) return;
    resultContent.insertAdjacentHTML('beforeend', `
      <div class="category-block">
        <div class="category-title">${num}. ${title}</div>
        <table class="result-table">
          <thead><tr><th style="width:50px">Item</th><th>Descrição Básica — Material de Infra de Rede</th><th class="col-unid">Unid.</th><th class="col-qtd">Qtde Total</th></tr></thead>
          <tbody>${htmlRows}</tbody>
        </table>
      </div>`);
  };

  // 1 & 2
  drawCategory('1', 'Área de Trabalho', buildTableHtml(planilha.areaTrabalho, '1'));
  drawCategory('2', 'Cabeamento Horizontal', buildTableHtml(planilha.cabeamentoHorizontal, '2'));
  
  // 3a. SEQ
  drawCategory('3.a', 'Sala de Equipamentos (SEQ)', buildTableHtml(planilha.seqMaterial, '3.a'));
  
  // 3b. SETs
  planilha.setsMaterial.forEach((set, i) => {
    drawCategory(`3.b.${i+1}`, `Sala de Telecom (SET) — ${set.nome}`, buildTableHtml(set.itens, `3.b.${i+1}`));
  });

  // 4. Miscelânea
  drawCategory('4', 'Miscelânea', buildTableHtml(planilha.miscelanea, '4'));
}

function gerarXLS(planilha) {
  if (typeof XLSX === 'undefined') {
    alert('Erro: Biblioteca de exportação não carregada. Verifique sua conexão com a internet.');
    return;
  }

  const wb = XLSX.utils.book_new();
  const wsData = [];
  
  wsData.push(['ITEM', 'DESCRIÇÃO BÁSICA - MATERIAL DE INFRA DE REDE ', 'UNID.', 'QTDE TOTAL']);

  const appendData = (num, title, itens) => {
    if (!itens || itens.length === 0) return;
    wsData.push([num, title, '', '']);
    let idx = 0;
    itens.forEach(item => {
      if (item.qtde > 0) {
        wsData.push([`${num}.${getNextLetter(idx)}`, item.item, item.unid, item.qtde]);
        idx++;
      }
    });
    wsData.push(['', '', '', '']);
  };

  appendData('1', 'ÁREA DE TRABALHO', planilha.areaTrabalho);
  appendData('2', 'Cabeamento Horizontal', planilha.cabeamentoHorizontal);
  appendData('3.a', 'Sala de Equipamentos (SEQ)', planilha.seqMaterial);
  
  planilha.setsMaterial.forEach((set, i) => {
    appendData(`3.b.${i+1}`, `Sala de Telecom (SET) — ${set.nome}`, set.itens);
  });
  
  appendData('4', 'Miscelânea', planilha.miscelanea);

  const ws = XLSX.utils.aoa_to_sheet(wsData);
  ws['!cols'] = [{ wch: 10 }, { wch: 85 }, { wch: 10 }, { wch: 15 }];
  XLSX.utils.book_append_sheet(wb, ws, 'Descrição');
  XLSX.writeFile(wb, 'Planilha_Infra_Rede.xls', { bookType: 'biff8' });
}

// Inicializa a aplicação
init();
