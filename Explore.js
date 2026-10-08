"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Explore = exports.handBack = exports.generateKey = exports.exploring = void 0;
const Dependencies_1 = require("@civ-clone/base-strategy-ai/lib/Dependencies");
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const StrategyNoteRegistry_1 = require("@civ-clone/core-strategy/StrategyNoteRegistry");
const StrategyRegistry_1 = require("@civ-clone/core-strategy/StrategyRegistry");
const exploreUnit_1 = require("./lib/exploreUnit");
const Action_1 = require("@civ-clone/core-unit/Action");
const Exploring_1 = require("./Busy/Exploring");
const Moved_1 = require("@civ-clone/core-unit/Rules/Moved");
const BusyRegistry_1 = require("@civ-clone/core-unit/BusyRegistry");
var exploreUnit_2 = require("./lib/exploreUnit");
Object.defineProperty(exports, "exploring", { enumerable: true, get: function () { return exploreUnit_2.exploring; } });
Object.defineProperty(exports, "generateKey", { enumerable: true, get: function () { return exploreUnit_2.generateKey; } });
Object.defineProperty(exports, "handBack", { enumerable: true, get: function () { return exploreUnit_2.handBack; } });
// Explore: a standing order for one of a player's units to explore by itself, turn after turn, using the game's
//  `Explore` strategy (civ-clone/web-renderer#198). It never attacks or negotiates, and hands the unit back to its
//  player when there's nothing left to explore that it can reach, another player's unit is near, or the game has no
//  `Explore` strategy at all.
class Explore extends Action_1.default {
    // `dependencies` are the registries the strategy's helpers read, the game's own (`dependenciesFor(game)`); any left
    //  out are the module singletons.
    constructor(from, to, unit, ruleRegistry = RuleRegistry_1.instance, strategyRegistry = StrategyRegistry_1.instance, strategyNoteRegistry = StrategyNoteRegistry_1.instance, dependencies = {}) {
        super(from, to, unit, ruleRegistry);
        this._strategyRegistry = strategyRegistry;
        this._dependencies = (0, Dependencies_1.createDependencies)({
            ruleRegistry,
            strategyNoteRegistry,
            ...dependencies,
        });
    }
    // Starts the order and explores straight away with the moves the unit has left.
    perform() {
        const unit = this.unit();
        (0, exploreUnit_1.startExploring)(unit, this._dependencies);
        (0, exploreUnit_1.default)(unit, this._strategyRegistry, this._dependencies);
        if (!unit.destroyed()) {
            this.ruleRegistry().process(Moved_1.default, unit, this);
        }
    }
}
exports.Explore = Explore;
// Without this a unit saved while exploring fails to load. Nothing in the rule depends on the unit: what the order
//  needs is in its note, which is saved.
BusyRegistry_1.instance.register(Exploring_1.default, () => (0, exploreUnit_1.exploring)());
exports.default = Explore;
//# sourceMappingURL=Explore.js.map