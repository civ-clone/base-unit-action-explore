import { Horseman, Warrior } from '@civ-clone/civ1-unit/Units';
import Civilization from '@civ-clone/core-civilization/Civilization';
import exploreUnit, { generateKey, handBack } from '../lib/exploreUnit';
import testGame, { TestGame, knowledge } from './lib/testGame';
import Explore from '../Explore';
import ExploreStrategy from '@civ-clone/base-strategy-explore/Strategies/Unit/Explore';
import { ExploreNote } from '../lib/exploreUnit';
import Exploring from '../Busy/Exploring';
import Player from '@civ-clone/core-player/Player';
import TerrainFeature from '@civ-clone/core-terrain-feature/TerrainFeature';
import Tile from '@civ-clone/core-world/Tile';
import TurnStart from '@civ-clone/core-player/Rules/TurnStart';
import UnitOrder from '@civ-clone/base-strategy-ai/PlayerActions/UnitOrder';
import Unit from '@civ-clone/core-unit/Unit';
import { instance as busyRegistryInstance } from '@civ-clone/core-unit/BusyRegistry';
import { dependenciesFor } from '@civ-clone/base-strategy-ai/lib/Dependencies';
import { expect } from 'chai';
import { gameForLoad } from '@civ-clone/core-save-game/gameForLoad';
import { hydrate } from '@civ-clone/core-save-game/hydrate';
import { registerClasses } from '@civ-clone/core-save-game/registerClasses';
import { save } from '@civ-clone/core-save-game/save';
import { instance as memoryRegistryInstance } from '@civ-clone/base-strategy-ai/lib/MemoryRegistry';
import turnStart from '../Rules/Player/turn-start';

const at = (tile: Tile): string => `${tile.x()},${tile.y()}`;

// A test game with the game's `Explore` strategy (unless `withStrategy` is false) and this package's rules.
const setUp = async (
  map: string,
  height: number,
  width: number,
  withStrategy: boolean = true
): Promise<TestGame> => {
  const setup = await testGame(map, height, width),
    { dependencies, game } = setup;

  if (withStrategy) {
    game.strategies.register(new ExploreStrategy(dependencies, knowledge));
  }

  game.rules.register(
    ...turnStart(game.strategies, game.strategyNotes, game.units, dependencies)
  );

  return setup;
};

const explore = ({ dependencies, game }: TestGame, unit: Unit): void =>
  unit.action(
    new Explore(
      unit.tile(),
      unit.tile(),
      unit,
      game.rules,
      game.strategies,
      game.strategyNotes,
      dependencies
    )
  );

// The start of `player`'s next turn, as far as it matters here: the moves `civ1-player`'s `reset-units` gives back
//  (which leaves a busy unit inactive), then the turn-start rules.
const nextTurn = ({ game }: TestGame, player: Player): void => {
  game.turn.increment();
  game.units.getByPlayer(player).forEach((unit: Unit): void => {
    unit.moves().set(unit.movement());
  });
  game.rules.process(TurnStart, player);
};

const noteFor = ({ game }: TestGame, unit: Unit): ExploreNote | undefined =>
  game.strategyNotes.getByKey<ExploreNote>(generateKey(unit))?.value();

describe('Explore', (): void => {
  it('should start the order and explore straight away', async (): Promise<void> => {
    const setup = await setUp('40G', 1, 40),
      player = setup.addPlayer((tile: Tile): boolean => tile.x() <= 10),
      unit = setup.addUnit(Warrior, player, 0, 0);

    explore(setup, unit);

    expect(unit.busy()).instanceOf(Exploring);
    expect(unit.active()).false;
    expect(at(unit.tile())).to.equal('1,0');
    expect(noteFor(setup, unit)?.player).to.equal(player);
    expect(at(noteFor(setup, unit)!.target!)).to.equal('10,0');
  });

  it('should carry on exploring at the start of each turn', async (): Promise<void> => {
    const setup = await setUp('40G', 1, 40),
      player = setup.addPlayer((tile: Tile): boolean => tile.x() <= 10),
      unit = setup.addUnit(Warrior, player, 0, 0);

    explore(setup, unit);
    nextTurn(setup, player);

    expect(at(unit.tile())).to.equal('2,0');
    expect(unit.busy()).instanceOf(Exploring);
    expect(unit.active()).false;

    nextTurn(setup, player);

    expect(at(unit.tile())).to.equal('3,0');
  });

  it('should hand the unit back, with its moves, when there is nothing left to explore', async (): Promise<void> => {
    const setup = await setUp('9G', 3, 3),
      player = setup.addPlayer(),
      unit = setup.addUnit(Horseman, player, 1, 1);

    explore(setup, unit);

    expect(unit.busy()).to.equal(null);
    expect(unit.active()).true;
    expect(unit.moves().value()).to.equal(2);
    expect(noteFor(setup, unit)).to.equal(undefined);
  });

  it('should hand the unit back at the start of a turn when the strategy does', async (): Promise<void> => {
    const setup = await setUp('40G', 1, 40),
      player = setup.addPlayer((tile: Tile): boolean => tile.x() <= 10),
      unit = setup.addUnit(Warrior, player, 0, 0);

    explore(setup, unit);

    // Everything is known now, so there's nowhere left to explore.
    setup.game.playerWorlds
      .getByPlayer(player)
      .register(...setup.world.entries());
    memoryRegistryInstance.memoryFor(player).unitPathData.delete(unit);
    noteFor(setup, unit)!.target = null;

    nextTurn(setup, player);

    expect(at(unit.tile())).to.equal('1,0');
    expect(unit.busy()).to.equal(null);
    expect(unit.active()).true;
    expect(unit.moves().value()).to.equal(1);
    expect(noteFor(setup, unit)).to.equal(undefined);
  });

  it('should hand the unit back, without moving it, when another player’s unit is near', async (): Promise<void> => {
    const setup = await setUp('40G', 1, 40),
      player = setup.addPlayer((tile: Tile): boolean => tile.x() <= 10),
      other = setup.addPlayer(),
      unit = setup.addUnit(Warrior, player, 0, 0);

    explore(setup, unit);
    setup.addUnit(Warrior, other, 2, 0);
    nextTurn(setup, player);

    expect(at(unit.tile())).to.equal('1,0');
    expect(unit.busy()).to.equal(null);
    expect(unit.active()).true;
    expect(noteFor(setup, unit)).to.equal(undefined);
  });

  it('should hand the unit back straight away when the game has no Explore strategy', async (): Promise<void> => {
    const setup = await setUp('40G', 1, 40, false),
      player = setup.addPlayer((tile: Tile): boolean => tile.x() <= 10),
      unit = setup.addUnit(Warrior, player, 0, 0);

    explore(setup, unit);

    expect(at(unit.tile())).to.equal('0,0');
    expect(unit.busy()).to.equal(null);
    expect(unit.active()).true;
    expect(unit.moves().value()).to.equal(1);
    expect(noteFor(setup, unit)).to.equal(undefined);
  });

  it('should end the order, leaving the unit be, when the player gives it other orders', async (): Promise<void> => {
    const setup = await setUp('40G', 1, 40),
      player = setup.addPlayer((tile: Tile): boolean => tile.x() <= 10),
      unit = setup.addUnit(Warrior, player, 0, 0);

    explore(setup, unit);

    // What selecting a busy unit does (`civ1-unit`'s `activate/clear-busy`).
    unit.setBusy();
    nextTurn(setup, player);

    expect(at(unit.tile())).to.equal('1,0');
    expect(noteFor(setup, unit)).to.equal(undefined);
  });

  it('should hand back only the unit whose order fails, and carry on with the rest', async (): Promise<void> => {
    const setup = await setUp('40G', 2, 20, false),
      player = setup.addPlayer((tile: Tile): boolean => tile.x() <= 5),
      first = setup.addUnit(Warrior, player, 0, 0),
      second = setup.addUnit(Warrior, player, 0, 1);

    let failing: Unit | null = null;

    setup.game.strategies.register(
      new (class extends ExploreStrategy {
        order(action: UnitOrder): boolean {
          if (action.value() === failing) {
            throw new Error('Failed.');
          }

          return super.order(action);
        }
      })(setup.dependencies, knowledge)
    );

    explore(setup, first);
    explore(setup, second);

    const before = at(second.tile());

    failing = first;
    nextTurn(setup, player);

    expect(first.busy()).to.equal(null);
    expect(first.active()).true;
    expect(noteFor(setup, first)).to.equal(undefined);
    expect(at(second.tile())).to.not.equal(before);
    expect(second.busy()).instanceOf(Exploring);
  });

  it('should rebuild the busy rule after a load', async (): Promise<void> => {
    const setup = await setUp('9G', 3, 3),
      unit = setup.addUnit(Warrior, setup.addPlayer(), 1, 1),
      busy = busyRegistryInstance.rebuild('Exploring', unit);

    expect(busy).instanceOf(Exploring);
    expect(busy.validate()).false;
  });

  it('should hand back a unit', async (): Promise<void> => {
    const setup = await setUp('40G', 1, 40),
      player = setup.addPlayer((tile: Tile): boolean => tile.x() <= 10),
      unit = setup.addUnit(Warrior, player, 0, 0);

    explore(setup, unit);
    handBack(unit, setup.dependencies);

    expect(unit.busy()).to.equal(null);
    expect(unit.active()).true;
    expect(noteFor(setup, unit)).to.equal(undefined);
    expect(memoryRegistryInstance.memoryFor(player).unitPathData.has(unit))
      .false;
  });
  it('should be saved with the game, and carry on where it was heading after a load', async (): Promise<void> => {
    const setup = await setUp('40G', 1, 40),
      { game } = setup,
      player = setup.addPlayer((tile: Tile): boolean => tile.x() <= 10),
      unit = setup.addUnit(Warrior, player, 0, 0);

    // A save names each player's civilization.
    player.setCivilization(new Civilization());
    explore(setup, unit);

    game.engine.registerPlugins({
      '@civ-clone/base-unit-action-explore': 'test',
    });
    registerClasses(game);
    game.classes.register(
      Warrior,
      ...setup.world
        .entries()
        .map((tile: Tile) => tile.terrain().sourceClass()),
      // The features civ1-world places, such as special resources and Grassland's shields, are saved on their squares.
      ...game.terrainFeatures
        .entries()
        .map((feature: TerrainFeature) => feature.sourceClass())
    );

    const loaded = gameForLoad({
      classes: game.classes,
      engine: game.engine,
      pathFinders: game.pathFinders,
      rules: game.rules,
    });

    hydrate(save(game, { name: 'test', createdAt: 0 }), loaded);

    const [restored] = loaded.units.entries(),
      [restoredPlayer] = loaded.players.entries(),
      note = loaded.strategyNotes
        .getByKey<ExploreNote>(generateKey(restored))!
        .value();

    expect(restored).to.not.equal(unit);
    expect(restored.busy()).instanceOf(Exploring);
    expect(note.player).to.equal(restoredPlayer);
    expect(note.target).to.equal(restored.tile().map().get(10, 0));

    // A new player object, so its memory is empty: the unit heads on for where the note says.
    const dependencies = dependenciesFor(loaded);

    loaded.strategies.register(new ExploreStrategy(dependencies, knowledge));
    restored.moves().set(1);

    expect(exploreUnit(restored, loaded.strategies, dependencies)).true;
    expect(at(restored.tile())).to.equal('2,0');
    expect(
      dependencies.memoryRegistry
        .memoryFor(restoredPlayer)
        .unitPathData.get(restored)
        ?.end()
    ).to.equal(note.target);
  });
});
