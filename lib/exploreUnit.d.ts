import Dependencies from '@civ-clone/base-strategy-ai/lib/Dependencies';
import Exploring from '../Busy/Exploring';
import Player from '@civ-clone/core-player/Player';
import StrategyRegistry from '@civ-clone/core-strategy/StrategyRegistry';
import Tile from '@civ-clone/core-world/Tile';
import Unit from '@civ-clone/core-unit/Unit';
export declare const generateKey: (unit: Unit) => string;
export interface ExploreNote {
  player: Player;
  target: Tile | null;
}
export declare const exploring: () => Exploring;
export declare const handBack: (unit: Unit, dependencies: Dependencies) => void;
export declare const exploreUnit: (
  unit: Unit,
  strategyRegistry: StrategyRegistry,
  dependencies: Dependencies
) => boolean;
export declare const startExploring: (
  unit: Unit,
  dependencies: Dependencies
) => void;
export default exploreUnit;
