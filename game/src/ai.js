// Keeper AI: expected-tricks bidding, tiered play decisions, reactions
(function () {
  var cfg = NL.config;
  var rules = NL.rules;

  // Expected tricks: trump strength, top non-trump cards, wilds at 0.65.
  function estimate(hand, trump) {
    var total = 0;
    var bySuit = { ember: [], tide: [], grove: [] };
    hand.forEach(function (card) {
      if (card.suit === 'wild') total += 0.65;
      else if (card.suit === trump) total += 0.35 + 0.07 * card.value;
      else bySuit[card.suit].push(card.value);
    });
    cfg.suits.forEach(function (suit) {
      if (suit === trump) return;
      var values = bySuit[suit].sort(function (a, b) { return b - a; });
      values.forEach(function (v, i) {
        total += i < 3 ? 0.05 + 0.055 * v : 0.05;
      });
    });
    return total;
  }

  function bid(hand, trump, tier) {
    var e = estimate(hand, trump);
    if (tier === 'Simple') e = e * 0.85;
    return Math.max(0, Math.min(hand.length, Math.round(e)));
  }

  // Every legal play the Keeper could make, wilds expanded by declared suit.
  function options(state) {
    var hand = state.keeperHand;
    var ledCard = state.trick.leader === 'you' ? state.trick.you : null;
    var ledSuit = ledCard ? rules.effSuitOf(ledCard) : null;
    var out = [];
    rules.legalIndexes(hand, ledSuit).forEach(function (index) {
      var card = hand[index];
      var effSuits;
      if (card.suit !== 'wild') effSuits = [card.suit];
      else if (ledSuit) {
        effSuits = [ledSuit, state.trump];
        cfg.suits.forEach(function (s) {
          if (s !== ledSuit && s !== state.trump) effSuits.push(s);
        });
        effSuits = effSuits.filter(function (s, i) { return effSuits.indexOf(s) === i; });
      } else effSuits = cfg.suits.slice();
      effSuits.forEach(function (effSuit) {
        out.push({
          index: index, card: card, effSuit: effSuit, value: card.value,
          isWild: card.suit === 'wild', isTrump: effSuit === state.trump,
          wins: ledCard ? rules.beatsLed(card, effSuit, ledCard, state.trump) : null
        });
      });
    });
    // Never spend a wild in the first 3 tricks while a natural card is legal.
    if (state.trickNo <= 3 && out.some(function (o) { return !o.isWild; })) {
      out = out.filter(function (o) { return !o.isWild; });
    }
    return out;
  }

  function byValueAsc(a, b) {
    if (a.value !== b.value) return a.value - b.value;
    return (a.isWild ? 1 : 0) - (b.isWild ? 1 : 0);
  }
  function byValueDesc(a, b) { return byValueAsc(b, a); }
  function lowest(list) { return list.slice().sort(byValueAsc)[0]; }
  function highest(list) { return list.slice().sort(byValueDesc)[0]; }

  // Sharp counting: a non-trump 8 or 9 is a certain winner once every
  // higher card of its suit has been seen on the table.
  function isCertainWinner(state, opt) {
    if (opt.isTrump || opt.isWild || opt.value < 8) return false;
    var seen = state.seen[opt.card.suit] || [];
    for (var v = opt.value + 1; v <= 9; v++) {
      if (seen.indexOf(v) === -1) return false;
    }
    return true;
  }

  function longestSuit(state, excludeTrump) {
    var counts = {};
    state.keeperHand.forEach(function (card) {
      if (card.suit === 'wild') return;
      if (excludeTrump && card.suit === state.trump) return;
      counts[card.suit] = (counts[card.suit] || 0) + 1;
    });
    var best = null;
    cfg.suits.forEach(function (suit) {
      if (counts[suit] && (!best || counts[suit] > counts[best])) best = suit;
    });
    return best;
  }

  function duckChoice(state, opts, ledSuit) {
    var losing = opts.filter(function (o) { return !o.wins; });
    if (!losing.length) return lowest(opts);
    // Prefer dumping off suit, then low led suit, trump last.
    function rank(o) {
      if (o.isTrump) return 2;
      return o.effSuit === ledSuit ? 1 : 0;
    }
    return losing.sort(function (a, b) {
      return rank(a) - rank(b) || byValueAsc(a, b);
    })[0];
  }

  // Expert endgame: cheapest line that keeps the exact bid reachable,
  // combo points break ties.
  function expertChoice(state, opts, need, tricksLeft, ledCard) {
    var best = null;
    var bestScore = -Infinity;
    opts.forEach(function (o) {
      var wins;
      if (ledCard) wins = o.wins;
      else if (isCertainWinner(state, o)) wins = true;
      else {
        var p = o.isTrump ? 0.35 + 0.07 * o.value : 0.05 + 0.055 * o.value;
        wins = p >= 0.6;
      }
      var needAfter = need - (wins ? 1 : 0);
      var score = 0;
      if (needAfter >= 0 && needAfter <= tricksLeft - 1) score += 100;
      if (wins && state.streak.keeper === 2) score += state.streakBonus;
      if (wins && ledCard && !o.isWild && o.value === 1 && ledCard.value === 9) {
        score += cfg.underdogBonus;
      }
      if (wins && tricksLeft === 1 && o.isTrump) score += cfg.lastLanternBonus;
      score -= o.value + (o.isTrump ? 3 : 0) + (o.isWild ? 4 : 0);
      if (score > bestScore) { bestScore = score; best = o; }
    });
    return best;
  }

  function choose(state, rng) {
    var opts = options(state);
    var need = state.bids.keeper - state.tricks.keeper;
    var tricksLeft = state.handSize - state.trickNo + 1;
    var ledCard = state.trick.leader === 'you' ? state.trick.you : null;
    var tier = state.tier;

    if (tier === 'Simple' && rng() < 0.25) {
      return opts[Math.floor(rng() * opts.length)];
    }
    if (tier === 'Expert' && tricksLeft <= 3) {
      return expertChoice(state, opts, need, tricksLeft, ledCard);
    }

    if (ledCard) {
      var ledSuit = rules.effSuitOf(ledCard);
      var winners = opts.filter(function (o) { return o.wins; });
      if (need <= 0) {
        // Bid made: duck, unless the last trick offers Last Lantern.
        if (tricksLeft === 1) {
          var trumps = opts.filter(function (o) { return o.isTrump && o.wins; });
          if (trumps.length && tier !== 'Simple') return lowest(trumps);
        }
        return duckChoice(state, opts, ledSuit);
      }
      if (need >= tricksLeft) {
        return winners.length ? highest(winners) : lowest(opts);
      }
      var cheap = winners.filter(function (o) {
        if (o.isTrump && o.value >= 7) {
          // Sharp and Expert save high trump until late.
          if ((tier === 'Sharp' || tier === 'Expert') &&
              state.trickNo < 7 && need < tricksLeft - 1) return false;
          return false;
        }
        if (!o.isWild && o.value === 9 && ledCard.value < 8) return false;
        return true;
      });
      if (cheap.length) return lowest(cheap);
      if (tier !== 'Simple' && ledCard.value >= 7 && need >= 2) {
        var smallTrumps = opts.filter(function (o) {
          return o.isTrump && o.wins && o.value >= 1 && o.value <= 4;
        });
        if (smallTrumps.length) return lowest(smallTrumps);
      }
      return duckChoice(state, opts, ledSuit);
    }

    // Keeper leads.
    if (need >= tricksLeft) {
      var trumpOpts = opts.filter(function (o) { return o.isTrump; });
      return trumpOpts.length ? highest(trumpOpts) : highest(opts);
    }
    if (need <= 0) {
      var dumpSuit = longestSuit(state, true);
      var dump = opts.filter(function (o) { return !o.isWild && o.effSuit === dumpSuit; });
      return dump.length ? lowest(dump) : lowest(opts);
    }
    var longSuit = longestSuit(state, true);
    var longOpts = opts.filter(function (o) { return !o.isWild && o.effSuit === longSuit; });
    if (longOpts.length) {
      var top = highest(longOpts);
      if (top.value >= 7 || isCertainWinner(state, top)) return top;
    }
    if (tricksLeft <= 4) {
      var midTrumps = opts.filter(function (o) {
        return o.isTrump && o.value >= 5 && o.value <= 7;
      });
      if (midTrumps.length) return lowest(midTrumps);
    }
    var anySuit = longestSuit(state, false);
    var anyOpts = opts.filter(function (o) { return !o.isWild && o.effSuit === anySuit; });
    return anyOpts.length ? lowest(anyOpts) : lowest(opts);
  }

  var reactionPools = {
    keeperStreak: ['The Keeper banks the streak.'],
    playerStreak: ['Three in a row. The lanterns notice.'],
    playerUnderdog: ['A one against a nine. Bold.'],
    keeperUnderdog: ['The smallest flame still burns.'],
    keeperExact: ['Exactly as bid. The ledger approves.'],
    playerExact: ['Exact. The Keeper inclines its head.'],
    trumpLed: ['Trump on the table.'],
    default: [
      'The Keeper watches the ledger.',
      'Cards remember.',
      'Nine lanterns, no mercy.',
      'The table is quiet.'
    ]
  };

  function reaction(kind, rng) {
    var pool = reactionPools[kind] || reactionPools.default;
    return NL.random.pick(pool, rng);
  }

  NL.ai = { estimate: estimate, bid: bid, choose: choose, reaction: reaction };
})();
