import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieRigFlow,
  IAutoMovieRigLink,
  IAutoMovieRigidTransform,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { measureLinksDragArea } from "../internal/fluid-drag/measureLinksDragArea";
import { normalizeLinksDrag } from "../internal/fluid-drag/normalizeLinksDrag";

/** Measure effective fluid drag area of resting links and normalize measured whole-body drag onto links. */
export namespace AutoMoviePhysicsFluidDrag {
  /** Whole-body measured drag coefficient and reference area along an optional stream direction. */
  export interface IMeasuredDrag {
    /**
     * Measured drag coefficient over `area`, dimensionless.
     *
     * @minimum 0
     */
    readonly coefficient: number;

    /**
     * Reference area over which `coefficient` was measured, m².
     *
     * @exclusiveMinimum 0
     */
    readonly area: number;

    /**
     * Direction in the rig frame from which the stream approached during
     * measurement. Optional only for a single spherical solid.
     */
    readonly out?: IAutoMovieVector3;
  }

  /** Inputs for measuring effective drag area `C_D · A` (m²) of links at rest. */
  export interface IMeasureProps {
    /** Links whose solids meet the stream. */
    readonly links: readonly Pick<IAutoMovieRigLink, "id" | "solids">[];

    /** Rest frames of the links in the rig frame, keyed by link id. */
    readonly frames: ReadonlyMap<string, IAutoMovieRigidTransform>;

    /** Direction in the rig frame from which the stream approaches. */
    readonly out: IAutoMovieVector3;

    /** Drag specification applied to each link, or `null` for the fluid law's default. */
    readonly flow: IAutoMovieRigFlow | null;
  }

  /** Inputs for normalizing a whole-body measured drag onto link `flow` fields. */
  export interface INormalizeProps {
    /** Receive the measurement findings when deriving the per-link drag. */
    readonly report?: (finding: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>) => void;

    /** Measured whole-body drag, or `null` when none is stated. */
    readonly drag: IMeasuredDrag | null;

    /** Rig links to receive normalized per-link drag multipliers. */
    readonly links: readonly IAutoMovieRigLink[];

    /** Rest frames of the links in the rig frame, keyed by link id. */
    readonly frames: ReadonlyMap<string, IAutoMovieRigidTransform>;
  }

  /**
   * Measure the effective projected drag area `C_D · A` (m²) of links at rest
   * under an inviscid stream approaching from `out`, using the same fluid law
   * that simulations evaluate.
   *
   * There is an area for every request. A direction without a length shows 0, and so does
   * a link without a frame. Both are errors. A drag that nobody stated is assumed with a warning.
   */
  export function measureArea(
    props: IMeasureProps,
  ): IAutoMovieStagingResult<number, number> {
    return measureLinksDragArea(props);
  }

  /**
   * Assign each solid-bearing link a normalized drag multiplier
   * `(drag.coefficient * drag.area) / shown` so the body's resting drag along
   * the measured stream direction matches `drag.coefficient * drag.area`.
   * Returns `links` unchanged when `drag === null`, when no stream direction
   * applies, or when the solids present zero projected area.
   */
  export function normalizeLinks(
    props: INormalizeProps,
  ): readonly IAutoMovieRigLink[] {
    return normalizeLinksDrag(props);
  }
}
