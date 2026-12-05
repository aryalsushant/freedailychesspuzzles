# Writing a Noob Mode level

Noob Mode is data. A level is a typed object in `src/lib/learn/curriculum/unitN.ts`; the lesson player (`src/components/learn/`) interprets it, and the test suite checks it. You don't write any UI to add a level.

## Shape

```
Unit      a banner on the path: id, title, blurb, colour, lessons[]
 Lesson   one button on the path: id, title, blurb, icon, steps[]
  Step    one screen inside the level
```

Types are in `src/lib/learn/types.ts`. Helpers in `curriculum/helpers.ts`:

| Helper | Does |
| --- | --- |
| `pos({ e4: "P", e8: "k" }, turn?)` | Builds a FEN from a square → piece map. Kings are optional on lesson boards. |
| `sq("e4", "d5")` | A typed list of squares. |
| `reach(fen, square)` | Every square the piece on `square` can move to: handy for `tap` answers. |
| `rank(n)` | All eight squares of a rank. |
| `START_FEN` | The starting position. |

## Step kinds

| Kind | The player… | Counts as a mistake |
| --- | --- | --- |
| `info` | reads a card, presses Continue | never |
| `tap` | taps every square in `answer` | a tap on any other square |
| `choice` | picks one of `options` (or presses 1, 2, 3…) | a wrong option |
| `place` | taps where `piece` goes when setting up | a wrong square |
| `stars` | moves their piece(s) onto every star within `par` moves; the other side never moves. `capture: true` = take everything instead | running out of moves, or getting stuck (the step restarts) |
| `move` | plays one move that meets `goal` (`line`, `mate`, `check`, `to`, `castle`, `escape`, `nomate`, `any`) | a move that doesn't |
| `play` | plays a position out against the computer (`goal`: `mate`, `promote`, `capture-all`, `develop`, `game`; `bot`: `random`, `easy`, `fair`, `defend`, `pawns`) | losing, a draw when a win is needed, or running past `moves` |

Every step that has a board can also draw `highlights`, `arrows`, a `title`, and `flip` the board.

Stars on the finish screen: 3 for no mistakes, 2 for one or two, 1 otherwise.

## Example

```ts
{
  id: "knight",                 // saved on the server: never rename one that shipped
  title: "Knights",
  blurb: "An L shape, and the only piece that jumps",
  icon: "n",
  steps: [
    { kind: "info", text: "A knight moves in an L: two squares one way, then one to the side.", fen: pos({ d4: "N" }), highlights: reach(pos({ d4: "N" }), "d4") },
    { kind: "tap", text: "Tap every square this knight can reach.", fen: pos({ d4: "N" }), answer: reach(pos({ d4: "N" }), "d4") },
    { kind: "stars", text: "Collect both stars.", fen: pos({ b1: "N" }), stars: sq("c3", "e4") },
    { kind: "move", text: "Take the free pawn.", fen: pos({ d4: "N", e6: "p" }), goal: { type: "to", squares: sq("e6") } },
  ],
}
```

## What CI checks for you

`tests/learn-curriculum.test.ts` and `tests/learn-games.test.ts` run on every pull request. They fail if:

- an id is duplicated, or the curriculum no longer starts from the starting position and ends with a full game;
- a FEN doesn't load, or the side not to move is in check;
- a highlight, arrow or answer isn't a real square, or a `place` square is already taken;
- a `choice` answer is out of range;
- a `stars` step can't be finished within its move limit (checked by breadth-first search);
- no legal move meets a `move` step's goal, or a `nomate` step has no wrong answer;
- a `play` step starts with the wrong side to move, or the learner can't win it against its bot in three tries;
- the server's list of level ids (`_learn_lessons()` in the newest migration that defines it) differs from the curriculum.

## Adding a level that ships

1. Add the lesson to its unit. Order on the path is order in the file.
2. Add its id to `_learn_lessons()` in a **new** migration (copy the function, add the id in the same place). The server rejects ids it doesn't know, so progress for the new level can't be saved until this is applied.
3. `npm test`, then play it at `/learn/<id>`.
4. Update counts in copy if the total changed (README, FAQ, how-to-play).
