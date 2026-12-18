// Rendering: DOM table, SVG suit glyphs, cards, ledger, all screens
(function () {
  var cfg = NL.config;
  var rules = NL.rules;

  function esc(text) {
    return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  }

  // Distinct shape plus colour per suit: flame, wave, leaf, lantern.
  function glyph(suit, size, colorOverride) {
    var color = colorOverride || cfg.suitColors[suit];
    var open = '<svg width="' + size + '" height="' + size +
      '" viewBox="0 0 40 40" aria-hidden="true">';
    if (suit === 'ember') {
      return open + '<path d="M20 3 C24 10 31 14 31 23 A11 11 0 1 1 9 23 ' +
        'C9 16 15 12 20 3 Z" fill="' + color + '"/></svg>';
    }
    if (suit === 'tide') {
      return open +
        '<path d="M5 15 Q12 8 20 15 T35 15" fill="none" stroke="' + color +
        '" stroke-width="6" stroke-linecap="round"/>' +
        '<path d="M5 28 Q12 21 20 28 T35 28" fill="none" stroke="' + color +
        '" stroke-width="6" stroke-linecap="round"/></svg>';
    }
    if (suit === 'grove') {
      return open + '<path d="M32 6 C18 8 9 17 8 32 C23 31 32 22 32 6 Z" fill="' +
        color + '"/><path d="M11 29 C17 21 24 14 30 9" fill="none" ' +
        'stroke="#FFF6E3" stroke-width="2.5" stroke-linecap="round"/></svg>';
    }
    return open +
      '<circle cx="20" cy="21" r="15" fill="#FFD97A" opacity="0.55"/>' +
      '<circle cx="20" cy="6" r="3.5" fill="none" stroke="#B8860B" stroke-width="2.5"/>' +
      '<rect x="14" y="9" width="12" height="4" fill="#B8860B"/>' +
      '<rect x="11" y="13" width="18" height="19" rx="5" fill="#F2A93B" ' +
      'stroke="#B8860B" stroke-width="2"/>' +
      '<path d="M17 14 V31 M23 14 V31" stroke="#8A5A14" stroke-width="2"/>' +
      '<rect x="14" y="32" width="12" height="3" fill="#B8860B"/></svg>';
  }

  var centreGlyphSize = { hand: 36, trick: 30, mini: 24, 'title-card': 44 };
  var wildGlyphSize = { hand: 44, trick: 36, mini: 30, 'title-card': 52 };

  function cardHTML(card, opts) {
    opts = opts || {};
    var size = opts.size || 'hand';
    var classes = 'card ' + size + (card.suit === 'wild' ? ' wild' : '') +
      (opts.classes ? ' ' + opts.classes : '');
    var attrs = ' class="' + classes + '" style="' + (opts.style || '') + '"';
    if (opts.index !== undefined) {
      attrs += ' data-action="card" data-index="' + opts.index + '" role="button"';
    }
    var label = card.suit === 'wild' ? 'Wild Lantern 5'
      : cfg.suitNames[card.suit] + ' ' + card.value;
    attrs += ' aria-label="' + label + '"';
    var inner = '';
    if (card.suit === 'wild') {
      inner += '<div class="wild-band">WILD</div>' +
        '<div class="wild-glyph">' + glyph('wild', wildGlyphSize[size]) + '</div>' +
        '<div class="wild-value">5</div>';
    } else {
      var color = cfg.suitColors[card.suit];
      if (size !== 'mini') {
        var corner = '<div class="cnum" style="color:' + color + '">' + card.value +
          '</div>' + glyph(card.suit, size === 'trick' ? 16 : 20);
        inner += '<div class="corner">' + corner + '</div>' +
          '<div class="corner-br">' + corner + '</div>';
      }
      inner += '<div class="num" style="color:' + color + '">' + card.value + '</div>' +
        '<div class="centre-glyph">' + glyph(card.suit, centreGlyphSize[size]) + '</div>';
    }
    if (card.effSuit && card.effSuit !== card.suit) {
      inner += '<div class="eff-chip" style="color:' + cfg.suitColors[card.effSuit] +
        '">' + cfg.suitNames[card.effSuit] + '</div>';
    }
    if (opts.winnerTag) inner += '<div class="winner-tag">+1 trick</div>';
    return '<div' + attrs + '>' + inner + '</div>';
  }

  function backHTML(style) {
    return '<div class="card back" style="' + style + '" aria-label="Keeper card">' +
      '<div class="back-glyph">' + glyph('wild', 34) + '</div>' +
      '<div class="back-suits">' + glyph('ember', 12, '#A9BDB4') +
      glyph('tide', 12, '#A9BDB4') + glyph('grove', 12, '#A9BDB4') +
      '</div></div>';
  }

  function chipHTML(label, value, stateClass, left, top) {
    return '<div class="chip ' + stateClass + '" style="position:absolute;left:' +
      left + 'px;top:' + top + 'px"><span class="chip-label">' + label +
      '</span><span>' + value + '</span>' +
      (stateClass === 'exact' ? '<span class="check">&#10003;</span>' : '') + '</div>';
  }

  function chipState(state, side) {
    var bid = state.bids[side];
    if (bid === null || bid === undefined) return '';
    if (side === 'keeper' && !state.keeperBidRevealed) return '';
    if (state.tricks[side] > bid) return 'over';
    if (state.tricks[side] === bid && (state.tricks[side] > 0 || state.trickNo > 1)) {
      return 'exact';
    }
    return '';
  }

  function ledSuit(state) {
    if (state.trick.leader === 'keeper' && state.trick.keeper) {
      return rules.effSuitOf(state.trick.keeper);
    }
    return null;
  }

  function awaitingPlayer(state) {
    return state.screen === 'play' && state.turn === 'you' &&
      !state.resolving && !state.wildPicker;
  }

  // The focused or hovered legal card, ghosted into the player trick slot.
  function previewCard(state) {
    if (!awaitingPlayer(state) || state.trick.you) return null;
    var index = state.hoverIndex >= 0 ? state.hoverIndex : state.focusIndex;
    if (index < 0 || index >= state.playerHand.length) return null;
    var card = state.playerHand[index];
    if (!rules.isLegal(card, state.playerHand, ledSuit(state))) return null;
    return card;
  }

  function ghostHTML(card) {
    return cardHTML(card, { size: 'trick', classes: 'ghost', style: 'left:0;top:0' });
  }

  function updatePreview(state) {
    var slot = document.getElementById('slot-you');
    var label = document.getElementById('label-you');
    if (!slot || !label || state.trick.you) return;
    var card = previewCard(state);
    if (card) {
      slot.innerHTML = ghostHTML(card);
      label.textContent = 'PREVIEW';
      label.className = 'abs slot-label preview-label';
    } else {
      slot.innerHTML = '<div class="empty-slot">' + glyph('wild', 34) + '</div>';
      label.textContent = 'YOU';
      label.className = 'abs slot-label';
    }
    label.style.left = '559px';
  }

  function ledgerHTML(state) {
    var totals = state.ledger.totals;
    var rows = state.ledger.rows.map(function (row, i) {
      var youSeg = row.youBid + '/' + row.youTook + ' +' + row.youPts;
      var keeperSeg = row.keeperBid + '/' + row.keeperTook + ' +' + row.keeperPts;
      if (row.youBid === row.youTook) youSeg = '<span class="exact-seg">' + youSeg + '</span>';
      if (row.keeperBid === row.keeperTook) {
        keeperSeg = '<span class="exact-seg">' + keeperSeg + '</span>';
      }
      return '<div class="ledger-row' + (i % 2 ? ' alt' : '') + '">' +
        '<span class="c-hand">H' + row.hand + '</span>' +
        '<span class="c-you">' + youSeg + '</span>' +
        '<span class="c-keeper">' + keeperSeg + '</span></div>';
    }).join('');
    if (!rows) {
      rows = '<div class="ledger-empty">No hands settled yet. ' +
        'Bid exact, follow suit, light the streaks.</div>';
    }
    var lines = NL.ledger.currentLines(state).map(function (line) {
      return '<div class="current-line">' + esc(line) + '</div>';
    }).join('');
    return '<div class="abs panel-ledger"></div>' +
      '<div class="abs ledger-head"><div class="ledger-title">TRICK LEDGER</div>' +
      '<div class="ledger-sub">First to ' + cfg.targetScore + '</div></div>' +
      '<div class="abs totals">' +
      '<div class="total-box' + (totals.you >= totals.keeper ? ' leader' : '') +
      '"><div class="total-name">YOU</div><div class="total-score">' + totals.you +
      '</div></div>' +
      '<div class="total-box' + (totals.keeper > totals.you ? ' leader' : '') +
      '"><div class="total-name">KEEPER</div><div class="total-score">' +
      totals.keeper + '</div></div></div>' +
      '<div class="abs ledger-cols"><span class="c-hand">HAND</span>' +
      '<span class="c-you">YOU bid/took</span><span class="c-keeper">KEEPER</span></div>' +
      '<div class="abs ledger-rows">' + rows + '</div>' +
      '<div class="abs current-box"><div class="current-title">THIS HAND</div>' +
      lines + '</div>' +
      '<div class="abs ledger-footer">' +
      '<button class="btn-secondary" data-action="new-match">New match</button>' +
      '<button class="btn-secondary" data-action="sound">Sound: ' +
      (state.soundOn ? 'on' : 'off') + '</button></div>';
  }

  function opponentFanHTML(state) {
    var n = state.keeperHand.length;
    if (!n) return '';
    var step = n > 1 ? Math.min(52, 532 / (n - 1)) : 0;
    var total = 68 + step * (n - 1);
    var startX = 476 - total / 2;
    var html = '';
    for (var i = 0; i < n; i++) {
      var rot = n > 1 ? -6 + (12 * i) / (n - 1) : 0;
      html += backHTML('left:' + Math.round(startX + step * i) + 'px;top:88px;' +
        '--rot:' + rot.toFixed(1) + 'deg;z-index:' + (10 + i));
    }
    html += '<div class="abs count-badge">x' + n + '</div>';
    return html;
  }

  function playerHandHTML(state) {
    var hand = state.playerHand;
    var n = hand.length;
    if (!n) return '';
    var step = n > 1 ? Math.min(80, 780 / (n - 1)) : 0;
    var total = 100 + step * (n - 1);
    var startX = 476 - total / 2;
    var led = ledSuit(state);
    var awaiting = awaitingPlayer(state);
    var html = '';
    hand.forEach(function (card, i) {
      var rot = n > 1 ? -4 + (8 * i) / (n - 1) : 0;
      var classes = '';
      if (awaiting) {
        classes = rules.isLegal(card, hand, led) ? 'legal' : 'illegal';
      }
      if (state.screen === 'play' && i === state.focusIndex) classes += ' selected';
      if (state.dealAnim) classes += ' deal-in';
      var x = Math.round(startX + step * i);
      html += cardHTML(card, {
        size: 'hand', index: i, classes: classes,
        style: 'left:' + x + 'px;top:510px;--rot:' + rot.toFixed(1) +
          'deg;z-index:' + (20 + i) +
          (state.dealAnim ? ';animation-delay:' + i * 40 + 'ms' : '')
      });
      if (state.keyboardUsed && !state.shot && state.screen === 'play') {
        var keyLabel = i < 9 ? String(i + 1) : (i === 9 ? '0' : '-');
        html += '<div class="abs pos-label" style="left:' + (x + 35) +
          'px;top:650px">' + keyLabel + '</div>';
      }
    });
    return html;
  }

  function trickZoneHTML(state) {
    var preview = previewCard(state);
    var keeperSlot = state.trick.keeper
      ? cardHTML(state.trick.keeper, {
          size: 'trick',
          classes: (state.trickWinnerSide === 'keeper' ? 'winner ' : '') +
            (state.trickAnimKeeper ? 'played-in' : ''),
          style: 'left:0;top:0',
          winnerTag: state.trickWinnerSide === 'keeper'
        })
      : '<div class="empty-slot">' + glyph('wild', 34) + '</div>';
    var youSlot;
    if (state.trick.you) {
      youSlot = cardHTML(state.trick.you, {
        size: 'trick',
        classes: (state.trickWinnerSide === 'you' ? 'winner ' : '') +
          (state.trickAnimYou ? 'played-in' : ''),
        style: 'left:0;top:0',
        winnerTag: state.trickWinnerSide === 'you'
      });
    } else if (preview) youSlot = ghostHTML(preview);
    else youSlot = '<div class="empty-slot">' + glyph('wild', 34) + '</div>';
    return '<div class="abs zone trick-zone"></div>' +
      '<div class="abs slot-label" style="left:307px">KEEPER</div>' +
      '<div id="label-you" class="abs slot-label' + (preview ? ' preview-label' : '') +
      '" style="left:559px">' + (preview ? 'PREVIEW' : 'YOU') + '</div>' +
      '<div id="slot-keeper" class="abs trick-slot" style="left:307px">' +
      keeperSlot + '</div>' +
      '<div id="slot-you" class="abs trick-slot" style="left:559px">' + youSlot + '</div>';
  }

  function turnPanelHTML(state) {
    var head;
    var inst;
    if (state.screen === 'bid') {
      head = 'YOUR BID';
      inst = 'Pick a number';
    } else if (state.screen === 'summary') {
      head = 'SETTLED';
      inst = 'Ledger updated';
    } else if (state.resolving && state.trickWinnerSide) {
      head = state.trickWinnerSide === 'you' ? 'YOU TAKE IT' : 'KEEPER TAKES IT';
      inst = state.trickWinnerSide === 'you' ? 'Lead the next trick' : 'Keeper leads next';
    } else if (state.turn === 'you') {
      head = 'YOUR PLAY';
      var led = ledSuit(state);
      inst = led ? 'Follow ' + cfg.suitNames[led] : 'Lead any card';
    } else {
      head = 'KEEPER PLAYS';
      inst = 'Watch the trick';
    }
    return '<div class="abs zone turn-panel"><div class="turn-head">' + head +
      '</div><div class="turn-inst">' + esc(inst) + '</div>' +
      '<div class="turn-trick">Trick ' + state.trickNo + ' of ' + state.handSize +
      '</div></div>';
  }

  function bidOverlayHTML(state) {
    var buttons = '';
    for (var b = 0; b <= state.handSize; b++) {
      buttons += '<button class="bid-btn' + (b === state.selectedBid ? ' sel' : '') +
        '" data-action="bid-select" data-bid="' + b + '">' + b + '</button>';
    }
    return '<div class="abs overlay">' +
      '<div class="overlay-title">Hand ' + state.handNo + ': ' +
      cfg.suitNames[state.trump] + ' is trump</div>' +
      '<div class="overlay-esc">' + esc(cfg.escalationLine(state.handNo)) + '</div>' +
      '<div class="overlay-q">How many of the ' + state.handSize +
      ' tricks will you take?</div>' +
      '<div class="bid-grid">' + buttons + '</div>' +
      '<button class="btn lock-btn" data-action="lock-bid">Lock bid</button>' +
      '<div class="overlay-note">Keeper bid revealed after you lock. ' +
      'Exact bid pays +' + state.exactBonus + '.</div></div>';
  }

  function summaryColHTML(title, s, total) {
    return '<div class="summary-col"><h3>' + title + '</h3>' +
      '<div class="sline"><span>Bid ' + s.bid + ', took ' + s.took +
      '</span><span>Tricks +' + s.trickPoints + '</span></div>' +
      '<div class="sline"><span>Exact bonus +' + s.exactPoints +
      '</span><span>Combos +' + s.comboPoints + '</span></div>' +
      '<div class="sline"><span>Hand score</span><span>+' + s.total + '</span></div>' +
      '<div class="sline total"><span>Total</span><span>' + total + '</span></div></div>';
  }

  function summaryOverlayHTML(state) {
    var s = state.summary;
    var reveal = state.keeperStart.slice(0, 6).map(function (card) {
      return cardHTML(card, { size: 'mini', style: '--rot:0deg' });
    }).join('');
    return '<div class="abs overlay">' +
      '<div class="overlay-title">Hand ' + state.handNo + ' settled</div>' +
      '<div class="summary-cols">' +
      summaryColHTML('YOU', s.you, state.ledger.totals.you) +
      summaryColHTML('KEEPER', s.keeper, state.ledger.totals.keeper) +
      '</div>' +
      '<div class="reveal-label">KEEPER HAND WAS</div>' +
      '<div class="reveal-row">' + reveal + '</div>' +
      '<button class="btn summary-btn" data-action="next-hand">' +
      (state.matchWinner ? 'See result' : 'Next hand') + '</button></div>';
  }

  function wildPickerHTML(state) {
    if (!state.wildPicker) return '';
    var buttons = cfg.suits.map(function (suit) {
      return '<button class="wild-btn' +
        (suit === state.wildPicker.focusSuit ? ' focused' : '') +
        '" data-action="wild-suit" data-suit="' + suit + '" style="color:' +
        cfg.suitColors[suit] + '">' + glyph(suit, 32) + cfg.suitNames[suit] +
        '</button>';
    }).join('');
    return '<div class="abs" style="left:246px;top:302px;width:460px;' +
      'text-align:center;font-size:19px;font-weight:800;color:#F2A93B;z-index:90">' +
      'Declare the Lantern suit</div>' +
      '<div class="abs wild-picker">' + buttons + '</div>';
  }

  function tableHTML(state) {
    var trumpColor = cfg.suitColors[state.trump];
    var reason = state.reason;
    if (!reason && awaitingPlayer(state)) {
      var led = ledSuit(state);
      if (led && rules.hasSuit(state.playerHand, led)) {
        reason = 'Must follow ' + cfg.suitNames[led];
      }
    }
    var litPips = state.streak.you === 0 ? 0
      : (state.streak.you % 3 === 0 ? 3 : state.streak.you % 3);
    var pips = '';
    for (var i = 0; i < 3; i++) {
      pips += '<div class="pip' + (i < litPips ? ' lit' : '') + '"></div>';
    }
    var keeperBid = state.keeperBidRevealed ? state.bids.keeper : '?';
    var youBid = state.bids.you === null ? '?' : state.bids.you;
    var html = '<div class="abs panel-main"></div>' +
      '<div class="abs keeper-emblem">' + glyph('wild', 30) + '</div>' +
      '<div class="abs keeper-name">THE KEEPER</div>' +
      chipHTML('BID', keeperBid, chipState(state, 'keeper'), 604, 35) +
      chipHTML('TRICKS', state.tricks.keeper, chipState(state, 'keeper'), 766, 35) +
      opponentFanHTML(state) +
      '<div class="abs reaction">' + esc(state.reaction || '') + '</div>' +
      '<div class="abs banner-zone">' +
      (state.banner ? '<div class="banner-pill">' + esc(state.banner) + '</div>' : '') +
      '</div>' +
      '<div class="abs zone trump-panel"><div class="panel-label">TRUMP</div>' +
      '<div class="trump-glyph">' + glyph(state.trump, 48) + '</div>' +
      '<div class="trump-name" style="color:' + trumpColor + '">' +
      cfg.suitNames[state.trump].toUpperCase() + '</div>' +
      '<div class="trump-hand">HAND ' + state.handNo + '</div></div>' +
      trickZoneHTML(state) +
      turnPanelHTML(state) +
      '<div class="abs you-name">YOU</div>' +
      chipHTML('BID', youBid, chipState(state, 'you'), 104, 444) +
      chipHTML('TRICKS', state.tricks.you, chipState(state, 'you'), 266, 444) +
      '<div class="abs reason">' + esc(reason || '') + '</div>' +
      '<div class="abs streak-label">STREAK</div>' +
      '<div class="abs streak-pips">' + pips + '</div>' +
      playerHandHTML(state) +
      '<div class="abs hint-row">Click a card, or keys 1-9,0 and Enter. ' +
      'Arrows move focus.</div>';
    if (state.screen === 'bid') html += bidOverlayHTML(state);
    if (state.screen === 'summary') html += summaryOverlayHTML(state);
    html += wildPickerHTML(state);
    return html;
  }

  function titleHTML() {
    var fan = [
      rules.makeCard('ember', 9), rules.makeCard('tide', 7),
      rules.makeCard('grove', 8), rules.makeCard('wild', 5),
      rules.makeCard('ember', 5)
    ];
    var cards = fan.map(function (card, i) {
      var rot = -10 + i * 5;
      return cardHTML(card, {
        size: 'title-card',
        style: 'left:' + (360 + i * 110) + 'px;top:56px;--rot:' + rot +
          'deg;z-index:' + (10 + i)
      });
    }).join('');
    return '<div class="abs title-bg"></div>' + cards +
      '<div class="abs title-name">NINE LANTERNS</div>' +
      '<div class="abs title-sub">THE TRICK LEDGER</div>' +
      '<div class="abs title-pitch">Bid your tricks. Follow suit. ' +
      'Trump the Keeper. First to 60.</div>' +
      '<div class="abs title-how">' +
      'Each hand: bid how many tricks you will take. Exact bids pay a bonus.<br>' +
      'Follow the led suit if you can. Highest trump wins the trick.<br>' +
      'Streaks, underdogs and the last lantern light combo bonuses.</div>' +
      '<button class="abs btn title-start" data-action="start">Start match</button>' +
      '<div class="abs title-controls">Mouse: click a card. Keyboard: 1-9,0,- pick, ' +
      'arrows move, Enter plays, B bids.</div>';
  }

  function endHTML(state) {
    var won = state.screen === 'win';
    var rows = '<div class="final-row head"><span class="f-hand">HAND</span>' +
      '<span class="f-trump">TRUMP</span><span class="f-you">YOU BID/TOOK</span>' +
      '<span class="f-youp">YOU PTS</span><span class="f-keeper">KEEPER BID/TOOK</span>' +
      '<span class="f-keeperp">KEEPER PTS</span><span class="f-run">RUNNING</span></div>';
    rows += state.ledger.rows.map(function (row, i) {
      var youSeg = row.youBid + '/' + row.youTook;
      var keeperSeg = row.keeperBid + '/' + row.keeperTook;
      if (row.youBid === row.youTook) youSeg = '<span class="exact-seg">' + youSeg + '</span>';
      if (row.keeperBid === row.keeperTook) {
        keeperSeg = '<span class="exact-seg">' + keeperSeg + '</span>';
      }
      return '<div class="final-row' + (i % 2 ? ' alt' : '') + '">' +
        '<span class="f-hand">H' + row.hand + '</span>' +
        '<span class="f-trump">' + cfg.suitNames[row.trump] + '</span>' +
        '<span class="f-you">' + youSeg + '</span>' +
        '<span class="f-youp">+' + row.youPts + '</span>' +
        '<span class="f-keeper">' + keeperSeg + '</span>' +
        '<span class="f-keeperp">+' + row.keeperPts + '</span>' +
        '<span class="f-run">' + row.runYou + ' : ' + row.runKeeper + '</span></div>';
    }).join('');
    var reveal = state.keeperFinal.map(function (card) {
      return cardHTML(card, { size: 'mini', style: '--rot:0deg' });
    }).join('');
    return '<div class="abs panel-main"></div>' +
      '<div class="abs end-banner ' + (won ? 'win' : 'loss') + '">' +
      (won ? 'YOU LIGHT ALL NINE LANTERNS' : 'THE KEEPER KEEPS THE LEDGER') + '</div>' +
      '<div class="abs end-sub">' + esc(state.endSub) + '</div>' +
      '<div class="abs final-table">' + rows + '</div>' +
      '<div class="abs end-reveal-label">KEEPER\'S FINAL HAND</div>' +
      '<div class="abs end-reveal">' + reveal + '</div>' +
      '<button class="abs btn play-again-btn" data-action="play-again">Play again</button>' +
      '<button class="abs btn-secondary title-btn" data-action="title">Title</button>';
  }

  function all(state) {
    var stage = document.getElementById('stage');
    stage.className = state.shot ? 'no-anim' : '';
    if (state.screen === 'title') stage.innerHTML = titleHTML();
    else if (state.screen === 'win' || state.screen === 'loss') {
      stage.innerHTML = endHTML(state) + ledgerHTML(state);
    } else stage.innerHTML = tableHTML(state) + ledgerHTML(state);
  }

  NL.render = {
    all: all,
    glyph: glyph,
    cardHTML: cardHTML,
    updatePreview: updatePreview,
    previewCard: previewCard,
    ledSuit: ledSuit,
    awaitingPlayer: awaitingPlayer
  };
})();
