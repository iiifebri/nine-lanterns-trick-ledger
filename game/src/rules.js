// Trick-taking rules: deck, deal, legal plays, trick winner, combos, match end
(function () {
  var cfg = NL.config;

  function makeCard(suit, value, suffix) {
    return {
      id: suit + '-' + value + (suffix ? '-' + suffix : ''),
      suit: suit,
      value: value,
      effSuit: null
    };
  }

  function buildDeck() {
    var deck = [];
    cfg.suits.forEach(function (suit) {
      for (var v = 1; v <= 9; v++) deck.push(makeCard(suit, v));
    });
    return deck;
  }

  // Display order: Ember, Tide, Grove, wild last; value descending in suit.
  function sortHand(hand) {
    var order = { ember: 0, tide: 1, grove: 2, wild: 3 };
    return hand.slice().sort(function (a, b) {
      if (order[a.suit] !== order[b.suit]) return order[a.suit] - order[b.suit];
      return b.value - a.value;
    });
  }

  // 27-card deck: 9 each, 9 burned unseen, then wilds join per escalation.
  function deal(rng, wildsEach) {
    var deck = NL.random.shuffle(buildDeck(), rng);
    var you = deck.slice(0, 9);
    var keeper = deck.slice(9, 18);
    for (var i = 0; i < wildsEach; i++) {
      you.push(makeCard('wild', cfg.wildValue, 'you' + (i + 1)));
      keeper.push(makeCard('wild', cfg.wildValue, 'keeper' + (i + 1)));
    }
    return { you: sortHand(you), keeper: sortHand(keeper) };
  }

  function hasSuit(hand, suit) {
    return hand.some(function (c) { return c.suit === suit; });
  }

  // Follower must follow the led suit when able. Wild is always legal.
  function isLegal(card, hand, ledSuit) {
    if (!ledSuit) return true;
    if (card.suit === 'wild') return true;
    if (card.suit === ledSuit) return true;
    return !hasSuit(hand, ledSuit);
  }

  function legalIndexes(hand, ledSuit) {
    var out = [];
    hand.forEach(function (card, i) {
      if (isLegal(card, hand, ledSuit)) out.push(i);
    });
    return out;
  }

  function effSuitOf(played) {
    return played.effSuit || played.suit;
  }

  // Strength class: trump beats led suit beats off suit. Value breaks ties
  // inside a class; an exact tie goes to the leader (handled by caller).
  function strength(played, trump, ledSuit) {
    var eff = effSuitOf(played);
    if (eff === trump) return 2;
    if (eff === ledSuit) return 1;
    return 0;
  }

  function followerWins(leaderCard, followerCard, trump) {
    var ledSuit = effSuitOf(leaderCard);
    var ls = strength(leaderCard, trump, ledSuit);
    var fs = strength(followerCard, trump, ledSuit);
    if (fs !== ls) return fs > ls;
    return followerCard.value > leaderCard.value;
  }

  // Would this candidate, played as follower, take the trick?
  function beatsLed(candidate, effSuit, ledCard, trump) {
    var probe = { suit: candidate.suit, value: candidate.value, effSuit: effSuit };
    return followerWins(ledCard, probe, trump);
  }

  // Combo bonuses for one resolved trick. Returns [{label, points, banner}].
  function combosFor(opts) {
    var out = [];
    if (opts.streakCount > 0 && opts.streakCount % 3 === 0) {
      out.push({
        label: 'streak',
        points: opts.streakBonus,
        banner: '+' + opts.streakBonus + ' LANTERN STREAK'
      });
    }
    if (opts.winnerCard.suit !== 'wild' && opts.winnerCard.value === 1 &&
        opts.loserCard.value === 9) {
      out.push({
        label: 'underdog',
        points: cfg.underdogBonus,
        banner: '+' + cfg.underdogBonus + ' UNDERDOG'
      });
    }
    if (opts.isLastTrick && effSuitOf(opts.winnerCard) === opts.trump) {
      out.push({
        label: 'last lantern',
        points: cfg.lastLanternBonus,
        banner: '+' + cfg.lastLanternBonus + ' LAST LANTERN'
      });
    }
    return out;
  }

  function scoreHand(tricks, bid, exactBonus, comboPoints) {
    var trickPoints = tricks * cfg.trickPoints;
    var exact = tricks === bid ? exactBonus : 0;
    return {
      trickPoints: trickPoints,
      exactPoints: exact,
      comboPoints: comboPoints,
      total: trickPoints + exact + comboPoints
    };
  }

  // Match end, checked at hand end: first to 60 and ahead wins; both past
  // 60 the higher ledger wins; a tie at or past 60, or after hand 8,
  // plays deciding hands. Returns 'you', 'keeper', or null to play on.
  function matchWinner(totals, handNo) {
    var you = totals.you;
    var keeper = totals.keeper;
    if (you === keeper) return null;
    if (Math.max(you, keeper) >= cfg.targetScore) return you > keeper ? 'you' : 'keeper';
    if (handNo >= cfg.maxHands) return you > keeper ? 'you' : 'keeper';
    return null;
  }

  NL.rules = {
    makeCard: makeCard,
    buildDeck: buildDeck,
    sortHand: sortHand,
    deal: deal,
    hasSuit: hasSuit,
    isLegal: isLegal,
    legalIndexes: legalIndexes,
    effSuitOf: effSuitOf,
    followerWins: followerWins,
    beatsLed: beatsLed,
    combosFor: combosFor,
    scoreHand: scoreHand,
    matchWinner: matchWinner
  };
})();
