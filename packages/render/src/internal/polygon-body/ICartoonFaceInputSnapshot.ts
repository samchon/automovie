import type { AutoMovieRenderHumanCartoon } from "../../scene/skeletal/AutoMovieRenderHumanCartoon";

/**
 * Value snapshot of a cartoon face's head-pose and expression inputs, used to
 * detect unchanged calls without per-frame `JSON.stringify` allocations.
 */
export interface ICartoonFaceInputSnapshot {
  readonly neutral: boolean;
  readonly leftH: number | undefined;
  readonly leftV: number | undefined;
  readonly rightH: number | undefined;
  readonly rightV: number | undefined;
  readonly jawOpening: number | undefined;
  readonly jawProtrusion: number | undefined;
  readonly jawLateral: number | undefined;
  readonly units: readonly AutoMovieRenderHumanCartoon.IUnitIntensity[];
  readonly lips: ReadonlyMap<
    string,
    number | AutoMovieRenderHumanCartoon.IBilateralMouthIntensity
  > | null;
  readonly hasTongue: boolean;
  readonly hasVisemes: boolean;
}
