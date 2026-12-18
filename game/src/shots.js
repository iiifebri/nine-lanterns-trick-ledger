// Deterministic shot staging: frozen cover, title, win and loss states
(function () {
  var rules = NL.rules;

  function card(suit, value, suffix) {
    return rules.makeCard(suit, value, suffix);
  }

  function row(hand, trump, youBid, youTook, youPts, keeperBid, keeperTook,
               keeperPts, runYou, runKeeper) {
    return {
      hand: hand, trump: trump,
      youBid: youBid, youTook: youTook, youPts: youPts,
      keeperBid: keeperBid, keeperTook: keeperTook, keeperPts: keeperPts,
      runYou: runYou, runKeeper: runKeeper
    };
  }

  function parseQuery() {
    var params = new URLSearchParams(window.location.search);
    var seed = parseInt(params.get('seed') || '7', 10);
    return { shot: params.get('shot'), seed: isNaN(seed) ? 7 : seed };
  }

  // Hand 3, trick 6: Keeper led Grove 8, Grove 9 previewed, streak banner lit.
  function coverState(seed) {
    var s = NL.main.freshState(seed);
    s.shot = 'cover';
    s.screen = 'play';
    s.handNo = 3;
    s.trump = 'tide';
    s.handSize = 10;
    s.exactBonus = 12;
    s.streakBonus = 9;
    s.tier = 'Sharp';
    s.bids = { you: 4, keeper: 5 };
    s.keeperBidRevealed = true;
    s.tricks = { you: 3, keeper: 2 };
    s.streak = { you: 3, keeper: 0 };
    s.bonuses = { you: [{ label: 'streak', points: 9 }], keeper: [] };
    s.comboPts = { you: 9, keeper: 0 };
    s.trickNo = 6;
    s.turn = 'you';
    var led = card('grove', 8);
    led.effSuit = 'grove';
    s.trick = { leader: 'keeper', you: null, keeper: led };
    s.playerHand = [
      card('ember', 6), card('grove', 3), card('grove', 9),
      card('tide', 7), card('wild', 5, 'cover')
    ];
    s.keeperHand = [card('ember', 2), card('tide', 4), card('grove', 5), card('ember', 8)];
    s.keeperStart = s.keeperHand.slice();
    s.focusIndex = 2;
    s.hoverIndex = 2;
    s.banner = '+9 LANTERN STREAK';
    s.reaction = 'Three in a row. The lanterns notice.';
    s.reason = 'Must follow Grove';
    s.ledger.rows = [
      row(1, 'grove', 4, 4, 18, 4, 5, 10, 18, 10),
      row(2, 'ember', 6, 5, 16, 5, 5, 20, 34, 30)
    ];
    s.ledger.totals = { you: 34, keeper: 30 };
    return s;
  }

  function winState(seed) {
    var s = NL.main.freshState(seed);
    s.shot = 'win';
    s.screen = 'win';
    s.handNo = 4;
    s.trump = 'grove';
    s.handSize = 11;
    s.exactBonus = 15;
    s.streakBonus = 9;
    s.tier = 'Expert';
    s.ledger.rows = [
      row(1, 'grove', 4, 4, 18, 4, 5, 10, 18, 10),
      row(2, 'ember', 6, 5, 16, 5, 5, 20, 34, 30),
      row(3, 'tide', 5, 4, 17, 5, 6, 12, 51, 42),
      row(4, 'grove', 6, 5, 19, 5, 6, 21, 70, 63)
    ];
    s.ledger.totals = { you: 70, keeper: 63 };
    s.endSub = 'Match won 70 to 63 in 4 hands. Both passed 60; higher ledger wins.';
    s.keeperFinal = [
      card('ember', 9), card('ember', 6), card('ember', 2),
      card('tide', 8), card('tide', 5), card('tide', 3),
      card('grove', 9), card('grove', 7), card('grove', 4),
      card('wild', 5, 'a'), card('wild', 5, 'b')
    ];
    s.keeperStart = s.keeperFinal.slice();
    return s;
  }

  function lossState(seed) {
    var s = NL.main.freshState(seed);
    s.shot = 'loss';
    s.screen = 'loss';
    s.handNo = 4;
    s.trump = 'grove';
    s.handSize = 11;
    s.exactBonus = 15;
    s.streakBonus = 9;
    s.tier = 'Expert';
    s.ledger.rows = [
      row(1, 'grove', 4, 3, 6, 5, 6, 12, 6, 12),
      row(2, 'ember', 5, 5, 20, 4, 5, 16, 26, 28),
      row(3, 'tide', 4, 5, 19, 5, 5, 22, 45, 50),
      row(4, 'grove', 5, 4, 8, 6, 7, 29, 53, 79)
    ];
    s.ledger.totals = { you: 53, keeper: 79 };
    s.endSub = 'Match lost 53 to 79 in 4 hands. The lanterns dim, for now.';
    s.keeperFinal = [
      card('ember', 8), card('ember', 4),
      card('tide', 9), card('tide', 6), card('tide', 2),
      card('grove', 8), card('grove', 5), card('grove', 3), card('grove', 1),
      card('wild', 5, 'a'), card('wild', 5, 'b')
    ];
    s.keeperStart = s.keeperFinal.slice();
    return s;
  }

  function apply(name, seed) {
    if (name === 'cover') return coverState(seed);
    if (name === 'win') return winState(seed);
    if (name === 'loss') return lossState(seed);
    if (name === 'title') {
      var s = NL.main.freshState(seed);
      s.shot = 'title';
      s.screen = 'title';
      return s;
    }
    return null;
  }

  NL.shots = { parseQuery: parseQuery, apply: apply };
})();
