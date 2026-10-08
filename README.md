# base-unit-action-explore

The `Explore` unit action: a standing order for one of a player's units to explore by itself, turn after turn
(civ-clone/web-renderer#198). It runs the game's `Explore` strategy from
[`base-strategy-explore`](https://github.com/civ-clone/base-strategy-explore), found in `game.strategies`, so the unit
explores the way the computer players' units do, but never attacks or negotiates.

- `Explore`: `new Explore(from, to, unit, ruleRegistry, strategyRegistry, strategyNoteRegistry, dependencies)`. Its
  `perform` gives the unit the `Exploring` busy rule, records the order in a `StrategyNote` (`generateKey(unit)`) and
  explores straight away with the moves the unit has left.
- `Rules/Player/turn-start`: at the start of each of the player's turns (`Low`, after the units' moves are reset), each
  unit with the order explores again. One unit's failure hands back that unit alone.
- The unit is handed back to its player (no longer busy, active, with any moves it has left, and the note dropped)
  when the strategy hands it back (nothing left to explore that it can reach, or its path blocked), when another
  player's unit is near, or straight away when the game has no `Explore` strategy. Giving the unit other orders ends
  the order and leaves the unit be.
- Saved games: the note holds the player and the tile the unit was heading for, never a `Path`, and the `Exploring`
  busy rule is registered with `core-unit`'s `BusyRegistry`. After a load the unit heads on for that tile.
- `registerRules(game)` registers the turn-start rule against a game's registries; importing the package registers it
  for `defaultGame`.
