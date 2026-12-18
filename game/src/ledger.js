// Trick ledger: per-hand rows, running totals, current-hand box data
(function () {
  function emptyLedger() {
    return { rows: [], totals: { you: 0, keeper: 0 } };
  }

  // Append one settled hand and update running totals.
  function addHand(ledger, row) {
    ledger.totals.you += row.youPts;
    ledger.totals.keeper += row.keeperPts;
    row.runYou = ledger.totals.you;
    row.runKeeper = ledger.totals.keeper;
    ledger.rows.push(row);
    return row;
  }

  function bonusSummary(bonuses) {
    if (!bonuses || !bonuses.length) return 'Bonuses: none yet';
    var parts = bonuses.map(function (b) {
      return b.label + ' +' + b.points;
    });
    return 'Bonuses: ' + parts.join(', ');
  }

  // Three lines for the current-hand box under the ledger rows.
  function currentLines(state) {
    var cfg = NL.config;
    if (state.screen === 'win' || state.screen === 'loss') {
      return [
        'Match settled in ' + state.ledger.rows.length + ' hands',
        'Final: you ' + state.ledger.totals.you + ', Keeper ' + state.ledger.totals.keeper,
        'First to ' + cfg.targetScore + ' took the ledger'
      ];
    }
    var trumpName = cfg.suitNames[state.trump];
    var first = state.screen === 'bid'
      ? 'Trump ' + trumpName + ' · Hand ' + state.handNo
      : 'Trump ' + trumpName + ' · Trick ' + state.trickNo + '/' + state.handSize;
    var mine = bonusSummary(state.bonuses.you);
    var theirs = state.bonuses.keeper.length
      ? 'Keeper ' + bonusSummary(state.bonuses.keeper).slice(9)
      : null;
    return [
      first,
      theirs ? mine + ' · ' + theirs : mine,
      'Exact bid pays +' + state.exactBonus
    ];
  }

  NL.ledger = {
    emptyLedger: emptyLedger,
    addHand: addHand,
    bonusSummary: bonusSummary,
    currentLines: currentLines
  };
})();
