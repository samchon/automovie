import type { AutoMovieHumanSex, IAutoMovieMotionHumanMutual } from "@automovie/interface";

import type { MotionInventory } from "../../motions/package/MotionInventory";

/** The action and archetype names used to display a scene's source. */
export interface ISceneChainNames {
  /** The reference anatomy each site body declares. */
  bodySex: Record<string, AutoMovieHumanSex | undefined>;

  /** The prepared template and any fixed parameters for each action. */
  rows: Record<string, MotionInventory.ISource>;

  /** The ordinary acts selected by each shared scene action, in order. */
  mutuals: readonly (readonly {
    subject: string;
    act: IAutoMovieMotionHumanMutual.IAct;
  }[] | null)[];

  /** The archetype producers that take `frame`. */
  frames: string[];

  /** The archetype producers that take `format`. */
  formats: string[];
}
