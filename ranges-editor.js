const $ = selector => document.querySelector(selector);
let format = currentFormat();
let config = loadRangeConfig(format);
let bandId = stackBands[0].id;
let position = 'UTG';
let brush = 'raise';
let frequency = 100;
let painting = false;
let lastPainted = null;

// Posições da mesa da fase, mais as que já tinham range pintado (continuam salvas e podem ser copiadas).
const shownPositions = (id = bandId) => rfiPositions.filter(pos =>
  stackBands.find(band => band.id === id).seats.includes(pos) || isConfigured(config.bands[id][pos]));
const currentMap = () => config.bands[bandId][position] ?? {};

function setStatus(text, error = false) {
  $('#status').textContent = text;
  $('#status').classList.toggle('error', error);
}

function persist() {
  if (!saveRangeConfig(config, format)) setStatus('Não foi possível salvar neste navegador. Exporte um arquivo para não perder.', true);
}

function tabButton(label, pressed, onClick, configured) {
  const button = document.createElement('button');
  button.textContent = label;
  button.setAttribute('aria-pressed', String(pressed));
  if (configured) button.classList.add('configured');
  button.addEventListener('click', onClick);
  return button;
}

function renderTabs() {
  $('#formats').replaceChildren(...formats.map(item => tabButton(item.label, item.id === format, () => {
    format = item.id;
    setCurrentFormat(format);
    config = loadRangeConfig(format);
    refresh();
  })));
  $('#bands').replaceChildren(...stackBands.map(band => tabButton(bandLabel(band, format), band.id === bandId, () => {
    bandId = band.id;
    if (!shownPositions().includes(position)) position = shownPositions()[0];
    refresh();
  }, rfiPositions.some(pos => isConfigured(config.bands[band.id][pos])))));
  $('#positions').replaceChildren(...shownPositions().map(pos => tabButton(pos, pos === position, () => {
    position = pos;
    refresh();
  }, isConfigured(config.bands[bandId][pos]))));
  const isLesson = JSON.stringify(currentMap()) === JSON.stringify(defaultRangeFor(bandId, position, format));
  const hasLesson = isConfigured(defaultRangeFor(bandId, position, format));
  const seated = stackBands.find(band => band.id === bandId).seats.includes(position);
  $('#note').textContent = !seated
    ? `${position} não existe na mesa desta fase, então não entra no treino. Seu range continua salvo: use "Copiar para" se quiser aproveitá-lo.`
    : hasLesson
    ? (isLesson ? sourceNote(format, bandId, position) : 'Range editado por você. O padrão do PDF pode ser restaurado nas ferramentas.')
    : sourceNote(format, bandId, position) + (isConfigured(currentMap()) ? '' : ' Enquanto estiver vazio, o treino não sorteia este cenário.');
  $('#restore').disabled = !hasLesson;
  $('#copyTarget').replaceChildren(...stackBands.flatMap(band => rfiPositions.filter(pos => band.seats.includes(pos)).map(pos => {
    const option = document.createElement('option');
    option.value = `${band.id}|${pos}`;
    option.textContent = `${band.label} · ${pos}`;
    option.disabled = band.id === bandId && pos === position;
    return option;
  })));
  const next = [...$('#copyTarget').options].find(option => !option.disabled);
  if (next) next.selected = true;
}

function renderBrushes() {
  const all = [...rangeActions, { id: 'fold', label: 'Fold', color: foldColor }];
  $('#brushes').replaceChildren(...all.map(action => {
    const button = document.createElement('button');
    const swatch = document.createElement('i');
    swatch.style.background = action.color;
    button.append(swatch, action.label);
    button.setAttribute('aria-pressed', String(brush === action.id));
    button.addEventListener('click', () => {
      brush = action.id;
      renderBrushes();
    });
    return button;
  }));
  $('#freqs').replaceChildren(...[100, 75, 50, 25].map(value => {
    const button = document.createElement('button');
    button.textContent = `${value}%`;
    button.disabled = brush === 'fold';
    button.setAttribute('aria-pressed', String(frequency === value && brush !== 'fold'));
    button.addEventListener('click', () => {
      frequency = value;
      renderBrushes();
    });
    return button;
  }));
  $('#legend').replaceChildren(...all.map(action => {
    const item = document.createElement('span');
    const swatch = document.createElement('i');
    swatch.style.background = action.color;
    item.append(swatch, action.label);
    return item;
  }));
}

function renderStats() {
  const stats = rangeStats(currentMap());
  const rows = [...rangeActions, { id: 'fold', label: 'Fold' }].map(({ id, label }) =>
    [label, `${stats.percent[id].toFixed(1)}% · ${Math.round(stats.combos[id])} combos`]);
  rows.push(['Joga (não fold)', `${stats.playing.toFixed(1)}%`]);
  $('#stats').replaceChildren(...rows.map(([label, value], index) => {
    const tr = document.createElement('tr');
    if (index === rows.length - 1) tr.className = 'total';
    for (const text of [label, value]) {
      const td = document.createElement('td');
      td.textContent = text;
      tr.append(td);
    }
    return tr;
  }));
  const map = currentMap();
  const lines = rangeActions.map(({ id, label }) => {
    const full = allHands.filter(hand => cellFrequencies(map[hand])[id] === 100);
    const mixed = allHands.filter(hand => {
      const value = cellFrequencies(map[hand])[id];
      return value > 0 && value < 100;
    }).map(hand => `${hand} (${cellFrequencies(map[hand])[id]}%)`);
    const text = [formatRange(full), ...mixed].filter(Boolean).join(', ');
    return text ? [label, text] : null;
  }).filter(Boolean);
  $('#notation').replaceChildren(...lines.flatMap(([label, text]) => {
    const b = document.createElement('b');
    b.textContent = `${label}: `;
    return [b, text, document.createElement('br')];
  }));
}

let updateGrid = () => {};
function refresh() {
  renderTabs();
  updateGrid = renderRangeGrid($('#grid'), currentMap, { interactive: true });
  renderStats();
}

function paint(hand) {
  if (!hand || hand === lastPainted) return;
  lastPainted = hand;
  const map = config.bands[bandId][position] ??= {};
  if (brush === 'fold') delete map[hand];
  else map[hand] = { [brush]: frequency };
  updateGrid();
}

function finishPaint() {
  if (!painting) return;
  painting = false;
  lastPainted = null;
  lastPoint = null;
  persist();
  renderTabs();
  renderStats();
}

const handFromPoint = (x, y) => document.elementFromPoint(x, y)?.closest?.('.range-cell')?.dataset.hand;
let lastPoint = null;
$('#grid').addEventListener('pointerdown', event => {
  const hand = event.target.closest('.range-cell')?.dataset.hand;
  if (!hand || event.button > 0) return;
  event.preventDefault();
  painting = true;
  lastPoint = { x: event.clientX, y: event.clientY };
  paint(hand);
});
window.addEventListener('pointermove', event => {
  if (!painting) return;
  // Pinta também as células entre dois eventos, para arrastos rápidos não pularem mãos.
  const from = lastPoint ?? { x: event.clientX, y: event.clientY };
  const steps = Math.max(1, Math.ceil(Math.hypot(event.clientX - from.x, event.clientY - from.y) / 6));
  for (let step = 1; step <= steps; step++) {
    paint(handFromPoint(from.x + (event.clientX - from.x) * step / steps, from.y + (event.clientY - from.y) * step / steps));
  }
  lastPoint = { x: event.clientX, y: event.clientY };
});
window.addEventListener('pointerup', finishPaint);
window.addEventListener('pointercancel', finishPaint);
// Teclado: Enter ou espaço pinta a célula focada.
$('#grid').addEventListener('click', event => {
  if (event.detail !== 0) return;
  const hand = event.target.closest('.range-cell')?.dataset.hand;
  if (!hand) return;
  painting = true;
  paint(hand);
  finishPaint();
});

$('#applyText').addEventListener('click', () => {
  try {
    const hands = parseRange($('#rangeText').value);
    if (!hands.length) return setStatus('Digite ao menos uma mão.', true);
    painting = true;
    for (const hand of hands) {
      lastPainted = null;
      paint(hand);
    }
    finishPaint();
    setStatus(`${hands.length} mãos pintadas como ${brush === 'fold' ? 'Fold' : `${rangeActions.find(a => a.id === brush).label} ${frequency}%`}.`);
  } catch (error) {
    setStatus(error.message, true);
  }
});

$('#clear').addEventListener('click', () => {
  config.bands[bandId][position] = {};
  persist();
  refresh();
  setStatus(`${position} (${bandLabel(stackBands.find(b => b.id === bandId), format)}) limpo.`);
});

$('#restore').addEventListener('click', () => {
  config.bands[bandId][position] = defaultRangeFor(bandId, position, format);
  persist();
  refresh();
  setStatus('Padrão do PDF restaurado para esta posição.');
});

$('#copy').addEventListener('click', () => {
  const [targetBand, targetPosition] = $('#copyTarget').value.split('|');
  config.bands[targetBand][targetPosition] = structuredClone(currentMap());
  persist();
  refresh();
  setStatus(`Copiado para ${targetPosition} · ${stackBands.find(b => b.id === targetBand).label}.`);
});

let restoreAllArmed = null;
$('#restoreAll').addEventListener('click', event => {
  if (!restoreAllArmed) {
    event.currentTarget.textContent = 'Clique de novo para confirmar (apaga suas edições)';
    restoreAllArmed = setTimeout(() => {
      restoreAllArmed = null;
      $('#restoreAll').textContent = 'Restaurar este formato para o padrão do PDF';
    }, 4000);
    return;
  }
  clearTimeout(restoreAllArmed);
  restoreAllArmed = null;
  event.currentTarget.textContent = 'Restaurar este formato para o padrão do PDF';
  config = defaultRangeConfig(format);
  persist();
  refresh();
  setStatus('Todos os ranges deste formato voltaram ao padrão do PDF.');
});

$('#export').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `ranges-poker-de-estudo-${format}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  setStatus('Arquivo exportado.');
});

$('#import').addEventListener('click', () => $('#importFile').click());
$('#importFile').addEventListener('change', async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  try {
    const raw = JSON.parse(await file.text());
    if (!raw?.bands) throw new Error('O arquivo não contém ranges deste app.');
    config = sanitizeRangeConfig(raw, format);
    persist();
    refresh();
    setStatus(`Ranges importados de ${file.name} para o ${formats.find(item => item.id === format).label}.`);
  } catch (error) {
    setStatus(`Não foi possível importar: ${error.message}`, true);
  }
});

renderBrushes();
refresh();
