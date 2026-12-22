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
    { family:'Isolamento', position:'CO', prior:'limp', min:20, max:40, hands:['AJs'], actions:['raise'], why:'Não temos limp na estratégia: puna o limp com um raise. Use o range que você abriria da posição do limper (HJ), que tem AJs. Size com 20–40 BB: 2,5 BB + 1 BB por limper.' },
    { family:'Isolamento', position:'BTN', prior:'limp', min:30, max:45, hands:['66'], actions:['raise'], why:'Contra limp é raise ou fold, nunca limp atrás (só o SB pode). 66 está no range de abertura do UTG, o primeiro limper, então puna com raise: 3 BB + 1 BB por limper com 40 BB+.' },
    { family:'Isolamento', position:'BB', prior:'limp', min:20, max:35, hands:['Q8o'], actions:['check'], why:'Q8o não está no range de abertura do CO (o limper), então não dá para punir com raise. No BB o check é de graça: veja o flop sem colocar mais fichas.' },
    { family:'Push/fold', position:'BTN', prior:'fold', min:5, max:10, hands:['A8s'], actions:['shove'], why:'Com 10 BB ou menos a estratégia é só all-in ou fold. A8s está no range de all-in do BTN com 10 BB.' },
    { family:'Push/fold', position:'CO', prior:'fold', min:5, max:10, hands:['J3o'], actions:['fold'], why:'J3o fica fora do range de all-in do CO com 10 BB. Ainda há três jogadores para agir.' },
    { family:'Push/fold', position:'BB', opponent:'SB', prior:'shove', min:5, max:10, hands:['AQo'], actions:['call'], why:'Com stacks curtos o SB vai all-in com um range muito amplo (às vezes 100% das mãos). AQo tem força de sobra para pagar.' },
    { family:'Push/fold', position:'BB', opponent:'BTN', prior:'shove', min:5, max:10, hands:['K6o'], actions:['fold'], why:'O all-in do BTN com 10 BB é mais seletivo (cerca de 38% das mãos). K6o fica dominado com frequência e não tem fold equity ao pagar.' },
    { family:'Push/fold', position:'BTN', opponent:'CO', prior:'raise', min:5, max:10, hands:['JJ'], actions:['shove'], why:'Com 20 BB ou menos, se o CO ou o BTN abre e você está no BTN, SB ou BB, faça resteal (all-in) com todos os pares, broadways naipadas e ases naipados. JJ é all-in.' },
    { family:'C-bet', position:'BTN', prior:'raise-call', min:20, max:45, hands:['QJs','AA','87s','A4s'], actions:['bet-33'], why:'Em posição, você abriu e só o BB pagou: c-bet em 100% das vezes com 33% do pote, com qualquer mão e em todos os boards. Não dê check.' },
    { family:'C-bet', position:'CO', prior:'raise-call', min:20, max:45, hands:['AKo'], actions:['bet-33'], why:'Mesmo em board molhado, em posição contra o BB a regra é c-bet de 33% com todo o range. No turn, ataque de novo (66%) quando a carta for boa para o seu range.' },
    { family:'C-bet', position:'HJ', prior:'raise-call', min:20, max:45, hands:['88'], actions:['bet-33'], why:'Com trinca você usa os mesmos 33% dos blefes. Assim o vilão não sabe quando você está forte.' },
  ],
};
