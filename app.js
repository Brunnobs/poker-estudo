const $ = selector => document.querySelector(selector);
const faces = { 11:'J', 12:'Q', 13:'K', 14:'A' };
const faceNames = { 11:'valete', 12:'dama', 13:'rei', 14:'ás' };
const suitNames = { '♠':'espadas', '♥':'copas', '♦':'ouros', '♣':'paus' };
const priorLabels = { fold:'Todos desistiram antes de você', limp:'Com limper(s)', raise:'Com um raise', shove:'Com um shove', 'raise-call':'Raise e call' };
const storageKey = 'poker-de-estudo-tournament-v1';
// Ações do treino → ações do range pré-flop.
const rangeActionFor = { fold:'fold', call:'limp', raise:'raise', shove:'allin' };
const earned = stages.map(() => 0);
const offsets = drills.map(() => 0);
let stage = 0;
let attempts = 0;
let hits = 0;
let decisions = [];
let currentDrill = null;
const session = [];
const filterKey = 'poker-de-estudo-rfi-posicoes-v1';
let rfiFilter = [...rfiPositions];
try {
  const saved = JSON.parse(localStorage.getItem(filterKey));
  if (Array.isArray(saved)) {
    const valid = saved.filter(position => rfiPositions.includes(position));
    if (valid.length) rfiFilter = valid;
  }
} catch {
  // Sem armazenamento: treina todas as posições.
}
const phaseKey = 'poker-de-estudo-rfi-fases-v1';
let phaseFilter = stackBands.map(band => band.id);
try {
  const saved = JSON.parse(localStorage.getItem(phaseKey));
  if (Array.isArray(saved)) {
    const valid = saved.filter(id => stackBands.some(band => band.id === id));
    if (valid.length) phaseFilter = valid;
  }
} catch {
  // Sem armazenamento: treina todas as fases.
}
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  earned.forEach((_, index) => {
    if (Number.isSafeInteger(saved?.earned?.[index]) && saved.earned[index] >= 0) earned[index] = saved.earned[index];
  });
  if (Array.isArray(saved?.decisions)) decisions = saved.decisions.slice(-100);
} catch {
  // Browser storage is optional.
}

const versusKey = 'poker-de-estudo-contra-raise-v1';
const versusIds = versusSpots.map(versus => versus.id);
let versusFilter = [...versusIds];
try {
  const saved = JSON.parse(localStorage.getItem(versusKey));
  if (Array.isArray(saved)) {
    const valid = saved.filter(id => versusIds.includes(id));
    if (valid.length) versusFilter = valid;
  }
} catch {
  // Sem armazenamento: treina todos os confrontos.
}

function element(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderCard({ rank, suit }) {
  const card = element('span');
  card.className = ['♥','♦'].includes(suit) ? 'card red' : 'card';
  card.setAttribute('role','img');
  card.setAttribute('aria-label', `${faceNames[rank] ?? rank} de ${suitNames[suit]}`);
  card.append(faces[rank] ?? String(rank), element('br'), suit);
  return card;
}

function renderProgress() {
  const threshold = tournamentConfig.unlockPoints;
  $('#stages').replaceChildren(...stages.map((name,index) => {
    const button = element('button',name);
    button.setAttribute('aria-pressed',String(index === stage));
    button.disabled = index !== versusStage && earned.slice(0,index).some(points => points < threshold);
    button.addEventListener('click',() => {
      if (stage === index) return;
      stage = index;
      startRound(true);
    });
    return button;
  }));
  renderPositionFilter();
  const status = stage >= versusStage-1 ? ''
    : earned[stage] >= threshold ? ' · Próxima etapa liberada' : ` · Próxima etapa aos ${threshold} pontos`;
  $('#progress').textContent = `${earned[stage]} pontos em ${stages[stage]}${status}`;
  $('#score').textContent = `${hits} de ${attempts} decisões avaliadas corretas`;
  $('#progress-short').textContent = `${stages[stage]}: ${earned[stage]} pts · ${hits}/${attempts} corretas`;
}

// No celular os filtros ficam recolhidos atrás de um botão com o resumo.
$('#filters-toggle').addEventListener('click', () => {
  const open = $('#filters').classList.toggle('open');
  $('#filters-toggle').setAttribute('aria-expanded', String(open));
  renderFiltersToggle();
});

function renderFiltersToggle() {
  const open = $('#filters').classList.contains('open');
  if (stage === versusStage) {
    const all = versusIds.every(id => versusFilter.includes(id));
    $('#filters-toggle').textContent = `${open ? '▾' : '⚙'} Filtros · ${all ? 'Todos os confrontos' : versusSpots.filter(({ id }) => versusFilter.includes(id)).map(({ label }) => label).join(', ')}`;
    return;
  }
  const format = formats.find(item => item.id === currentFormat())?.label ?? '';
  const bandIds = stackBands.map(band => band.id);
  const phases = bandIds.every(id => phaseFilter.includes(id)) ? 'Todas as fases'
    : phaseFilter.map(id => stackBands.find(band => band.id === id)?.label).filter(Boolean).join(', ');
  const positions = rfiPositions.every(id => rfiFilter.includes(id)) ? 'Todas as posições' : rfiFilter.join(', ');
  $('#filters-toggle').textContent = `${open ? '▾' : '⚙'} Filtros · ${[format, phases, positions].filter(Boolean).join(' · ')}`;
}

// Uma linha de chips: com todos ligados, um clique isola o item; depois cada clique adiciona ou tira.
function renderChipFilter(container, { title, items, usable, selected, nameOf, allText, onChange, allLabel = 'Todas' }) {
  const active = selected.filter(id => usable.includes(id));
  const allActive = usable.length > 0 && usable.every(id => active.includes(id));
  const label = element('span', title);
  label.className = 'filter-label';
  const all = element('button',allLabel);
  all.setAttribute('aria-pressed', String(allActive));
  all.addEventListener('click', () => onChange([...items]));
  const chips = items.map(id => {
    const on = active.includes(id);
    const button = element('button', `${on && !allActive ? '✓ ' : ''}${nameOf(id)}`);
    button.disabled = !usable.includes(id);
    button.title = button.disabled ? 'Sem range configurado. Pinte em "Configurar ranges".'
      : allActive ? `Treinar só ${nameOf(id)}` : on ? `Tirar ${nameOf(id)} do treino` : `Adicionar ${nameOf(id)} ao treino`;
    button.setAttribute('aria-pressed', String(on && !allActive));
    button.addEventListener('click', event => {
      if (allActive || event.ctrlKey || event.shiftKey || event.metaKey) return onChange([id]);
      const next = on ? active.filter(item => item !== id) : [...active, id];
      onChange(next.length ? items.filter(item => next.includes(item)) : [...items]);
    });
    return button;
  });
  const summary = element('span', allActive ? allText : `Treinando: ${active.map(nameOf).join(', ')}`);
  summary.className = 'filter-summary';
  container.replaceChildren(label, all, ...chips, summary);
}

function saveSetting(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // A escolha vale só nesta sessão.
  }
}

// Formato, fases e posições sorteados na etapa RFI. Só ficam ativos os que têm range configurado.
function renderPositionFilter() {
  $('#filters').hidden = stage !== 0 && stage !== versusStage;
  for (const id of ['#format-filter','#phase-filter','#position-filter']) $(id).hidden = stage !== 0;
  $('#versus-filter').hidden = stage !== versusStage;
  if ($('#filters').hidden) return;
  renderFiltersToggle();
  if (stage === versusStage) {
    renderChipFilter($('#versus-filter'), {
      title:'Confrontos:', items:versusIds, usable:versusIds, selected:versusFilter, allLabel:'Todos',
      nameOf:id => { const { label,detail } = versusSpots.find(versus => versus.id === id); return `${label} (${detail})`; },
      allText:'Treinando todos os confrontos',
      onChange:ids => { versusFilter = ids; saveSetting(versusKey, ids); startRound(); },
    });
    return;
  }
  const format = currentFormat();
  const formatLabel = element('span','Formato:');
  formatLabel.className = 'filter-label';
  $('#format-filter').replaceChildren(formatLabel, ...formats.map(item => {
    const button = element('button', item.label);
    button.setAttribute('aria-pressed', String(item.id === format));
    button.addEventListener('click', () => {
      if (item.id === format) return;
      setCurrentFormat(item.id);
      startRound();
    });
    return button;
  }));

  const config = loadRangeConfig();
  const configured = (bandIds, position) => stackBands.some(band => bandIds.includes(band.id) && isTrainable(config, band, position));
  const bandIds = stackBands.map(band => band.id);
  renderChipFilter($('#phase-filter'), {
    title:'Fases:', items:bandIds,
    usable:bandIds.filter(id => rfiPositions.some(position => configured([id], position))),
    selected:phaseFilter, nameOf:id => stackBands.find(band => band.id === id).label,
    allText:'Treinando todas as fases',
    onChange:ids => { phaseFilter = ids; saveSetting(phaseKey, ids); startRound(); },
  });
  const activePhases = phaseFilter.filter(id => rfiPositions.some(position => configured([id], position)));
  renderChipFilter($('#position-filter'), {
    title:'Posições:', items:rfiPositions,
    usable:rfiPositions.filter(position => configured(activePhases.length ? activePhases : bandIds, position)),
    selected:rfiFilter, nameOf:position => position,
    allText:'Treinando todas as posições',
    onChange:positions => { rfiFilter = positions; saveSetting(filterKey, positions); startRound(); },
  });
}

function renderSeat(spot, position) {
  const hero = position === spot.hero;
  const folded = spot.folded.includes(position);
  const seat = element('div');
  seat.className = `seat${hero ? ' seat-hero' : ''}${folded ? ' seat-folded' : ''}`;
  const cards = element('div');
  cards.className = 'cards seat-cards';
  if (hero) {
    cards.setAttribute('role','group');
    cards.setAttribute('aria-label','Suas cartas');
    cards.append(...spot.hole.map(renderCard));
  } else if (!folded) {
    cards.setAttribute('role','img');
    cards.setAttribute('aria-label','Duas cartas ocultas');
    for (let index = 0; index < 2; index++) {
      const back = element('span');
      back.className = 'card-back';
      back.setAttribute('aria-hidden','true');
      cards.append(back);
    }
  }
  if (cards.childNodes.length) seat.append(cards);

  const panel = element('div');
  panel.className = 'seat-panel';
  const label = element('span', position);
  label.className = 'seat-position';
  if (position === 'BTN') {
    const dealer = element('span','D');
    dealer.className = 'dealer';
    dealer.setAttribute('aria-label','Dealer');
    label.append(' ',dealer);
  }
  const stack = element('span',chipsInBB(spot.remaining[position]));
  stack.className = 'seat-stack';
  panel.append(label,stack);
  const status = hero ? 'Você' : folded ? 'Fold' : spot.remaining[position] === 0 ? 'All-in' : '';
  if (status) {
    const note = element('span',status);
    note.className = 'seat-status';
    panel.append(note);
  }
  seat.append(panel);

  if (!spot.board.length && !folded && spot.paid[position] > 0) {
    const wager = element('div');
    wager.className = 'seat-wager';
    const icon = element('span');
    icon.className = 'chip';
    icon.setAttribute('aria-hidden','true');
    wager.append(icon,`${chipsInBB(spot.paid[position])} na mesa`);
    seat.append(wager);
  }
  return seat;
}

// Lugares na mesa para 6 e 4 jogadores (linha / coluna do grid). Com 9, vale o CSS.
const seatAreas = {
  6: ['5 / 2 / 6 / 4', '4 / 1', '2 / 1', '1 / 2 / 2 / 4', '2 / 4', '4 / 4'],
  4: ['5 / 2 / 6 / 4', '3 / 1', '1 / 2 / 2 / 4', '3 / 4'],
};

function renderSpot(spot) {
  $('#prompt').textContent = stage === 3
    ? 'Qual linha você escolhe como agressor pré-flop?'
    : stage === 0 ? 'Todos desistiram até você. Qual é a sua primeira ação?' : spot.versus ? `O ${spot.villain} abriu raise de ${formatBB(spot.versus.openBB)} BB. O que você faz no ${spot.hero}?`
    : stage === isoStage ? `O ${spot.limpers[0]} entrou de limp. O que você faz no ${spot.hero}?`
    : 'Qual ação você escolhe no pré-flop?';
  const heroIndex = spot.seats.indexOf(spot.hero);
  const clockwise = [...spot.seats.slice(heroIndex),...spot.seats.slice(0,heroIndex)];
  $('#felt').replaceChildren(...clockwise.map((position,index) => {
    const seat = renderSeat(spot,position);
    seat.style.gridArea = seatAreas[clockwise.length]?.[index] ?? '';
    return seat;
  }), $('.table-center'));
  $('#street').textContent = spot.board.length ? 'Flop' : 'Pré-flop';
  $('#pot').textContent = `Pote ${chipsInBB(spot.pot)}`;
  $('#board').hidden = !spot.board.length;
  $('#board').replaceChildren(...spot.board.map(renderCard));
  const call = Math.min(spot.remaining[spot.hero],Math.max(...Object.values(spot.paid))-spot.paid[spot.hero]);
  $('#odds').hidden = Boolean(spot.board.length) || call <= 0 || stage === 0;
  // In a multiway pot, a short all-in cannot win contributions above its cap.
  const cap = spot.paid[spot.hero] + call;
  const contestable = ante + Object.values(spot.paid).reduce((total,paid) => total + Math.min(paid,cap),0);
  $('#odds').textContent = call > 0 ? `Pot odds ${formatBB(100*call/(contestable+call))}%` : '';
  const context = [
    `Blinds ${chipsInBB(bb / 2)} / ${chipsInBB(bb)} · Ante do BB ${chipsInBB(ante)} · ${formats.find(item => item.id === currentFormat()).label} · mesa de ${spot.seats.length}`,
    `Você está no ${spot.hero} · ${priorLabels[spot.prior]}`,
    `Stack efetivo ${formatBB(spot.effective)} BB${spot.effectiveByPosition.length > 1 ? ' (maior entre os confrontos possíveis)' : ''}`,
    spot.effectiveByPosition.map(entry => `vs ${entry.position} ${formatBB(entry.bb)} BB`).join(' · '),
  ];
  if (stage === 0 && spot.band) {
    context.push(`Fase do torneio: ${bandLabel(stackBands.find(band => band.id === spot.band))}`);
  }
  if (stage === 3) {
    context.push(`Você está ${spot.inPosition ? 'em posição' : 'fora de posição'} contra ${spot.villain}`,
      `Range assumido do ${spot.villain} · ${tournamentConfig.flopOpponentRanges[spot.villain] ?? 'não informado'}`);
  }
  $('#context').replaceChildren(...context.map(line => element('p',line)));
  $('#history').replaceChildren(...spot.history.map(action => element('li',action)));
}

function formatBB(value) {
  return value.toLocaleString('pt-BR',{ maximumFractionDigits:2 });
}

function showResult(spot) {
  const { opponent,board,result } = illustrativeShowdown(spot);
  $('#opponent').replaceChildren(...opponent.map(renderCard));
  $('#runout').replaceChildren(...board.map(renderCard));
  $('#winner').textContent = result > 0 ? 'Sua mão vence nesta distribuição.' : result < 0 ? 'A mão adversária vence nesta distribuição.' : 'As mãos empatam nesta distribuição.';
  $('#result').hidden = false;
}

function choiceTone(id) {
  if (id === 'fold') return 'action-fold';
  if (id === 'call' || id === 'check') return 'action-passive';
  if (id === 'shove') return 'action-allin';
  return 'action-aggressive';
}

// Avalia a etapa RFI com o range configurado. Devolve as frequências de cada botão.
function gradeRfi(spot, choice, options) {
  const map = loadRangeConfig().bands[spot.band]?.[spot.hero] ?? {};
  const hand = combination(spot.hole);
  const freq = cellFrequencies(map[hand]);
  const byChoice = Object.fromEntries(options.map(option => [option.id, freq[rangeActionFor[option.id]] ?? 0]));
  // Só a ação mais frequente do gráfico conta como acerto.
  const best = Math.max(...Object.values(byChoice));
  const chosen = byChoice[choice.id] ?? 0;
  const actionRight = best > 0 && chosen === best;
  // No Early Game o raise também precisa ter o tamanho certo para o stack.
  const asksSize = options.some(option => option.sizes);
  const rightSize = asksSize && best > 0 && byChoice.raise === best ? openSizeBB(spot.effective, spot.hero) : null;
  const wrongSize = actionRight && choice.sizeBB !== undefined && choice.sizeBB !== rightSize;
  return { map, hand, byChoice, chosen, best, rightSize, wrongSize, score: actionRight && !wrongSize ? 100 : 0 };
}

function showVerdict(score, title, detail) {
  $('#verdict').hidden = false;
  $('#verdict').className = `verdict ${score >= 100 ? 'verdict-best' : score > 0 ? 'verdict-mixed' : 'verdict-wrong'}`;
  $('#verdict-score').textContent = `${score}%`;
  $('#verdict-title').textContent = title;
  $('#verdict-detail').textContent = detail;
}

function addSession(spot, choice, score) {
  session.unshift({ text:`${spot.versus ? spot.versus.label : stage === isoStage ? `${spot.hero} vs limp do ${spot.limpers[0]}` : spot.hero} · ${formatBB(spot.effective)} BB · ${combination(spot.hole)} → ${choice.label}`, score });
  session.length = Math.min(session.length, 30);
  const total = session.reduce((sum, item) => sum + item.score, 0);
  $('#session-summary').textContent = `${Math.round(total / session.length)}% de pontuação média · ${session.length} mão(s)`;
  $('#session').replaceChildren(...session.map(item => {
    const li = element('li', `${item.score >= 100 ? '✓' : item.score > 0 ? '≈' : '✗'} ${item.text}`);
    li.className = item.score >= 100 ? 'ok' : item.score > 0 ? 'mixed' : 'bad';
    return li;
  }));
}

const actionNames = { fold:'Fold', call:'Call', raise:'3-bet', shove:'All-in' };

// Etapas corrigidas por um gráfico do PDF: pontua, marca os botões e mostra a tabela.
function submitChart(spot, choice, options, buttons, grade, { title, detail, source, rangeTitle, labels }) {
  attempts++;
  if (grade.score === 100) {
    hits++;
    earned[stage]++;
  }
  buttons.forEach((button,index) => {
    const { id } = options[index];
    if (grade.byChoice[id] > 0) button.append(element('small', ` ${grade.byChoice[id]}%`));
    if (grade.accepted.includes(id)) button.classList.add('correct');
    else if (id === choice.id) button.classList.add('incorrect');
  });
  showVerdict(grade.score, grade.score === 100 ? 'Melhor escolha' : title, detail);
  $('#feedback').textContent = source;
  $('#range-title').textContent = `Ver range de mãos · ${rangeTitle}`;
  renderRangeLegend(labels);
  renderRangeGrid($('#range-view'), () => grade.map, { highlight: grade.hand, labels });
  $('#range-panel').hidden = false;
  addSession(spot, choice, grade.score);
}

// Etapa "Contra raise": gráfico do confronto (versus.js).
function submitVersus(spot, choice, options, buttons) {
  const { versus } = spot;
  const grade = gradeVersus(spot, choice, options);
  const frequencies = options.filter(({ id }) => grade.byChoice[id] > 0).map(({ id }) => `${actionNames[id]} ${grade.byChoice[id]}%`).join(', ');
  const note = grade.byRule ? ' O gráfico divide entre 3-bet e call; pela regra de bolso da p. 5, simplifique para 3-bet.'
    : grade.accepted.length > 1 ? ' As frequências são próximas, então as duas ações valem.' : '';
  submitChart(spot, choice, options, buttons, grade, {
    title: grade.byChoice[choice.id] > 0 ? 'Não é a ação principal' : 'Não é a ação do gráfico',
    detail: `${grade.hand} no ${versus.label}: ${grade.accepted.map(id => actionNames[id]).join(' ou ')}. No gráfico: ${frequencies}.${note}`,
    source: `Reg Life, Plano de jogo SNG, p. ${versus.page}: gráfico de exemplo ${versus.label} com ${versus.detail}.`,
    rangeTitle: `${versus.label} · ${versus.detail}`,
    labels: versusLabels,
  });
}

// Etapa "Isolamento": gráfico de open da posição de quem deu limp.
function submitIso(spot, choice, options, buttons) {
  const [limper] = spot.limpers;
  const grade = gradeIso(spot, choice);
  const raises = grade.accepted[0] === 'raise';
  submitChart(spot, choice, options, buttons, grade, {
    title: choice.id === 'call' ? 'Não damos limp atrás' : choice.id === 'shove' ? 'O isolamento é com raise, não all-in' : raises ? 'Essa mão pune o limp' : 'Fora do range do limper',
    detail: `${grade.hand} ${raises ? 'está' : 'não está'} no range que você abriria do ${limper}: ${raises ? 'raise para 4 BB (3 BB + 1 BB pelo limp)' : 'fold'}.`,
    source: `Reg Life, Plano de jogo SNG, p. 7 (regra), p. 8 (tamanho) e p. ${chartPages.early[limper]} (gráfico de open do ${limper}${limper === 'LJ' ? ', MP2 no PDF' : ''}).`,
    rangeTitle: `open do ${limper}, a posição do limp`,
  });
}

function submit(spot, choice, options, buttons) {
  decisions.push({ family:stages[stage], position:spot.hero, hand:combination(spot.hole),
    effective:spot.effective, prior:spot.prior, pot:spot.pot, board:spot.board,
    action:choice.id, label:choice.label });
  if (decisions.length > 100) decisions.shift();
  buttons.forEach(button => { button.disabled = true; });
  $('#history').append(element('li',`${spot.hero} (você) escolhe ${choice.label}.`));

  if (stage === 0) {
    const grade = gradeRfi(spot, choice, options);
    attempts++;
    if (grade.score === 100) {
      hits++;
      earned[stage]++;
    }
    buttons.forEach((button,index) => {
      const value = grade.byChoice[options[index].id];
      if (value > 0) button.append(element('small', ` ${value}%`));
      if (value > 0 && value === grade.best) button.classList.add('correct');
      else if (options[index].id === choice.id) button.classList.add('incorrect');
    });
    const band = stackBands.find(item => item.id === spot.band);
    const actions = options.filter(option => grade.byChoice[option.id] > 0)
      .map(option => `${option.label}${grade.byChoice[option.id] < 100 ? ` (${grade.byChoice[option.id]}%)` : ''}`).join(' ou ');
    showVerdict(grade.score,
      grade.score >= 100 ? 'Melhor escolha' : grade.wrongSize ? 'Ação certa, tamanho errado' : grade.chosen > 0 ? 'Não é a ação mais frequente' : 'Fora do range',
      `${grade.hand} no ${spot.hero} no ${bandLabel(band)}: ${actions || 'Fold'}.${grade.rightSize === null ? ''
        : ` Com ${formatBB(spot.effective)} BB, o raise é de ${formatBB(grade.rightSize)} BB (p. ${openSizePage(spot.hero)})${grade.wrongSize ? `; você escolheu ${formatBB(choice.sizeBB)} BB` : ''}.`}`);
    $('#feedback').textContent = isConfigured(defaultRangeFor(spot.band, spot.hero)) && sameRange(grade.map, defaultRangeFor(spot.band, spot.hero))
      ? sourceNote(currentFormat(), spot.band, spot.hero) : 'Range editado por você, diferente do PDF.';
    $('#range-title').textContent = `Ver range de mãos · ${spot.hero} · ${bandLabel(band)}`;
    renderRangeLegend();
    renderRangeGrid($('#range-view'), () => grade.map, { highlight: grade.hand });
    $('#range-panel').hidden = false;
    addSession(spot, choice, grade.score);
  } else if (spot.versus) {
    submitVersus(spot, choice, options, buttons);
  } else if (stage === isoStage) {
    submitIso(spot, choice, options, buttons);
  } else {
    const { rule,gap } = lookupRule(spot,options);
    const accepted = rule?.actions.includes(choice.id);
    if (rule) {
      attempts++;
      if (accepted) {
        hits++;
        earned[stage]++;
      }
    }
    buttons.forEach((button,index) => {
      if (rule?.actions.includes(options[index].id)) button.classList.add('correct');
      else if (rule && options[index] === choice) button.classList.add('incorrect');
    });
    if (gap) {
      $('#feedback').textContent = `${gap} Sua escolha foi registrada sem pontuação.`;
    } else {
      const answers = options.filter(option => rule.actions.includes(option.id)).map(option => option.label).join(' ou ');
      const frequency = rule.actions.length > 1
        ? rule.mix
          ? ` Frequências configuradas: ${options.filter(option => rule.actions.includes(option.id)).map(option => `${option.label} ${rule.mix[option.id]}%`).join(', ')}.`
          : ' A frequência de cada opção não foi informada.'
        : '';
      showVerdict(accepted ? 100 : 0, accepted ? 'Decisão aceita' : 'Fora do gabarito',
        `${spot.hero} com ${combination(spot.hole)} e ${formatBB(spot.effective)} BB efetivos. Gabarito: ${answers}.`);
      $('#feedback').textContent = `${rule.why}${frequency} (Reg Life, Plano de jogo SNG, p. ${rule.page})`;
      addSession(spot, choice, accepted ? 100 : 0);
    }
  }
  try {
    localStorage.setItem(storageKey,JSON.stringify({ earned,decisions }));
  } catch {
    // The choice and score still work in memory.
  }
  renderProgress();
  if (choice.id !== 'fold') showResult(spot);
  $('#after').hidden = false;
  $('#next').focus({ preventScroll: true });
}

function resetRound() {
  renderProgress();
  $('#feedback').textContent = '';
  $('#verdict').hidden = true;
  $('#range-panel').hidden = true;
  $('#range-panel').open = false;
  $('#after').hidden = true;
  $('#result').hidden = true;
  $('#result').open = false;
  for (const selector of ['#opponent','#runout','#winner']) $(selector).replaceChildren();
}

function playDrill(drill, focus) {
  resetRound();
  const spot = buildSpot(stage,drill);
  renderSpot(spot);
  const options = legalChoices(spot);
  const buttons = options.map(choice => {
    const button = element('button',choice.label);
    button.className = choiceTone(choice.id);
    button.addEventListener('click',() => choice.sizes ? askSize(choice,button) : submit(spot,choice,options,buttons));
    return button;
  });
  // Segundo passo do Raise: escolher o tamanho, ou voltar para as ações.
  function askSize(choice, raiseButton) {
    const prompt = $('#prompt').textContent;
    const showActions = () => {
      $('#prompt').textContent = prompt;
      $('#choices').replaceChildren(...buttons);
    };
    const sizeButtons = choice.sizes.map(sizeBB => {
      const button = element('button',`${formatBB(sizeBB)} BB`);
      button.className = 'action-aggressive';
      button.addEventListener('click',() => {
        showActions();
        submit(spot,{ id:choice.id,label:`Raise de ${formatBB(sizeBB)} BB`,sizeBB },options,buttons);
      });
      return button;
    });
    const back = element('button','← Voltar');
    back.className = 'action-passive';
    back.addEventListener('click',() => { showActions(); raiseButton.focus({ preventScroll: true }); });
    $('#prompt').textContent = 'Qual é o tamanho do seu raise?';
    $('#choices').replaceChildren(...sizeButtons,back);
    sizeButtons[0].focus({ preventScroll: true });
  }
  $('#choices').replaceChildren(...buttons);
  if (focus) buttons[0].focus({ preventScroll: true });
}

function startRound(focus = false) {
  if (stage === 0) {
    const config = loadRangeConfig();
    currentDrill = randomRfiDrill(config, rfiFilter, phaseFilter)
      ?? randomRfiDrill(config, rfiPositions, phaseFilter)
      ?? randomRfiDrill(config);
    if (!currentDrill) {
      resetRound();
      $('#prompt').textContent = 'Nenhum range configurado. Abra "Configurar ranges" e pinte ao menos uma posição.';
      $('#choices').replaceChildren();
      return;
    }
  } else if (stage === versusStage) {
    currentDrill = randomVersusDrill(versusFilter);
  } else if (stage === isoStage) {
    currentDrill = randomIsoDrill();
  } else {
    const family = drills[stage];
    currentDrill = family[offsets[stage]++ % family.length];
  }
  playDrill(currentDrill, focus);
}

for (const [name,explanation] of [...categories].reverse()) {
  $('#ranking').append(element('li',`${name} — ${explanation}`));
}
function renderRangeLegend(labels = {}) {
  $('#range-legend').replaceChildren(...[...rangeActions, { label:'Fold', color:foldColor }].map(action => {
    const item = element('span');
    const swatch = element('i');
    swatch.style.background = action.color;
    item.append(swatch, labels[action.id] ?? action.label);
    return item;
  }));
}
$('#next').addEventListener('click',() => startRound(true));
$('#repeat').addEventListener('click',() => playDrill(currentDrill, true));
startRound();
