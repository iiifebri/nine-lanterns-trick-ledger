// Input: mouse and keyboard play, focus frame, preview, wild picker
(function () {
  function attach() {
    var stage = document.getElementById('stage');

    stage.addEventListener('click', function (event) {
      var state = NL.main.state();
      if (state.shot) return;
      NL.audio.ensure(state);
      var el = event.target.closest('[data-action]');
      if (!el) return;
      var action = el.getAttribute('data-action');
      if (el.tagName === 'BUTTON') el.blur();
      if (action === 'start' || action === 'play-again') NL.main.startMatch();
      else if (action === 'title' || action === 'new-match') NL.main.toTitle();
      else if (action === 'sound') NL.main.toggleSound();
      else if (action === 'bid-select') {
        NL.main.selectBid(parseInt(el.getAttribute('data-bid'), 10));
      } else if (action === 'lock-bid') NL.main.lockBid();
      else if (action === 'next-hand') NL.main.nextHand();
      else if (action === 'card') {
        NL.main.playCardAt(parseInt(el.getAttribute('data-index'), 10));
      } else if (action === 'wild-suit') {
        NL.main.confirmWild(el.getAttribute('data-suit'));
      }
    });

    stage.addEventListener('mouseover', function (event) {
      var state = NL.main.state();
      if (state.shot) return;
      var el = event.target.closest('[data-action="card"]');
      if (el) NL.main.setHover(parseInt(el.getAttribute('data-index'), 10));
    });

    stage.addEventListener('mouseout', function (event) {
      var state = NL.main.state();
      if (state.shot) return;
      var el = event.target.closest('[data-action="card"]');
      if (el && !el.contains(event.relatedTarget)) NL.main.setHover(-1);
    });

    document.addEventListener('keydown', function (event) {
      var state = NL.main.state();
      if (state.shot) return;
      NL.audio.ensure(state);
      var key = event.key;
      if (key === 'm' || key === 'M') { NL.main.toggleSound(); return; }

      if (state.wildPicker) {
        var suits = NL.config.suits;
        var at = suits.indexOf(state.wildPicker.focusSuit);
        if (key === 'ArrowRight' || key === 'ArrowDown') {
          event.preventDefault();
          NL.main.focusWildSuit(suits[(at + 1) % 3]);
        } else if (key === 'ArrowLeft' || key === 'ArrowUp') {
          event.preventDefault();
          NL.main.focusWildSuit(suits[(at + 2) % 3]);
        } else if (key === 'Enter' || key === ' ') {
          event.preventDefault();
          NL.main.confirmWild(state.wildPicker.focusSuit);
        } else if (key === 'Escape') NL.main.cancelWild();
        return;
      }

      if (state.screen === 'title') {
        if (key === 'Enter' || key === ' ') {
          event.preventDefault();
          NL.main.startMatch();
        }
        return;
      }
      if (state.screen === 'bid') {
        if (key === 'b' || key === 'B') NL.main.cycleBid();
        else if (key === 'ArrowRight' || key === 'ArrowUp') {
          event.preventDefault();
          NL.main.selectBid(Math.min(state.handSize, state.selectedBid + 1));
        } else if (key === 'ArrowLeft' || key === 'ArrowDown') {
          event.preventDefault();
          NL.main.selectBid(Math.max(0, state.selectedBid - 1));
        } else if (key === 'Enter') {
          event.preventDefault();
          NL.main.lockBid();
        }
        return;
      }
      if (state.screen === 'summary') {
        if (key === 'Enter' || key === ' ') {
          event.preventDefault();
          NL.main.nextHand();
        }
        return;
      }
      if (state.screen === 'win' || state.screen === 'loss') {
        if (key === 'Enter') {
          event.preventDefault();
          NL.main.startMatch();
        }
        return;
      }
      if (state.screen !== 'play') return;

      var pos = -1;
      if (key >= '1' && key <= '9') pos = parseInt(key, 10) - 1;
      else if (key === '0') pos = 9;
      else if (key === '-') pos = 10;
      if (pos >= 0) {
        if (pos < state.playerHand.length) NL.main.selectCard(pos);
      } else if (key === 'ArrowRight' || key === 'ArrowDown') {
        event.preventDefault();
        NL.main.moveFocus(1);
      } else if (key === 'ArrowLeft' || key === 'ArrowUp') {
        event.preventDefault();
        NL.main.moveFocus(-1);
      } else if (key === 'Enter' || key === ' ') {
        event.preventDefault();
        NL.main.playFocused();
      }
    });
  }

  NL.input = { attach: attach };
})();
