// Game state machine: title, bid, trick play, summary, win and loss flow
(function () {
  var cfg = NL.config;
  var rules = NL.rules;
  var state = null;
  var rng = null;
  var timers = [];

  function freshState(seed) {
    return {
      screen: 'title', shot: null, seed: seed,
      handNo: 1, trump: 'grove', handSize: 9,
      exactBonus: 10, streakBonus: 6, tier: 'Simple',
      playerHand: [], keeperHand: [], keeperStart: [], keeperFinal: [],
      bids: { you: null, keeper: null }, keeperBidRevealed: false,
      selectedBid: 3,
      tricks: { you: 0, keeper: 0 }, streak: { you: 0, keeper: 0 },
      bonuses: { you: [], keeper: [] }, comboPts: { you: 0, keeper: 0 },
      trickNo: 1, trick: { leader: 'you', you: null, keeper: null },
      turn: 'you', resolving: false, trickWinnerSide: null,
      focusIndex: -1, hoverIndex: -1, keyboardUsed: false,
      reason: '', reaction: '', banner: '',
      ledger: NL.ledger.emptyLedger(),
      summary: null, matchWinner: null, endSub: '',
      wildPicker: null, soundOn: true,
      dealAnim: false, trickAnimYou: false, trickAnimKeeper: false,
      seen: { ember: [], tide: [], grove: [] }
    };
  }

  function render() { NL.render.all(state); }

  function schedule(fn, ms) {
    var id = setTimeout(fn, ms);
    timers.push(id);
    return id;
  }

  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
  }

  function fitStage() {
    var scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    document.getElementById('stage').style.transform =
      'translate(-50%, -50%) scale(' + scale + ')';
  }

  function scheduleBannerClear(text, ms) {
    schedule(function () {
      if (state.banner === text) { state.banner = ''; render(); }
    }, ms);
  }

  function startMatch() {
    clearTimers();
    var soundOn = state.soundOn;
    var keyboardUsed = state.keyboardUsed;
    state = freshState(state.seed);
    state.soundOn = soundOn;
    state.keyboardUsed = keyboardUsed;
    startHand();
  }

  function toTitle() {
    clearTimers();
    var soundOn = state.soundOn;
    var keyboardUsed = state.keyboardUsed;
    state = freshState(state.seed);
    state.soundOn = soundOn;
    state.keyboardUsed = keyboardUsed;
    render();
  }

  function toggleSound() {
    state.soundOn = !state.soundOn;
    render();
    if (state.soundOn) NL.audio.play(state, 'bid');
  }

  function startHand() {
    var handCfg = cfg.handConfig(state.handNo);
    state.trump = cfg.trumpForHand(state.handNo);
    state.handSize = handCfg.cards;
    state.exactBonus = handCfg.exactBonus;
    state.streakBonus = handCfg.streakBonus;
    state.tier = handCfg.tier;
    var dealt = rules.deal(rng, handCfg.wilds);
    state.playerHand = dealt.you;
    state.keeperHand = dealt.keeper;
    state.keeperStart = dealt.keeper.slice();
    state.bids = {
      you: null,
      keeper: NL.ai.bid(state.keeperHand, state.trump, state.tier)
    };
    state.keeperBidRevealed = false;
    state.selectedBid = Math.max(0, Math.min(state.handSize,
      Math.round(NL.ai.estimate(state.playerHand, state.trump))));
    state.tricks = { you: 0, keeper: 0 };
    state.streak = { you: 0, keeper: 0 };
    state.bonuses = { you: [], keeper: [] };
    state.comboPts = { you: 0, keeper: 0 };
    state.trickNo = 1;
    var leader = state.handNo % 2 === 1 ? 'you' : 'keeper';
    state.trick = { leader: leader, you: null, keeper: null };
    state.turn = leader;
    state.resolving = false;
    state.trickWinnerSide = null;
    state.focusIndex = -1;
    state.hoverIndex = -1;
    state.reason = '';
    state.reaction = '';
    state.banner = '';
    state.summary = null;
    state.matchWinner = null;
    state.wildPicker = null;
    state.seen = { ember: [], tide: [], grove: [] };
    state.screen = 'bid';
    state.dealAnim = true;
    render();
    schedule(function () { state.dealAnim = false; }, 800);
  }

  function selectBid(n) {
    if (state.screen !== 'bid') return;
    state.selectedBid = n;
    render();
  }

  function cycleBid() {
    if (state.screen !== 'bid') return;
    selectBid((state.selectedBid + 1) % (state.handSize + 1));
  }

  function lockBid() {
    if (state.screen !== 'bid') return;
    state.bids.you = state.selectedBid;
    state.keeperBidRevealed = true;
    state.screen = 'play';
    state.dealAnim = false;
    state.reaction = 'Keeper bids ' + state.bids.keeper + '.';
    state.banner = cfg.handConfig(state.handNo).banner;
    NL.audio.play(state, 'bid');
    render();
    scheduleBannerClear(state.banner, cfg.bannerMs);
    if (state.turn === 'keeper') schedule(keeperTurn, cfg.aiPauseMs);
  }

  function setHover(index) {
    if (!NL.render.awaitingPlayer(state)) return;
    if (state.hoverIndex === index) return;
    state.hoverIndex = index;
    NL.render.updatePreview(state);
  }

  function selectCard(index) {
    state.keyboardUsed = true;
    state.focusIndex = index;
    state.hoverIndex = -1;
    render();
  }

  function moveFocus(delta) {
    if (!state.playerHand.length) return;
    state.keyboardUsed = true;
    if (state.focusIndex < 0) {
      state.focusIndex = delta > 0 ? 0 : state.playerHand.length - 1;
    } else {
      var n = state.playerHand.length;
      state.focusIndex = (state.focusIndex + delta + n) % n;
    }
    state.hoverIndex = -1;
    render();
  }

  function illegalAttempt(index, text) {
    state.reason = text;
    NL.audio.play(state, 'illegal');
    render();
    var el = document.querySelector(
      '[data-action="card"][data-index="' + index + '"]');
    if (el) el.classList.add('shake');
  }

  function playFocused() {
    if (state.focusIndex < 0) {
      var legal = rules.legalIndexes(state.playerHand, NL.render.ledSuit(state));
      if (legal.length) selectCard(legal[0]);
      return;
    }
    playCardAt(state.focusIndex);
  }

  function playCardAt(index) {
    if (state.screen !== 'play') return;
    if (!NL.render.awaitingPlayer(state)) {
      illegalAttempt(index, 'Keeper is playing');
      return;
    }
    var card = state.playerHand[index];
    if (!card) return;
    var led = NL.render.ledSuit(state);
    if (!rules.isLegal(card, state.playerHand, led)) {
      illegalAttempt(index, 'Must follow ' + cfg.suitNames[led]);
      return;
    }
    if (card.suit === 'wild') {
      state.wildPicker = { index: index, focusSuit: led || state.trump };
      state.focusIndex = index;
      render();
      return;
    }
    doPlayYou(index, card.suit);
  }

  function focusWildSuit(suit) {
    if (!state.wildPicker) return;
    state.wildPicker.focusSuit = suit;
    render();
  }

  function confirmWild(suit) {
    if (!state.wildPicker) return;
    var index = state.wildPicker.index;
    state.wildPicker = null;
    doPlayYou(index, suit);
  }

  function cancelWild() {
    state.wildPicker = null;
    render();
  }

  function noteSeen(card) {
    if (card.suit !== 'wild') state.seen[card.suit].push(card.value);
  }

  function doPlayYou(index, effSuit) {
    var card = state.playerHand.splice(index, 1)[0];
    var played = { id: card.id, suit: card.suit, value: card.value, effSuit: effSuit };
    state.trick.you = played;
    noteSeen(played);
    state.focusIndex = -1;
    state.hoverIndex = -1;
    state.reason = '';
    state.trickAnimYou = true;
    NL.audio.play(state, 'card');
    if (state.trick.keeper) beginResolve();
    else {
      state.turn = 'keeper';
      render();
      schedule(keeperTurn, cfg.aiPauseMs);
    }
  }

  function keeperTurn() {
    if (state.screen !== 'play' || state.resolving) return;
    var choice = NL.ai.choose(state, rng);
    var card = state.keeperHand.splice(choice.index, 1)[0];
    var played = {
      id: card.id, suit: card.suit, value: card.value, effSuit: choice.effSuit
    };
    state.trick.keeper = played;
    noteSeen(played);
    state.trickAnimKeeper = true;
    NL.audio.play(state, 'card');
    if (state.trick.you) beginResolve();
    else {
      state.turn = 'you';
      if (choice.effSuit === state.trump) {
        state.reaction = NL.ai.reaction('trumpLed', rng);
      }
      render();
    }
  }

  function beginResolve() {
    state.resolving = true;
    var leader = state.trick.leader;
    var follower = leader === 'you' ? 'keeper' : 'you';
    var followerTakes = rules.followerWins(
      state.trick[leader], state.trick[follower], state.trump);
    var winner = followerTakes ? follower : leader;
    var loser = winner === 'you' ? 'keeper' : 'you';
    state.trickWinnerSide = winner;
    state.tricks[winner] += 1;
    state.streak[winner] += 1;
    state.streak[loser] = 0;
    var combos = rules.combosFor({
      winnerCard: state.trick[winner],
      loserCard: state.trick[loser],
      streakCount: state.streak[winner],
      streakBonus: state.streakBonus,
      isLastTrick: state.trickNo === state.handSize,
      trump: state.trump
    });
    combos.forEach(function (combo) {
      state.comboPts[winner] += combo.points;
      state.bonuses[winner].push({ label: combo.label, points: combo.points });
    });
    if (combos.length) {
      state.banner = combos.map(function (c) { return c.banner; }).join(' · ');
      NL.audio.play(state, 'combo');
      scheduleBannerClear(state.banner, cfg.bannerMs);
    } else {
      NL.audio.play(state, winner === 'you' ? 'win' : 'loss');
    }
    var kinds = combos.map(function (c) { return c.label; });
    if (kinds.indexOf('underdog') >= 0) {
      state.reaction = NL.ai.reaction(
        winner === 'you' ? 'playerUnderdog' : 'keeperUnderdog', rng);
    } else if (kinds.indexOf('streak') >= 0) {
      state.reaction = NL.ai.reaction(
        winner === 'you' ? 'playerStreak' : 'keeperStreak', rng);
    } else {
      state.reaction = NL.ai.reaction('default', rng);
    }
    render();
    schedule(sweepTrick, cfg.resolveMs);
  }

  function sweepTrick() {
    var cls = state.trickWinnerSide === 'you' ? 'sweep-you' : 'sweep-keeper';
    ['slot-you', 'slot-keeper'].forEach(function (id) {
      var slot = document.getElementById(id);
      var cardEl = slot ? slot.querySelector('.card') : null;
      if (cardEl) cardEl.classList.add(cls);
    });
    schedule(advanceTrick, 290);
  }

  function advanceTrick() {
    var winner = state.trickWinnerSide;
    state.trick = { leader: winner, you: null, keeper: null };
    state.trickWinnerSide = null;
    state.resolving = false;
    state.trickAnimYou = false;
    state.trickAnimKeeper = false;
    state.focusIndex = -1;
    state.hoverIndex = -1;
    state.reason = '';
    if (!state.playerHand.length && !state.keeperHand.length) {
      endHand();
      return;
    }
    state.trickNo += 1;
    state.turn = winner;
    render();
    if (winner === 'keeper') schedule(keeperTurn, cfg.aiPauseMs);
  }

  function endHand() {
    var youScore = rules.scoreHand(
      state.tricks.you, state.bids.you, state.exactBonus, state.comboPts.you);
    var keeperScore = rules.scoreHand(
      state.tricks.keeper, state.bids.keeper, state.exactBonus, state.comboPts.keeper);
    state.summary = {
      you: {
        bid: state.bids.you, took: state.tricks.you,
        trickPoints: youScore.trickPoints, exactPoints: youScore.exactPoints,
        comboPoints: youScore.comboPoints, total: youScore.total
      },
      keeper: {
        bid: state.bids.keeper, took: state.tricks.keeper,
        trickPoints: keeperScore.trickPoints, exactPoints: keeperScore.exactPoints,
        comboPoints: keeperScore.comboPoints, total: keeperScore.total
      }
    };
    NL.ledger.addHand(state.ledger, {
      hand: state.handNo, trump: state.trump,
      youBid: state.bids.you, youTook: state.tricks.you, youPts: youScore.total,
      keeperBid: state.bids.keeper, keeperTook: state.tricks.keeper,
      keeperPts: keeperScore.total
    });
    state.keeperFinal = state.keeperStart.slice();
    state.matchWinner = rules.matchWinner(state.ledger.totals, state.handNo);
    if (state.tricks.you === state.bids.you) {
      state.reaction = NL.ai.reaction('playerExact', rng);
    } else if (state.tricks.keeper === state.bids.keeper) {
      state.reaction = NL.ai.reaction('keeperExact', rng);
    }
    state.banner = '';
    state.screen = 'summary';
    render();
  }

  function nextHand() {
    if (state.screen !== 'summary') return;
    if (state.matchWinner) {
      var totals = state.ledger.totals;
      var hands = state.ledger.rows.length;
      if (state.matchWinner === 'you') {
        state.screen = 'win';
        state.endSub = 'Match won ' + totals.you + ' to ' + totals.keeper +
          ' in ' + hands + ' hands.' +
          (totals.keeper >= cfg.targetScore
            ? ' Both passed 60; higher ledger wins.' : '');
        NL.audio.play(state, 'matchWin');
      } else {
        state.screen = 'loss';
        state.endSub = 'Match lost ' + totals.you + ' to ' + totals.keeper +
          ' in ' + hands + ' hands. The lanterns dim, for now.';
        NL.audio.play(state, 'matchLoss');
      }
      render();
      return;
    }
    state.handNo += 1;
    startHand();
  }

  function boot() {
    var query = NL.shots.parseQuery();
    var staged = query.shot ? NL.shots.apply(query.shot, query.seed) : null;
    if (staged) state = staged;
    else {
      var seed = window.location.search.indexOf('seed=') >= 0
        ? query.seed
        : Math.floor(Math.random() * 1000000000);
      state = freshState(seed);
    }
    rng = NL.random.mulberry32(state.seed);
    NL.input.attach();
    window.addEventListener('resize', fitStage);
    fitStage();
    render();
  }

  NL.main = {
    freshState: freshState,
    state: function () { return state; },
    startMatch: startMatch,
    toTitle: toTitle,
    toggleSound: toggleSound,
    selectBid: selectBid,
    cycleBid: cycleBid,
    lockBid: lockBid,
    setHover: setHover,
    selectCard: selectCard,
    moveFocus: moveFocus,
    playFocused: playFocused,
    playCardAt: playCardAt,
    focusWildSuit: focusWildSuit,
    confirmWild: confirmWild,
    cancelWild: cancelWild,
    nextHand: nextHand
  };

  boot();
})();
