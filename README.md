# Nine Lanterns: The Trick Ledger
[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/iiifebri/nine-lanterns-trick-ledger/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/iiifebri/nine-lanterns-trick-ledger/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Bid your tricks. Follow suit. Trump the Keeper. First to 60.

A two player trick taking duel against the Keeper, an AI opponent who bids,
ducks, trumps in, and keeps the ledger. Every hand is written into the
trick ledger on the right of the table, so the score story is always visible.

## How to play

- The deck has 27 cards: Ember, Tide, and Grove, values 1 to 9 in each suit.
  Each hand you and the Keeper are dealt 9 cards and the rest burn unseen.
- One suit is trump each hand, rotating Grove, Ember, Tide. The trump panel
  on the table always names it.
- Before the first trick, bid how many tricks you will take. The Keeper bid
  is revealed after you lock yours. Exact bids pay a bonus.
- The leader plays any card. The follower must follow the led suit if able.
  Illegal cards are dimmed and cannot be played. Highest trump wins the
  trick, otherwise the highest card of the led suit wins. The trick winner
  leads next.
- Hover or focus a legal card to preview it in your trick slot before you
  commit.

## Scoring and combos

- Each trick taken scores 2 points at hand end.
- Exact bid bonus: +10 in hands 1 and 2, +12 in hand 3, +15 from hand 4.
- Lantern Streak: win 3 tricks in a row for +6, or +9 from hand 3. It can
  fire again at 6 and 9 in a row.
- Underdog: win a trick with a natural 1 against a 9 for +8.
- Last Lantern: win the final trick with a trump card for +6.
- First to 60 at hand end wins the match. If both pass 60, the higher
  ledger wins. A tie plays a deciding hand. After hand 8 the higher total
  wins even under 60.

## Escalation

- Hand 1: plain 9 cards, the Keeper plays simply.
- Hand 2: a Wild Lantern joins each hand. A wild counts as value 5 in any
  suit you declare when you play it.
- Hand 3: the Keeper plays sharp, counting seen cards, and streaks pay +9.
- Hand 4: two Wild Lanterns each, 11 cards, exact bid pays +15, and the
  Keeper plays expert endgames.

## Controls

- Mouse: click a highlighted card to play it, click bid numbers, then Lock
  bid. Buttons start matches, advance hands, and toggle sound.
- Keyboard: keys 1-9, 0, and - select a card by position, arrow keys move
  focus, Enter or Space plays the focused card. B cycles your bid, arrow
  keys adjust it, Enter locks. M toggles sound. Escape cancels the wild
  suit picker.

## Run locally

Open game/index.html in a desktop browser. The game is fully offline static
files with no build step and no network requests. For a local server, run
node serve.ts and open localhost:4173/index.html.

## License

MIT. See LICENSE.
