// Etapa "Contra raise": os quatro gráficos de exemplo do Plano de jogo SNG (Reg Life), p. 6, 7 e 14.
// raise / call = 100% da ação. mixed = [3-bet, call] em %, medidos pelas cores do gráfico; o resto é fold.
// O PDF não traz range para outros confrontos, então eles não entram.
// openBB: o PDF só informa o raise de 2 BB no SB vs CO. Nos outros, é o open que dá o 3-bet impresso no gráfico
// (6,21 / 9,00 / 7,59 BB) com os tamanhos da p. 5: 3x em posição e 3,5x fora de posição.
// stack = stack efetivo sorteado, em BB. O "MP" do PDF é o MP1 na nossa mesa.
const versusSpots = [
  {
    id: 'btn-co', hero: 'BTN', villain: 'CO', label: 'BTN vs CO', stack: [50, 100], detail: '50 BB+', openBB: 2, threeBet: 3, page: 6,
    raise: 'QQ+, AKs, K5s, AKo',
    call: '33-22, ATs-A9s, KJs-KTs, QTs, ATo, QJo',
    mixed: {
      44: [18, 82], 55: [32, 68], 66: [62, 38], 77: [9, 91], 88: [15, 85], 99: [9, 91], AQs: [21, 79],
      AJs: [12, 88], A8s: [33, 67], A7s: [55, 45], A6s: [93, 7], A5s: [33, 67], A4s: [43, 57], A3s: [75, 25],
      A2s: [73, 27], KQs: [15, 85], K9s: [89, 11], K8s: [63, 37], K7s: [58, 42], K6s: [61, 39], K4s: [60, 34],
      K3s: [6, 70], K2s: [22, 0], AQo: [29, 71], KQo: [74, 26], QJs: [33, 67], Q9s: [45, 55], Q8s: [73, 9],
      Q7s: [39, 0], AJo: [79, 21], KJo: [56, 44], JJ: [90, 10], JTs: [27, 73], J9s: [89, 11], J8s: [49, 51],
      KTo: [18, 78], QTo: [40, 28], JTo: [63, 27], TT: [29, 71], T9s: [42, 58], T8s: [7, 93], T7s: [16, 0],
      A9o: [74, 23], '98s': [16, 80], '97s': [14, 31], A8o: [32, 0], '87s': [39, 56], '86s': [13, 2],
      '85s': [0, 4], '76s': [43, 18], '65s': [11, 65], '64s': [13, 0], A5o: [9, 0], '54s': [42, 38],
    },
  },
  {
    id: 'co-mp', hero: 'CO', villain: 'MP1', label: 'CO vs MP', stack: [50, 100], detail: '50 BB+', openBB: 3, threeBet: 3, page: 6,
    // Mão que o gráfico divide entre 3-bet e call: vale 3-bet, pela regra de bolso da p. 5.
    preferRaise: true,
    raise: 'TT+, AKs, A4s-A2s, AJo+, KQo',
    call: '77-22',
    mixed: {
      88: [50, 50], 99: [50, 50], AQs: [50, 50], AJs: [50, 50], ATs: [50, 50], A9s: [50, 50], A8s: [50, 50],
      A7s: [50, 50], A6s: [50, 50], A5s: [50, 50], KQs: [50, 50], KJs: [50, 50], KTs: [50, 50], K9s: [50, 50],
      QJs: [50, 50], QTs: [50, 50], Q9s: [50, 50], JTs: [50, 50], J9s: [50, 50], T9s: [50, 50],
    },
  },
  {
    id: 'bb-co', hero: 'BB', villain: 'CO', label: 'BB vs CO', stack: [75, 75], detail: '75 BB', openBB: 2, threeBet: 3.5, page: 7,
    raise: 'QQ+, AKs, AKo',
    call: '88-22, AJs-A9s, A4s, KQs, KTs, K4s-K2s, Q8s-Q7s, Q5s-Q2s, J7s-J2s, T6s-T2s, 97s, 95s-92s, 85s-82s, 74s-72s, 63s-62s, 54s, 52s, 42s, 32s, AJo-A6o, A3o-A2o, KJo-K3o, Q6o+, J8o, T8o, 97o+, 86o+, 76o, 65o, 54o',
    mixed: {
      99: [16, 84], AQs: [74, 26], A8s: [19, 81], A7s: [62, 38], A6s: [6, 94], A5s: [34, 66], A3s: [10, 90],
      A2s: [19, 81], KJs: [43, 57], K9s: [53, 47], K8s: [45, 55], K7s: [13, 87], K6s: [50, 50], K5s: [53, 47],
      AQo: [55, 45], KQo: [33, 67], QJs: [66, 34], QTs: [60, 40], Q9s: [17, 83], Q6s: [23, 77], JJ: [51, 49],
      JTs: [78, 22], J9s: [80, 20], J8s: [69, 31], JTo: [7, 93], TT: [30, 70], T9s: [68, 32], T8s: [58, 42],
      T7s: [38, 62], J9o: [7, 93], T9o: [20, 80], '98s': [21, 79], '96s': [6, 94], '87s': [17, 83],
      '86s': [49, 51], J7o: [0, 48], T7o: [0, 97], '76s': [57, 43], '75s': [11, 89], '96o': [0, 9],
      '65s': [48, 52], '64s': [27, 73], A5o: [41, 59], Q5o: [0, 91], '75o': [0, 93], '53s': [44, 56],
      A4o: [21, 79], Q4o: [0, 20], '64o': [0, 81], '43s': [4, 96], '53o': [0, 68], K2o: [0, 20],
    },
  },
  {
    id: 'sb-co', hero: 'SB', villain: 'CO', label: 'SB vs CO', stack: [15, 15], detail: '15 BB', openBB: 2, page: 14,
    // Sem threeBet: aqui o raise é all-in, e as respostas são só fold ou all-in. Mesa de 6, como no Middle Game.
    seats: ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'],
    raise: 'KK-99, 77, 44-33, AQs+, ATs-A9s, A7s, A5s-A2s, KQs, KTs-K9s, QTs+, JTs, AJo+, QJo',
    call: '',
    mixed: {
      22: [93, 0], 55: [71, 29], 66: [95, 5], 88: [78, 22], AA: [91, 9], AJs: [75, 25], A8s: [85, 15],
      A6s: [84, 0], KJs: [84, 16], K8s: [0, 7], K7s: [22, 0], K6s: [32, 0], K4s: [27, 0], KQo: [96, 4],
      Q9s: [83, 0], KJo: [94, 6], J9s: [40, 22], ATo: [64, 36], T9s: [3, 15], '87s': [0, 4], '65s': [0, 3],
      '54s': [0, 5],
    },
  },
];
// Até esta diferença, em pontos percentuais, as duas ações mais frequentes contam como certas.
const versusTie = 10;
const versusLabels = { raise: '3-bet', allin: 'All-in', limp: 'Call' };

// Mesmo formato dos ranges de RFI (ranges.js): o call usa a cor e o campo do limp.
function versusMap(versus) {
  const raiseAs = versus.threeBet ? 'raise' : 'allin';
  const map = {};
  for (const hand of parseRange(versus.raise)) map[hand] = { [raiseAs]: 100 };
  for (const hand of parseRange(versus.call)) map[hand] = { limp: 100 };
  for (const [hand, [raise, call]] of Object.entries(versus.mixed)) map[hand] = { [raiseAs]: raise, limp: call };
  return map;
}

function randomVersusDrill(allowed = versusSpots.map(versus => versus.id)) {
  const options = versusSpots.filter(versus => allowed.includes(versus.id));
  const versus = options[Math.floor(Math.random() * options.length)];
  const stack = randomInt(...versus.stack);
  // O BB paga o ante antes das blinds: com 1 BB a mais, o stack efetivo fica igual ao do gráfico.
  const heroStack = versus.hero === 'BB' ? stack + 1 : stack;
  const cards = shuffleDeck().slice(0, 2).map(({ rank, suit }) => rankSymbols[rank - 2] + suitLetters[suit]).join(' ');
  return [versus.hero, versus.villain, heroStack, stack, cards,
    { prior: 'raise', versus, raiseBB: versus.openBB, seats: versus.seats, otherStack: stack }];
}

function versusChoices(spot) {
  const { versus, hero, paid, remaining } = spot;
  const fold = { id: 'fold', label: 'Fold' };
  if (!versus.threeBet) return [fold, { id: 'shove', label: `All-in para ${chipsInBB(paid[hero] + remaining[hero])}` }];
  const open = versus.openBB * bb;
  return [fold,
    { id: 'call', label: `Pagar ${chipsInBB(open - paid[hero])}` },
    { id: 'raise', label: `3-bet para ${chipsInBB(open * versus.threeBet)}` }];
}

// Devolve a frequência de cada botão e as ações aceitas.
function gradeVersus(spot, choice, options) {
  const { versus } = spot;
  const map = versusMap(versus);
  const hand = combination(spot.hole);
  const freq = cellFrequencies(map[hand]);
  const byChoice = Object.fromEntries(options.map(({ id }) => [id, freq[rangeActionFor[id]]]));
  const best = Math.max(...Object.values(byChoice));
  const byRule = Boolean(versus.preferRaise && byChoice.raise > 0 && byChoice.call > 0);
  const accepted = byRule ? ['raise'] : options.map(({ id }) => id).filter(id => byChoice[id] > 0 && best - byChoice[id] <= versusTie);
  return { map, hand, byChoice, accepted, byRule, score: accepted.includes(choice.id) ? 100 : 0 };
}
