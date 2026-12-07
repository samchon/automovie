import type { Vector3 } from "three";

import type { IHumanPolygonActorFrame } from "./IHumanPolygonActorFrame";
import type { IHumanPolygonCueTiming } from "./IHumanPolygonCueTiming";

/**
 * A frozen shot-world release with its authored displacement.
 */
export interface IHumanPolygonDetachCue extends IHumanPolygonCueTiming {
  /** Discriminates a release. */
  kind: "detach";

  /** The release pivot in shot world. */
  pivot: Vector3;

  /** The released bones' frames, frozen at the release. */
  released: ReadonlyMap<string, IHumanPolygonActorFrame>;

  /** The authored displacement. */
  translation: Vector3;
}
