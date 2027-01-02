// Ranges pré-flop (RFI) de Sit & Go por formato, fase e posição. Compartilhado pelo treino e pelo editor.
const RANK_ORDER = 'AKQJT98765432';
const tablePositions = ['UTG', 'UTG1', 'MP1', 'LJ', 'HJ', 'CO', 'BTN', 'SB', 'BB'];
// O BB nunca faz o primeiro raise: se todos desistem, ele leva o pote.
const rfiPositions = tablePositions.slice(0, -1);

// SNG de 18 jogadores também é jogado em mesas de 9: mesmas posições, ranges levemente diferentes.
const formats = [
  { id: 'sng9', label: 'SNG 9 jogadores' },
  { id: 'sng18', label: 'SNG 18 jogadores' },
];
const formatStorageKey = 'poker-de-estudo-formato-v1';
function currentFormat() {
  try {
    const saved = localStorage.getItem(formatStorageKey);
    if (formats.some(format => format.id === saved)) return saved;
  } catch {
    // Sem armazenamento: usa o SNG de 9.
  }
  return formats[0].id;
}
function setCurrentFormat(id) {
  try {
    localStorage.setItem(formatStorageKey, id);
  } catch {
    // A escolha vale só nesta página.
  }
}
const rangeStorageKeyFor = format => `poker-de-estudo-ranges-${format}-v1`;

// Fases do torneio pelo número de jogadores restantes no SNG de 9 (Introdução Middle Game, p. 2: Middle = 7 a 5).
// seats = mesa usada no treino: os exemplos de 9, 6 e 4 jogadores da Introdução Late Game (p. 2 e 3).
// sample = stacks sorteados, em BB: Middle 10–30 (Introdução Middle Game, p. 2) e Late 5–8 (Introdução Late Game, p. 3).
// O push/fold é um treino à parte: os gráficos são de 10 BB (Plano de jogo SNG, p. 11) e o PDF não os liga a uma fase.
const stackBands = [
  { id: 'early', label: 'Early Game', players: '9–8 jogadores', seats: tablePositions, sample: [40, 100],
    // Uma faixa por tamanho de open (2 / 2,5 / 3 BB), sorteadas por igual.
    sampleGroups: [[40, 40], [41, 74], [75, 100]] },
  { id: 'middle', label: 'Middle Game', players: '7–5 jogadores', seats: ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'], sample: [10, 30] },
  { id: 'late', label: 'Late Game', players: '4 jogadores ou menos', seats: ['CO', 'BTN', 'SB', 'BB'], sample: [5, 8] },
  { id: 'pushfold', label: 'Push/fold', stack: '10 BB', seats: tablePositions, sample: [10, 10] },
];
// O material não define as fases por jogadores no SNG de 18, então lá o número não aparece.
function bandLabel(band, format = currentFormat()) {
  const detail = band.stack ?? (format === 'sng9' ? band.players : null);
  return detail ? `${band.label} (${detail})` : band.label;
}
// Só entra no treino a posição que existe na mesa daquela fase e tem range pintado.
const isTrainable = (config, band, position) => band.seats.includes(position) && isConfigured(config.bands[band.id]?.[position]);

// Tamanho do open pelo stack (Plano de jogo SNG): 75 BB+ → 3 BB, 40–75 BB → 2,5 BB, 40 BB ou menos → 2 BB.
// O SB abre maior (Blind War, p. 8): 30 BB+ → 3,5 BB, 20–30 BB → 3 BB, 10–20 BB → 2,25 BB. No gráfico short stack (p. 10) o raise é de 2,5 BB.
function openSizeBB(stackBB, position) {
  if (position === 'SB' && stackBB <= 10) return 2.5;
  if (position === 'SB') return stackBB >= 30 ? 3.5 : stackBB >= 20 ? 3 : 2.25;
  return stackBB >= 75 ? 3 : stackBB > 40 ? 2.5 : 2;
}

// Opções oferecidas no treino depois do Raise no Early Game: os tamanhos do PDF para a posição (p. 5; SB, p. 8).
const openSizeOptions = position => position === 'SB' ? [2.25, 3, 3.5] : [2, 2.5, 3];
const openSizePage = position => position === 'SB' ? 8 : 5;

const rangeActions = [
  { id: 'raise', label: 'Raise', color: '#d9434a' },
  { id: 'allin', label: 'All-in', color: '#86182b' },
  { id: 'limp', label: 'Limp', color: '#3f9d63' },
];
const foldColor = '#3d6ea8';

// Reg Life · Plano de jogo SNG · "RFI - Regra de bolso": ranges teóricos do Early Game.
// full = 100% da ação. mixed = frequências exatas das tabelas. MP2 do PDF = LJ da nossa mesa.
// O mesmo plano vale para o SNG de 9 e o de 18.
const earlyCharts = {
  UTG: { full: '66+, A4s+, K9s+, QTs+, AJo+, KQo', mixed: { A9s: 99, A3s: 99, K4s: 1, JTs: 99 } },
  UTG1: { full: '55+, A3s+, K9s+, QTs+, JTs, ATo+, KQo', mixed: { A6s: 91, A2s: 77 } },
  MP1: { full: '55+, A2s+, K8s+, Q9s+, JTs, ATo+, KJo+, QJo', mixed: { A3s: 99, K9s: 99, JTs: 99 } },
  LJ: { full: '55+, A2s+, K6s+, Q9s+, J9s+, T9s, ATo+, KJo+, QJo', mixed: { '44': 1, QJo: 99 } },
  HJ: { full: '55+, A2s+, K4s+, Q8s+, J8s+, T8s+, 98s, A9o+, A5o, KTo+, QTo+, JTo',
    mixed: { K8s: 99, K6s: 99, K5s: 98, J9s: 99 } },
  CO: { full: '22+, A2s+, K3s+, Q5s+, J7s+, T7s+, 97s+, 87s, 76s, 54s, A4o+, K9o+, Q9o+, J9o+, T9o',
    mixed: { '33': 99, Q8s: 98, Q6s: 99, '98s': 99, '65s': 97 } },
  BTN: { full: '22+, A2s+, K2s+, Q2s+, J2s+, T4s+, 96s+, 85s+, 75s+, 64s+, 54s, 43s, A2o+, K5o+, Q8o+, J8o+, T8o+, 98o',
    mixed: { J8o: 99, '86s': 99 } },
  // "Blind War": do SB todo o range é raise, sem limp.
  SB: { full: '22+, A2s+, K2s+, Q2s+, J3s+, T4s+, 95s+, 85s+, 75s+, 65s, 54s, 53s, A2o+, K6o+, Q7o+, J8o+, T8o+, 98o',
    mixed: { J2s: 92, T3s: 58, T2s: 49, '94s': 14, '93s': 2, '84s': 27, '74s': 94, '73s': 6, '64s': 99, '63s': 3, '43s': 81,
      K5o: 94, K4o: 2, Q6o: 57, T7o: 57, '97o': 56, '87o': 99, '76o': 75 } },
};
// "Range de all-in short stack: 10bbs": o PDF traz UTG, MP, CO e BTN. MP = MP1 e MP2 (LJ na nossa mesa).
// UTG1 e HJ não têm gráfico no PDF e ficam vazios. O SB usa o gráfico "SB x BB - Blind War short stack".
const pushUTG = { action: 'allin', full: '66+, A3s+, K9s+, QTs+, JTs, AJo+, KQo', mixed: { A2s: 99 } };
const pushMP = { action: 'allin', full: '33+, A2s+, K9s+, Q9s+, J9s+, T9s, A9o+, KTo+, QJo', mixed: { K8s: 35, QTo: 29, '33': 99, '22': 43 } };
// Frequências medidas pelas cores do gráfico da p. 10 (o PDF só imprime o total jogado de cada mão).
const pushSB = {
  action: 'allin',
  full: '77-22, AQs-A2s, K8s-K2s, QJs, Q9s-Q2s, JTs-J3s, T9s-T4s, 98s-95s, 87s-85s, 76s-74s, 65s, 64s, 54s, 53s, ' +
    'AKo-A2o, KTo-K4o, QJo-Q8o, Q6o, JTo-J8o, T9o-T7o, 98o, 97o, 87o, 76o',
  mixed: {
    AA: { raise: 100 }, AKs: { raise: 100 }, KQs: { raise: 100 }, KTs: { raise: 100 }, QQ: { raise: 100 }, JJ: { raise: 100 },
    TT: { raise: 100 }, '99': { raise: 100 }, K2o: { raise: 100 }, KK: { raise: 94, limp: 6 }, KJs: { raise: 96, limp: 4 },
    AJs: { raise: 8, allin: 92 }, K9s: { raise: 55, allin: 39, limp: 6 }, QTs: { allin: 95, limp: 5 }, J2s: { allin: 95, limp: 5 },
    T3s: { raise: 20, allin: 78, limp: 2 }, T2s: { raise: 99, allin: 1 }, '88': { raise: 52, allin: 48 },
    KQo: { raise: 89, allin: 11 }, KJo: { raise: 90, allin: 10 }, K3o: { raise: 84, allin: 16 },
    Q7o: { raise: 39, allin: 43, limp: 18 }, Q5o: { raise: 87, allin: 3, limp: 9 }, Q4o: { raise: 78 }, Q3o: { raise: 40 }, Q2o: { raise: 11 },
    J7o: { raise: 11, allin: 89 }, J6o: { raise: 85 }, J5o: { raise: 77 }, J4o: { raise: 19 },
    T6o: { raise: 53, allin: 4, limp: 6 }, T5o: { raise: 16 }, T4o: { raise: 2 }, '96o': { raise: 82 }, '95o': { raise: 10 },
    '86o': { raise: 42, allin: 40, limp: 6 }, '85o': { raise: 29 },
    '94s': { raise: 23, allin: 44, limp: 24 }, '93s': { raise: 83, allin: 7 }, '92s': { raise: 36, limp: 10 },
    '84s': { raise: 11, allin: 67, limp: 18 }, '83s': { raise: 40 }, '82s': { raise: 19 },
    '73s': { raise: 5, allin: 9 }, '63s': { allin: 25 }, '52s': { allin: 1 }, '43s': { allin: 82, limp: 14 },
  },
};
const pushFoldCharts = {
  UTG: pushUTG, MP1: pushMP, LJ: pushMP,
  CO: { action: 'allin', full: '22+, A2s+, K7s+, Q8s+, J8s+, T8s+, 98s, A3o+, KTo+, QTo+, JTo',
    mixed: { K6s: 35, K5s: 35, K4s: 35, T8s: 99, '98s': 98, '87s': 5, A6o: 96, A3o: 99, A2o: 69 } },
  BTN: { action: 'allin', full: '22+, A2s+, K4s+, Q6s+, J7s+, T7s+, 97s+, 87s, A2o+, K9o+, Q9o+, J9o+, T9o',
    mixed: { K3s: 96, K2s: 21, Q5s: 99, J6s: 2, '97s': 99, '87s': 99, '86s': 3, '76s': 25, '65s': 1 } },
  SB: pushSB,
};
const pushSource = { UTG: 'UTG', MP1: 'MP', LJ: 'MP', CO: 'CO', BTN: 'BTN', SB: 'SB x BB short stack' };
// Página do Plano de jogo SNG onde está cada gráfico.
const chartPages = {
  early: { UTG: 2, UTG1: 2, MP1: 3, LJ: 3, HJ: 4, CO: 4, BTN: 5, SB: 8 },
  pushfold: { UTG: 11, MP1: 12, LJ: 12, CO: 12, BTN: 13, SB: 10 },
};
const planCharts = { early: earlyCharts, pushfold: pushFoldCharts };
const defaultCharts = { sng9: planCharts, sng18: planCharts };

function sourceNote(format, bandId, position) {
  const hasChart = Boolean(defaultCharts[format]?.[bandId]?.[position]);
  const page = chartPages[bandId]?.[position];
  if (hasChart && bandId === 'pushfold') {
    return position === 'SB'
      ? `Reg Life, Plano de jogo SNG, p. ${page}: Blind War short stack (abaixo de 12 BB). Raise de 2,5 BB ou all-in.`
      : `Reg Life, Plano de jogo SNG, p. ${page}: range de all-in com 10 BB, gráfico "${pushSource[position]}".`;
  }
  if (hasChart) {
    const size = position === 'SB' ? 'raise de 3,5 BB com 30 BB+' : 'open de 3 BB com 75 BB+, 2,5 BB entre 40 e 75 BB, 2 BB com 40 BB ou menos';
    return `Reg Life, Plano de jogo SNG, p. ${page}: range teórico do Early Game${position === 'LJ' ? ' (MP2 no PDF)' : ''}. Treino com ${size}.`;
  }
  if (bandId === 'middle' || bandId === 'late') return `O material da Reg Life que temos ainda não traz ranges para o ${bandLabel(stackBands.find(band => band.id === bandId), format)}. Configure o seu.`;
  return 'O PDF não traz tabela para esta posição. Configure o seu.';
}

function handAt(row, col) {
  const high = RANK_ORDER[Math.min(row, col)];
  const low = RANK_ORDER[Math.max(row, col)];
  if (row === col) return high + low;
  return high + low + (col > row ? 's' : 'o');
}

const allHands = [];
for (let row = 0; row < 13; row++) {
  for (let col = 0; col < 13; col++) allHands.push(handAt(row, col));
}

function comboCount(hand) {
  return hand.length === 2 ? 6 : hand[2] === 's' ? 4 : 12;
}

function expandToken(token) {
  const text = token.trim().replace(/^(.)(.)/, (_, a, b) => a.toUpperCase() + b.toUpperCase());
  const rank = char => RANK_ORDER.indexOf(char);
  const pair = text.match(/^([AKQJT2-9])\1(\+)?(?:-([AKQJT2-9])\3)?$/);
  if (pair) {
    const top = rank(pair[1]);
    const from = pair[2] ? 0 : top;
    const to = pair[3] ? rank(pair[3]) : top;
    if (to < from) throw new Error(`Intervalo inválido: ${token}`);
    return RANK_ORDER.slice(from, to + 1).split('').map(r => r + r);
  }
  const suited = text.match(/^([AKQJT2-9])([AKQJT2-9])([so])(\+)?(?:-([AKQJT2-9])([AKQJT2-9])([so]))?$/i);
  if (suited) {
    const [, high, low, suffixRaw, plus, high2, low2, suffix2] = suited;
    const suffix = suffixRaw.toLowerCase();
    const h = rank(high);
    const l = rank(low);
    if (h >= l) throw new Error(`A primeira carta deve ser a maior: ${token}`);
    let from = l;
    let to = l;
    if (plus) from = h + 1;
    if (high2) {
      if (high2 !== high || suffix2.toLowerCase() !== suffix) throw new Error(`Intervalo inválido: ${token}`);
      from = Math.min(l, rank(low2));
      to = Math.max(l, rank(low2));
    }
    const hands = [];
    for (let index = from; index <= to; index++) hands.push(high + RANK_ORDER[index] + suffix);
    return hands;
  }
  throw new Error(`Notação não reconhecida: "${token.trim()}"`);
}

function parseRange(text) {
  const hands = new Set();
  for (const token of text.split(/[,\s]+/).filter(Boolean)) {
    for (const hand of expandToken(token)) hands.add(hand);
  }
  return [...hands];
}

function formatRange(hands) {
  const set = new Set(hands);
  const parts = [];
  const runs = indexes => {
    const result = [];
    for (const index of indexes) {
      const last = result[result.length - 1];
      if (last && index === last[1] + 1) last[1] = index;
      else result.push([index, index]);
    }
    return result;
  };
  const pairs = [...RANK_ORDER].map((r, i) => set.has(r + r) ? i : -1).filter(i => i >= 0);
  for (const [from, to] of runs(pairs)) {
    const a = RANK_ORDER[from];
    const b = RANK_ORDER[to];
    parts.push(from === 0 && to > 0 ? `${b}${b}+` : from === to ? a + a : `${a}${a}-${b}${b}`);
  }
  for (const suffix of ['s', 'o']) {
    for (let h = 0; h < 12; h++) {
      const high = RANK_ORDER[h];
      const lows = [];
      for (let l = h + 1; l < 13; l++) if (set.has(high + RANK_ORDER[l] + suffix)) lows.push(l);
      for (const [from, to] of runs(lows)) {
        const top = high + RANK_ORDER[from] + suffix;
        const bottom = high + RANK_ORDER[to] + suffix;
        parts.push(from === h + 1 && to > from ? `${bottom}+` : from === to ? top : `${top}-${bottom}`);
      }
    }
  }
  return parts.join(', ');
}

function cellFrequencies(cell = {}) {
  const result = {};
  let used = 0;
  for (const { id } of rangeActions) {
    result[id] = Math.max(0, Math.min(100, Number(cell[id]) || 0));
    used += result[id];
  }
  result.fold = Math.max(0, 100 - used);
  return result;
}

function isConfigured(map) {
  return Boolean(map) && Object.values(map).some(cell => rangeActions.some(({ id }) => cell?.[id] > 0));
}

function rangeStats(map = {}) {
  const combos = { raise: 0, allin: 0, limp: 0, fold: 0 };
  for (const hand of allHands) {
    const freq = cellFrequencies(map[hand]);
    for (const key of Object.keys(combos)) combos[key] += comboCount(hand) * freq[key] / 100;
  }
  const percent = Object.fromEntries(Object.entries(combos).map(([key, value]) => [key, 100 * value / 1326]));
  return { combos, percent, playing: 100 - percent.fold };
}

function chartToMap({ full, mixed = {}, action = 'raise' }) {
  const map = Object.fromEntries(parseRange(full).map(hand => [hand, { [action]: 100 }]));
  for (const [hand, value] of Object.entries(mixed)) map[hand] = typeof value === 'object' ? { ...value } : { [action]: value };
  return map;
}

// Versão 3: Early trocado pelo Plano de jogo SNG. Um Early salvo antes disso (Desafio 2K) é descartado.
// Versão 4: push/fold só com os gráficos do PDF. Saem as cópias antigas em UTG1 e HJ, entra o SB.
const rangeConfigVersion = 4;
const retiredPushCharts = { UTG1: pushUTG, HJ: pushMP };
const sameRange = (a, b) => allHands.every(hand => rangeActions.every(({ id }) => cellFrequencies(a[hand])[id] === cellFrequencies(b[hand])[id]));

function defaultRangeConfig(format = currentFormat()) {
  const bands = Object.fromEntries(stackBands.map(band => [band.id, {}]));
  for (const [bandId, charts] of Object.entries(defaultCharts[format] ?? {})) {
    for (const [position, chart] of Object.entries(charts)) bands[bandId][position] = chartToMap(chart);
  }
  return { version: rangeConfigVersion, format, bands };
}

function defaultRangeFor(bandId, position, format = currentFormat()) {
  return structuredClone(defaultRangeConfig(format).bands[bandId]?.[position] ?? {});
}

function sanitizeRangeConfig(raw, format = currentFormat()) {
  const config = defaultRangeConfig(format);
  if (!raw || typeof raw !== 'object' || !raw.bands) return config;
  for (const band of stackBands) {
    const source = raw.bands[band.id];
    if (!source || typeof source !== 'object') continue;
    if (band.id === 'early' && !(raw.version >= 3)) continue;
    // Posição que nunca foi salva fica com o padrão; uma posição limpa ({}) continua vazia.
    for (const position of rfiPositions) {
      const map = source[position];
      if (!map || typeof map !== 'object') continue;
      const clean = {};
      for (const hand of allHands) {
        const freq = cellFrequencies(map[hand]);
        const cell = {};
        for (const { id } of rangeActions) if (freq[id] > 0) cell[id] = freq[id];
        if (Object.keys(cell).length) clean[hand] = cell;
      }
      if (band.id === 'pushfold' && !(raw.version >= 4)) {
        const retired = retiredPushCharts[position];
        // Só descarta a cópia antiga intacta; o que você editou continua valendo.
        if (retired && sameRange(clean, chartToMap(retired))) continue;
        if (position === 'SB' && !isConfigured(clean)) continue;
      }
      config.bands[band.id][position] = clean;
    }
  }
  return config;
}

function loadRangeConfig(format = currentFormat()) {
  try {
    const saved = localStorage.getItem(rangeStorageKeyFor(format));
    if (saved) return sanitizeRangeConfig(JSON.parse(saved), format);
  } catch {
    // Armazenamento indisponível ou corrompido: usa o padrão do PDF.
  }
  return defaultRangeConfig(format);
}

function saveRangeConfig(config, format = config.format ?? currentFormat()) {
  try {
    localStorage.setItem(rangeStorageKeyFor(format), JSON.stringify({ ...config, format }));
    return true;
  } catch {
    return false;
  }
}

function cellBackground(cell) {
  const freq = cellFrequencies(cell);
  const stops = [];
  let at = 0;
  for (const { id, color } of rangeActions) {
    if (!freq[id]) continue;
    stops.push(`${color} ${at}% ${at + freq[id]}%`);
    at += freq[id];
  }
  if (at < 100) stops.push(`${foldColor} ${at}% 100%`);
  return `linear-gradient(to right, ${stops.join(', ')})`;
}

function describeCell(hand, cell, labels = {}) {
  const freq = cellFrequencies(cell);
  const parts = rangeActions.filter(({ id }) => freq[id]).map(({ id, label }) => `${labels[id] ?? label} ${freq[id]}%`);
  if (freq.fold) parts.push(`Fold ${freq.fold}%`);
  return `${hand}: ${parts.join(', ')}`;
}

// Desenha a tabela 13x13. Retorna a função que atualiza as cores.
function renderRangeGrid(container, getMap, { highlight, interactive = false, labels } = {}) {
  container.classList.add('range-grid');
  container.replaceChildren();
  const cells = allHands.map(hand => {
    const cell = document.createElement(interactive ? 'button' : 'span');
    cell.className = 'range-cell';
    cell.dataset.hand = hand;
    cell.textContent = hand;
    if (interactive) cell.type = 'button';
    else cell.setAttribute('role', 'img');
    if (hand === highlight) cell.classList.add('range-cell-hero');
    container.append(cell);
    return cell;
  });
  const update = () => {
    const map = getMap();
    for (const cell of cells) {
      const data = map[cell.dataset.hand];
      cell.style.background = cellBackground(data);
      cell.setAttribute('aria-label', describeCell(cell.dataset.hand, data, labels));
      cell.title = describeCell(cell.dataset.hand, data, labels);
    }
  };
  update();
  return update;
}
