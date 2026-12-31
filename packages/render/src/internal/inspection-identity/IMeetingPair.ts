import type { AutoMoviePhysicsSurfaceGap } from "@automovie/physics";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { ICollisionMotionInstant } from "./ICollisionMotionInstant";
import type { ILayerState } from "./ILayerState";
import type { MotionWayReader } from "./MotionWayReader";
import type { StrayingReader } from "./StrayingReader";

/** A pair of parts whose meeting is sought, with the reader of the instants between. */
export interface IMeetingPair {
  id: string;
  a: string;
  b: string;
  at: (seconds: number) => ICollisionMotionInstant | "budget";
  exact: (state: ILayerState) => ILayerState | "budget" | undefined;
  /** Read the pair's live surfaces while the scene stands at the state. */
  pose: (state: ILayerState) => void;
  /** Joins what the pairs of the frame ask of one part between two instants. */
  way: MotionWayReader;
  /** Tells how far one part strays between two instants. */
  strays: StrayingReader;
  /** The time of the whole span in which the pair may meet, where it is known already. */
  meeting: AutoMoviePhysicsSurfaceGap.IMeeting | undefined;
  budget: AutoMovieRenderInspection.IPlacedSceneCollisionMotionLimits;
  /** Halvings of a span whose parts are not proven apart at its ends. */
  depth: number;
}
