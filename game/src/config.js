// Game constants: suits, palette, scoring, escalation ladder, timing
var NL = window.NL || {};
window.NL = NL;

NL.config = {
  suits: ['ember', 'tide', 'grove'],
  suitNames: { ember: 'Ember', tide: 'Tide', grove: 'Grove', wild: 'Wild' },
  suitColors: { ember: '#C93A22', tide: '#1D6FB8', grove: '#2E7D3B', wild: '#B8860B' },
  trumpRotation: ['grove', 'ember', 'tide'],
  targetScore: 60,
  maxHands: 8,
  trickPoints: 2,
  underdogBonus: 8,
  lastLanternBonus: 6,
  wildValue: 5,
  aiPauseMs: 650,
  resolveMs: 1100,
  bannerMs: 1600,

  trumpForHand: function (handNo) {
    return this.trumpRotation[(handNo - 1) % 3];
  },

  // Escalation ladder: hand size, wilds, bonuses and Keeper tier grow by hand.
  handConfig: function (handNo) {
    var trumpName = this.suitNames[this.trumpForHand(handNo)];
    if (handNo === 1) {
      return { cards: 9, wilds: 0, exactBonus: 10, streakBonus: 6, tier: 'Simple',
        banner: 'Hand 1: ' + trumpName + ' is trump' };
    }
    if (handNo === 2) {
      return { cards: 10, wilds: 1, exactBonus: 10, streakBonus: 6, tier: 'Standard',
        banner: 'Hand 2: a Wild Lantern joins each hand' };
    }
    if (handNo === 3) {
      return { cards: 10, wilds: 1, exactBonus: 12, streakBonus: 9, tier: 'Sharp',
        banner: 'Hand 3: the Keeper plays sharp, streaks pay +9' };
    }
    if (handNo === 4) {
      return { cards: 11, wilds: 2, exactBonus: 15, streakBonus: 9, tier: 'Expert',
        banner: 'Hand 4: two Wild Lanterns, exact bid pays +15' };
    }
    return { cards: 11, wilds: 2, exactBonus: 15, streakBonus: 9, tier: 'Expert',
      banner: 'Hand ' + handNo + ': ' + trumpName + ' is trump' };
  },

  escalationLine: function (handNo) {
    var banner = this.handConfig(handNo).banner;
    var cut = banner.indexOf(': ');
    return cut >= 0 ? banner.slice(cut + 2) : banner;
  }
};
