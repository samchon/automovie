import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderInspectionHandle } from "../../scene/inspection/IAutoMovieRenderInspectionHandle";
import type { IAutoMovieRenderSectionRenderer } from "../../scene/inspection/IAutoMovieRenderSectionRenderer";
import type { IDrawFraming } from "./IDrawFraming";
import type { IDrawMarkSelection } from "./IDrawMarkSelection";
import type { IDrawSettledPlacement } from "./IDrawSettledPlacement";
import type { preparePlayedTrails } from "./preparePlayedTrails";

/**
 * The draw page's placement of its subject: the current inspection and the framing
 * boxes of fitted views.
 *
 * {@link createDrawPlacement} opens one; {@link inspectDrawPlacement} places
 * a second and binds a fresh inspection, {@link frameDrawPlacement} frames a
 * fitted view and {@link restoreDrawPlacement} ends the current inspection.
 */
export interface IDrawPlacement {
  /** The subject's name, which a refused plan names. */
  readonly name: string;

  /** The created subject. */
  readonly scene: IAutoMovieRenderDrawScene;

  /** The renderer the inspection measures with. */
  readonly renderer: IAutoMovieRenderSectionRenderer;

  /** The current inspection, or null when none is applied. */
  applied: IAutoMovieRenderInspectionHandle | null;

  /** Framing boxes by view text, one per selection and span of seconds. */
  readonly framings: Map<string, IDrawFraming[]>;

  /** Samples the subject's trails for every pass and second of this placement. */
  readonly trails: ReturnType<typeof preparePlayedTrails>;

  /** One bound selector, never the marks of a previous placement. */
  markSelection?: IDrawMarkSelection;

  /** Most recent fitted preview view and its prepared framing. */
  previewFraming?: {
    readonly view: string;
    readonly clock: string;
    readonly framing: IDrawFraming;
  };

  /**
   * Whether `scene` counts its own placements, so a pass at the second and
   * shot already placed may keep that placement.
   */
  readonly reusesPlacement: boolean;

  /** Placements the subject has performed, when it counts them. */
  seeks: number;

  /** The last own placement still standing, or null. */
  settled: IDrawSettledPlacement | null;
}
