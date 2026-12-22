const categories = [
  ['Carta alta', 'A carta mais alta quando nenhuma combinação se forma.'],
  ['Um par', 'Duas cartas do mesmo valor.'],
  ['Dois pares', 'Duas duplas de valores diferentes.'],
  ['Trinca', 'Três cartas do mesmo valor.'],
  ['Sequência', 'Cinco valores consecutivos. O ás pode vir antes do 2 ou depois do rei.'],
  ['Flush', 'Cinco cartas do mesmo naipe.'],
  ['Full house', 'Uma trinca e um par.'],
  ['Quadra', 'Quatro cartas do mesmo valor.'],
  ['Straight flush', 'Cinco valores consecutivos do mesmo naipe. De 10 a ás, chama-se royal flush.'],
];

function scoreFive(cards) {
  const counts = new Map();
  for (const { rank } of cards) counts.set(rank, (counts.get(rank) ?? 0) + 1);
  const ranks = [...counts.keys()].sort((a, b) => b - a);
  const groups = [...ranks].sort((a, b) => counts.get(b) - counts.get(a));
  const first = counts.get(groups[0]);
  const second = counts.get(groups[1]);
  const flush = cards.every(card => card.suit === cards[0].suit);
  let straight = 0;
  if (ranks.length === 5 && ranks[0] - ranks[4] === 4) straight = ranks[0];
  if (ranks.join(',') === '14,5,4,3,2') straight = 5;

  if (flush && straight) return [8, straight];
  if (first === 4) return [7, ...groups];
  if (first === 3 && second === 2) return [6, ...groups];
  if (flush) return [5, ...ranks];
  if (straight) return [4, straight];
  if (first === 3) return [3, ...groups];
  if (first === 2 && second === 2) return [2, ...groups];
  if (first === 2) return [1, ...groups];
  return [0, ...ranks];
}

function compareScores(left, right) {
  for (let index = 0; index < left.length; index++) {
    if (left[index] !== right[index]) return left[index] - right[index];
  }
  return 0;
}

function bestHand(cards) {
  let best;
  for (let first = 0; first < cards.length - 1; first++) {
    for (let second = first + 1; second < cards.length; second++) {
      const five = cards.filter((_, index) => index !== first && index !== second);
      const score = scoreFive(five);
      if (!best || compareScores(score, best.score) > 0) best = { cards: five, score };
    }
  }
  return best;
}

function shuffleDeck() {
  const deck = [];
  for (const suit of ['♠', '♥', '♦', '♣']) {
    for (let rank = 2; rank <= 14; rank++) deck.push({ rank, suit });
  }
  for (let index = deck.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [deck[index], deck[other]] = [deck[other], deck[index]];
  }
  return deck;
}

function deal() {
  return shuffleDeck().slice(0, 7);
}
