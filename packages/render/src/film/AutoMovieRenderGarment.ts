import type {
  IAutoMovieGarmentDetail,
  IAutoMovieGarmentHistory,
  IAutoMovieGarmentLayer,
  IAutoMovieGarmentLevel,
  IAutoMovieRenderSoftPropFrame,
} from "@automovie/interface";

import { readClothWearer } from "../internal/cloth-detail/readClothWearer";
import { garmentCapture } from "../internal/soft-surface/garmentCapture";
import type { IAutoMovieRenderFilmProduction } from "./IAutoMovieRenderFilmProduction";

/** Supply the same world-space layers to a film and to a preview. */
export namespace AutoMovieRenderGarment {
  /** A wearer's garments and the performances that move them at each level. */
  export interface IWearerProps extends Pick<IAutoMovieGarmentDetail.IActor, "actor" | "priority"> {
    /** The garments worn, whose material is their finish's id. */
    readonly garments: readonly AutoMovieRenderGarment.IGarment[];

    /**
     * From the full cloth to the coarsest, as `motion.physics.prepareGarmentLevels`
     * certifies them for this wearer in the play's performance. Keep the compiler
     * request they came from until the mount is disposed.
     */
    readonly levels: readonly Pick<IAutoMovieGarmentLevel, "id" | "drift" | "performance">[];
  }

  /** One garment as the performance records it, with its finish. */
  export interface IGarment
    extends Pick<IAutoMovieGarmentHistory, "subject" | "item" | "cut">,
      Pick<IAutoMovieGarmentLayer, "finish"> {}

  /** Require a complete history for each visible layer at every requested second. */
  export function prepare(
    layers: readonly IAutoMovieGarmentLayer[],
  ): (
    t: number,
  ) => readonly IAutoMovieRenderSoftPropFrame[] {
    return garmentCapture(layers);
  }

  /**
   * Read one wearer of a film's `garments` from compiled performances.
   *
   * @throws When there is no level. Reading a level throws when its performance
   * records no such garment.
   */
  export function wearer(
    props: IWearerProps,
  ): IAutoMovieRenderFilmProduction.IWearer {
    return readClothWearer(props);
  }
}
