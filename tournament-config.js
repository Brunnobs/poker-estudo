// Gabarito didático das etapas com cenários fixos (Isolamento, Push/fold e C-bet).
// Fonte: Reg Life · Plano de jogo SNG. A etapa RFI usa os ranges da tela "Ranges pré-flop" (ranges.js).
// s = mesmo naipe, o = naipes diferentes. min/max em BB, inclusive.
// Múltiplas ações são aceitas. Frequências podem ser informadas em mix.
// Condições opcionais da C-bet (texture, profile, inPosition) só são checadas quando presentes.
const tournamentConfig = {
  unlockPoints: 5,
  // Raise do vilão (push/fold) e do herói (c-bet) nos cenários fixos: todos têm 40 BB ou menos, então o open é de 2 BB.
  exampleRaiseBB: 2,
  flopOpponentRanges: {
    BB: 'Range de defesa amplo contra o raise de 2 BB: o BB não folda mãos naipadas, além de pares, ases, broadways e conectores.',
  },
  sizes: {
    // O open da etapa RFI segue openSizeBB (ranges.js): 3 / 2,5 / 2 BB conforme o stack.
    // Isolamento contra limpers: 3 BB (40 BB+), 2,5 BB (20–40 BB) ou 2 BB (10–20 BB), mais 1 BB por limper.
    isolation: [{ min: 40, bb: 3 }, { min: 20, bb: 2.5 }, { min: 0, bb: 2 }],
    perLimper: 1,
    // C-bet de 33% do pote contra o BB. Os outros tamanhos são distratores.
    flop: [25, 33, 50, 75],
  },
  ranges: [
    { family:'Isolamento', position:'CO', prior:'limp', min:20, max:39, hands:['AJs'], actions:['raise'], page:'7 e 8', why:'Vilão deu limp do HJ e você está no CO: puna com raise usando o range que você abriria do HJ. AJs está nele. Tamanho com 20–40 BB: 2,5 BB + 1 BB por limp.' },
    { family:'Isolamento', position:'BTN', prior:'limp', min:40, max:45, hands:['66'], actions:['raise'], page:'7 e 8', why:'Vilão deu limp do MP e você está no BTN: puna com o range que você abriria do MP. 66 está nele (gráfico da p. 3). Tamanho com 40 BB+: 3 BB + 1 BB por limp.' },
    { family:'Push/fold', position:'BTN', prior:'fold', min:10, max:10, hands:['A8s'], actions:['shove'], page:'11 e 13', why:'Com 10 BB a estratégia é all-in ou fold. A8s está no range de all-in do BTN.' },
    { family:'Push/fold', position:'CO', prior:'fold', min:10, max:10, hands:['J3o'], actions:['fold'], page:'11 e 12', why:'Com 10 BB a estratégia é all-in ou fold. J3o está fora do range de all-in do CO.' },
    { family:'Push/fold', position:'BTN', opponent:'CO', prior:'raise', min:10, max:10, hands:['JJ'], actions:['shove'], page:'14', why:'Com 20 BB ou menos, se o CO ou o BTN abriu e você está no BTN, SB ou BB, faça resteal (all-in) com todos os pares, broadways naipadas e ases naipados.' },
    { family:'C-bet', position:'BTN', prior:'raise-call', min:20, max:45, hands:['QJs','AA','87s','A4s'], actions:['bet-33'], page:'13', why:'Em posição, você abriu e só o BB pagou: c-bet 100% das vezes com 33% do pote, com qualquer mão e em todos os boards. Não dê check.' },
    { family:'C-bet', position:'CO', prior:'raise-call', min:20, max:45, hands:['AKo'], actions:['bet-33'], page:'13', why:'Em posição, você abriu e só o BB pagou: c-bet 100% das vezes com 33% do pote, com qualquer mão e em todos os boards. Não dê check.' },
    { family:'C-bet', position:'HJ', prior:'raise-call', min:20, max:45, hands:['88'], actions:['bet-33'], page:'13', why:'Em posição, você abriu e só o BB pagou: c-bet 100% das vezes com 33% do pote, com qualquer mão e em todos os boards. Não dê check.' },
  ],
};
