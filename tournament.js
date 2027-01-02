const stages = ['RFI', 'Isolamento', 'Push/fold', 'C-bet', 'Contra raise'];
// Etapa sorteada a partir dos gráficos de versus.js, sempre liberada.
const versusStage = 4;
const positions = tablePositions;
const bb = 200;
const ante = 200;

function chipsInBB(chips) {
  return `${(chips / bb).toLocaleString('pt-BR', { maximumFractionDigits: 3 })} BB`;
}
// A etapa RFI (índice 0) é sorteada a partir dos ranges configurados: veja randomRfiDrill. O Isolamento (1), em randomIsoDrill.
const drills = [
  null,
  null,
  [
    ['BTN','BB',10,12,'As 8s'], ['CO','BB',10,13,'Jc 3d'],
    ['BTN','CO',10,16,'Js Jd',{prior:'raise'}],
  ],
  [
    ['BTN','BB',40,35,'Qs Js',{flop:'Ad 7c 2h'}],
    ['CO','BB',32,36,'As Kd',{flop:'Jh Ts 9h'}],
    ['BTN','BB',28,32,'Ah Ad',{flop:'Ac 7d 2s'}],
    ['BTN','BB',30,35,'8s 7s',{flop:'Kd 6h 2c'}],
    ['HJ','BB',35,30,'8h 8d',{flop:'Qc Td 8s'}],
    ['BTN','BB',40,38,'As 4s',{flop:'Kd 4h 2c'}],
  ],
  null,
];

const rankSymbols = '23456789TJQKA';
const suitLetters = { '♠':'s', '♥':'h', '♦':'d', '♣':'c' };
function parseCards(notation) {
  const suits = { s:'♠', h:'♥', d:'♦', c:'♣' };
  return notation.split(' ').map(([rank,suit]) => ({ rank:rankSymbols.indexOf(rank)+2, suit:suits[suit] }));
}

// Mão de duas cartas: a maior fica à esquerda.
function highFirst(cards) {
  return [...cards].sort((a, b) => b.rank - a.rank);
}

function randomInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

// Sorteia um cenário de RFI entre as faixas e posições que têm range configurado.
function randomRfiDrill(config, allowed = rfiPositions, allowedBands = stackBands.map(band => band.id)) {
  const options = stackBands.filter(band => allowedBands.includes(band.id)).flatMap(band => rfiPositions
    .filter(position => allowed.includes(position) && isTrainable(config, band, position))
    .map(position => ({ band, position })));
  if (!options.length) return null;
  const { band, position } = options[Math.floor(Math.random() * options.length)];
  const groups = band.sampleGroups ?? [band.sample];
  const heroStack = randomInt(...groups[Math.floor(Math.random() * groups.length)]);
  // O BB tem mais fichas que você, então o stack efetivo é o seu.
  const shortTable = band.seats.length < positions.length;
  const villainStack = heroStack + (shortTable ? randomInt(5, 10) : randomInt(5, 40));
  const cards = shuffleDeck().slice(0, 2).map(({ rank, suit }) => rankSymbols[rank - 2] + suitLetters[suit]).join(' ');
  return [position, 'BB', heroStack, villainStack, cards, { band: band.id, seats: band.seats, otherStack: shortTable ? villainStack : undefined }];
}

// Isolamento: 1 limper e 40 BB ou mais, onde o PDF tem gráfico de open. Você fica entre o limper e o BTN:
// o SB pode dar limp atrás (p. 7) e o PDF não dá exemplo do BB.
const isoStage = 1;
const isoSeats = tablePositions.slice(0, tablePositions.indexOf('BTN') + 1);
function randomIsoDrill() {
  const limperIndex = randomInt(0, isoSeats.length - 2);
  const limper = isoSeats[limperIndex];
  const hero = isoSeats[randomInt(limperIndex + 1, isoSeats.length - 1)];
  const stack = randomInt(40, 100);
  const cards = shuffleDeck().slice(0, 2).map(({ rank, suit }) => rankSymbols[rank - 2] + suitLetters[suit]).join(' ');
  return [hero, limper, stack, stack, cards, { limpers: [limper], otherStack: stack }];
}

// Regra da p. 7: raise com o range que abriríamos da posição do limper; o resto é fold. Vale o gráfico do PDF, não o range editado.
function gradeIso(spot, choice) {
  const map = defaultRangeFor('early', spot.limpers[0]);
  const hand = combination(spot.hole);
  const freq = cellFrequencies(map[hand]);
  const accepted = [freq.raise > freq.fold ? 'raise' : 'fold'];
  return { map, hand, byChoice: { raise: freq.raise, fold: freq.fold }, accepted, score: accepted.includes(choice.id) ? 100 : 0 };
}

function combination(cards) {
  const [high, low] = [...cards].sort((a,b) => b.rank-a.rank);
  const ranks = rankSymbols[high.rank-2] + rankSymbols[low.rank-2];
  return high.rank === low.rank ? ranks : ranks + (high.suit === low.suit ? 's' : 'o');
}

function buildSpot(stage, [hero,villain,heroStack,villainStack,cards,details = {}]) {
  const { limpers = [], flop, profile, advantage, band, versus, seats = positions, otherStack = 45 } = details;
  const prior = flop ? 'raise-call' : details.prior ?? (limpers.length ? 'limp' : 'fold');
  const starting = Object.fromEntries(seats.map(position => [
    position, (position === hero ? heroStack : position === villain ? villainStack : otherStack) * bb,
  ]));
  const paid = Object.fromEntries(seats.map(position => [position, position === 'SB' ? bb/2 : position === 'BB' ? bb : 0]));
  const available = position => starting[position] - (position === 'BB' ? ante : 0);
  const history = [`SB posta ${chipsInBB(bb / 2)}, BB posta ${chipsInBB(bb)} e paga ante de ${chipsInBB(ante)}.`];
  const raiseTo = Math.round((details.raiseBB ?? tournamentConfig.exampleRaiseBB) * bb);
  const live = [];
  const folded = [];
  for (const position of seats) {
    if (!flop && position === hero) break;
    if (flop && position === hero) {
      paid[position] = raiseTo;
      history.push(`${position} (você) aumenta para ${chipsInBB(raiseTo)}.`);
    } else if (flop && position === villain) {
      const call = raiseTo - paid[position];
      paid[position] = raiseTo;
      live.push(position);
      history.push(`${position} paga ${chipsInBB(call)}.`);
    } else if (limpers.includes(position)) {
      paid[position] = bb;
      live.push(position);
      history.push(`${position} entra de limp por ${chipsInBB(paid[position])}.`);
    } else if (position === villain && (prior === 'raise' || prior === 'shove')) {
      paid[position] = prior === 'shove' ? available(position) : raiseTo;
      live.push(position);
      history.push(`${position} ${prior === 'shove' ? 'vai all-in por' : 'aumenta para'} ${chipsInBB(paid[position])}.`);
    } else {
      folded.push(position);
      history.push(`${position} desiste.`);
    }
  }
  if (!flop) live.push(...seats.slice(seats.indexOf(hero)+1));
  const remaining = Object.fromEntries(seats.map(position => [position, available(position)-paid[position]]));
  const pot = ante + Object.values(paid).reduce((total,chips) => total+chips,0);
  const effectiveByPosition = live.map(position => {
    const chips = flop ? Math.min(remaining[hero],remaining[position]) : Math.min(available(hero),available(position));
    return { position, bb:chips/bb };
  });
  const effective = Math.max(...effectiveByPosition.map(entry => entry.bb));
  const board = flop ? parseCards(flop) : [];
  const ranks = board.map(card => card.rank);
  const texture = (Math.max(...ranks)-Math.min(...ranks) <= 5 || new Set(board.map(card => card.suit)).size === 1) ? 'conectado' : 'seco';
  const inPosition = villain === 'BB' || villain === 'SB';
  if (flop) {
    history.push(`Flop distribuído. ${hero} é o agressor pré-flop.`);
    if (inPosition) history.push(`${villain} dá check.`);
  }
  return { stage,seats,hero,villain,prior,limpers,profile,advantage,inPosition,texture,board,band,versus,
    hole:highFirst(parseCards(cards)),history,starting,remaining,paid,folded,pot,effective,effectiveByPosition };
}

function legalChoices(spot) {
  if (spot.versus) return versusChoices(spot);
  const { stage,hero,prior,pot,paid,remaining,limpers,effective } = spot;
  const stack = remaining[hero];
  const sizes = tournamentConfig.sizes;
  if (stage === 3) {
    const bets = [...new Set(sizes.flop)].map(percent => {
      const chips = Math.round(pot*percent/100);
      return { id:`bet-${percent}`, label:`Apostar ${chipsInBB(chips)} (${percent}%)`, chips };
    }).filter(bet => bet.chips >= bb && bet.chips < stack);
    return [{ id:'check',label:'Check' }, ...bets, { id:'shove',label:`All-in (${chipsInBB(stack)})` }];
  }
  const current = Math.max(...Object.values(paid));
  const total = paid[hero]+stack;
  const call = Math.min(current-paid[hero],stack);
  const options = call > 0 ? [
    { id:'fold',label:'Fold' },
    { id:'call',label:`${stage === 0 ? 'Limp' : 'Pagar'} ${chipsInBB(call)}${call === stack ? ' (all-in)' : ''}` },
  ] : [{ id:'check',label:'Check' }];
  const hasResponder = spot.effectiveByPosition.some(({position}) => remaining[position] > 0);
  if (total <= current || !hasResponder) return options;
  const minimum = current + (prior === 'raise' || prior === 'shove' ? Math.max(bb,current-bb) : bb);
  const isolationBase = sizes.isolation.find(size => effective >= size.min)?.bb ?? NaN;
  const target = stage === 1 ? (isolationBase + sizes.perLimper*limpers.length)*bb
    : prior === 'raise' || prior === 'shove' ? minimum
    : openSizeBB(effective, hero)*bb;
  if (stage === 0 && spot.band === 'early') {
    // O tamanho não aparece no botão: ele é perguntado depois do Raise.
    options.push({ id:'raise',label:'Raise',sizes:openSizeOptions(hero) });
  } else if (Math.round(target) >= minimum && Math.round(target) < total) {
    options.push({ id:'raise',label:`Aumentar para ${chipsInBB(Math.round(target))}` });
  }
  options.push({ id:'shove',label:`All-in para ${chipsInBB(total)}` });
  return options;
}

function lookupRule(spot, choices) {
  const hand = combination(spot.hole);
  const conditions = spot.stage === 3 ? ['texture','profile','advantage','inPosition'] : [];
  const matches = tournamentConfig.ranges.filter(rule =>
    rule.family === stages[spot.stage] && rule.position === spot.hero && rule.prior === spot.prior &&
    (!rule.opponent || rule.opponent === spot.villain) &&
    spot.effective >= rule.min && spot.effective <= rule.max && rule.hands.includes(hand) &&
    conditions.every(key => rule[key] === undefined || rule[key] === spot[key]));
  if (matches.length !== 1) return { gap:matches.length ? 'Há regras sobrepostas.' : 'Falta um range ou uma regra para este cenário.' };
  const [rule] = matches;
  if (spot.stage === 3 && !tournamentConfig.flopOpponentRanges[spot.villain]) {
    return { gap:'Falta o range de referência do adversário.' };
  }
  if (!rule.actions.length || rule.actions.some(action => !choices.some(choice => choice.id === action))) {
    return { gap:'O gabarito indica uma ação ou um tamanho indisponível.' };
  }
  if (rule.mix && (rule.actions.some(action => !Number.isFinite(rule.mix[action]) || rule.mix[action] <= 0) ||
    Math.abs(rule.actions.reduce((sum,action) => sum+rule.mix[action],0)-100) > 0.01)) {
    return { gap:'As frequências configuradas para as ações aceitas devem somar 100%.' };
  }
  return { rule };
}

function illustrativeShowdown(spot) {
  const known = [...spot.hole,...spot.board];
  const unseen = shuffleDeck().filter(card => !known.some(other => card.rank === other.rank && card.suit === other.suit));
  const opponent = highFirst(unseen.slice(0,2));
  const board = [...spot.board,...unseen.slice(2,7-spot.board.length)];
  const hero = bestHand([...board,...spot.hole]);
  const villain = bestHand([...board,...opponent]);
  return { opponent,board,result:compareScores(hero.score,villain.score) };
}
