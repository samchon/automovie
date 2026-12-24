import type {
  IAutoMovieGarmentDetail,
  IAutoMovieGarmentHistory,
  IAutoMovieGarmentLayer,
  IAutoMovieGarmentLevel,
  IAutoMovieRenderSoftPropFrame,
} from "@automovie/interface";

import { readClothWearer } from "../internal/cloth-detail/readClothWearer";
import { prepareGarmentReader } from "../internal/soft-surface/prepareGarmentReader";
import type { IAutoMovieRenderFilmProduction } from "./IAutoMovieRenderFilmProduction";

/** Supply the same world-space layers to a film and to a preview. */
export namespace AutoMovieRenderGarment {
  /** A wearer's garments and the performances that move them at each level. */
  export interface IWearerProps extends Pick<
    IAutoMovieGarmentDetail.IActor,
    "actor" | "priority"
  > {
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
    extends
      Pick<IAutoMovieGarmentHistory, "subject" | "item" | "cut">,
      Pick<IAutoMovieGarmentLayer, "finish"> {}

  /** Reads the garments of a second, and says what it lacked. */
  export interface IReader {
    /** Every garment that has cloth at this second. */
    (t: number): readonly IAutoMovieRenderSoftPropFrame[];

    /** What the last reading left out or drew otherwise than it was asked for. */
    readonly faults: readonly string[];
  }

  /** Read each visible layer from its history. One without cloth is left out and named. */
  export function prepare(
    layers: readonly IAutoMovieGarmentLayer[],
  ): AutoMovieRenderGarment.IReader {
    return prepareGarmentReader(layers);
  }

  /**
   * Read one wearer of a film's `garments` from compiled performances. A garment
   * that a performance does not record is left out and named with the picture, and
   * so is a wearer without a level.
   */
  export function wearer(
    props: IWearerProps,
  ): IAutoMovieRenderFilmProduction.IWearer {
    return readClothWearer(props);
  }
}
