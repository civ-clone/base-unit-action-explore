"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.startExploring = exports.exploreUnit = exports.handBack = exports.exploring = exports.generateKey = void 0;
// Explores with one unit for one turn, as a standing order from its player (civ-clone/web-renderer#198), using the
//  game's `Explore` strategy (`base-strategy-explore`). The order lives in a `StrategyNote`, so it is saved with the
//  game, and the unit carries the `Exploring` busy rule while the order stands.
const StrategyNote_1 = require("@civ-clone/core-strategy/StrategyNote");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Explore_1 = require("@civ-clone/base-strategy-explore/Strategies/Unit/Explore");
const Exploring_1 = require("../Busy/Exploring");
const Path_1 = require("@civ-clone/core-world-path/Path");
const UnitOrder_1 = require("@civ-clone/base-strategy-ai/PlayerActions/UnitOrder");
const enemyAdjacent_1 = require("@civ-clone/base-strategy-ai/lib/Unit/enemyAdjacent");
const OrderStrategy_1 = require("@civ-clone/base-strategy-ai/Strategies/lib/OrderStrategy");
const generateKey = (unit) => (0, StrategyNote_1.generateKey)(unit, 'explore');
exports.generateKey = generateKey;
// The `Exploring` rule, built the same way fresh or restored. It never ends by itself: the order ends when the
//  strategy hands the unit back, or when the player gives the unit other orders.
const exploring = () => new Exploring_1.default(new Criterion_1.default(() => false), new Effect_1.default(() => { }));
exports.exploring = exploring;
const forget = (unit, dependencies, player) => {
    const note = dependencies.strategyNoteRegistry.getByKey((0, exports.generateKey)(unit));
    if (note) {
        dependencies.strategyNoteRegistry.unregister(note);
    }
    dependencies.memoryRegistry.memoryFor(player).unitPathData.delete(unit);
};
// Ends the order and gives the unit back to its player, with whatever moves it has left.
const handBack = (unit, dependencies) => {
    forget(unit, dependencies, unit.player());
    if (unit.destroyed()) {
        return;
    }
    unit.setBusy();
    unit.setActive();
};
exports.handBack = handBack;
// After a load the strategy's memory is empty: the unit carries on to where the note says it was heading, as
//  `surveyTargets` takes up a saved survey rather than surveying again.
const resume = (unit, dependencies, memory, target) => {
    if (!target || target === unit.tile() || memory.unitPathData.has(unit)) {
        return;
    }
    const path = Path_1.default.for(unit, unit.tile(), target, dependencies.pathFinderRegistry);
    if (path) {
        memory.unitPathData.set(unit, path);
    }
};
// Runs the order for `unit`'s turn, with the moves it has. Returns whether the order still stands. Synchronous, as a
//  `TurnStart` rule has to be.
const exploreUnit = (unit, strategyRegistry, dependencies) => {
    var _a, _b;
    const note = dependencies.strategyNoteRegistry.getByKey((0, exports.generateKey)(unit));
    if (!note) {
        return false;
    }
    const order = note.value(), player = unit.player();
    // The unit was lost, changed hands or was given other orders (selecting a busy unit clears its busy rule): the
    //  order is over, and the unit is left as it is.
    if (unit.destroyed() ||
        order.player !== player ||
        !(unit.busy() instanceof Exploring_1.default)) {
        forget(unit, dependencies, order.player);
        return false;
    }
    const strategy = (0, OrderStrategy_1.findStrategy)(strategyRegistry, Explore_1.default);
    if (!strategy || (0, enemyAdjacent_1.default)(dependencies, player, unit)) {
        (0, exports.handBack)(unit, dependencies);
        return false;
    }
    const memory = dependencies.memoryRegistry.memoryFor(player);
    resume(unit, dependencies, memory, order.target);
    // A busy unit isn't made active at the start of its turn, and the strategy only moves an active one.
    unit.setActive();
    const carryOn = strategy.order(new UnitOrder_1.default(player, unit));
    if (unit.destroyed()) {
        forget(unit, dependencies, player);
        return false;
    }
    // A move changed what the unit is doing (it went aboard a ship, say): the order is over.
    if (!(unit.busy() instanceof Exploring_1.default)) {
        forget(unit, dependencies, player);
        return false;
    }
    if (!carryOn) {
        (0, exports.handBack)(unit, dependencies);
        return false;
    }
    order.target = (_b = (_a = memory.unitPathData.get(unit)) === null || _a === void 0 ? void 0 : _a.end()) !== null && _b !== void 0 ? _b : null;
    unit.setActive(false);
    return true;
};
exports.exploreUnit = exploreUnit;
// Starts the order for `unit`, replacing any it had.
const startExploring = (unit, dependencies) => {
    unit.setBusy((0, exports.exploring)());
    dependencies.memoryRegistry
        .memoryFor(unit.player())
        .unitPathData.delete(unit);
    dependencies.strategyNoteRegistry.replace(new StrategyNote_1.StrategyNote((0, exports.generateKey)(unit), {
        player: unit.player(),
        target: null,
    }));
};
exports.startExploring = startExploring;
exports.default = exports.exploreUnit;
//# sourceMappingURL=exploreUnit.js.map