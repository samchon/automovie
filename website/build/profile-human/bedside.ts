import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { ArchetypeRegistry, SceneBuild } from "@automovie/gallery";
import type { IAutoMovieMotionPerformance } from "@automovie/interface";

import { origin } from "../profile-entities/plan";
import { bodyMeasure, pose, stock } from "./stage";

/** A single bed: the mattress top's height and thickness in metres, its mass in kilograms. */
const BED = { kind: "single", height: 0.39, mass: 40, thickness: 0.2 } as const;

/** A made bed, the person who stands at its edge and the acts that lay them on it. */
export interface IBedside {
  bed: IAutoMovieMotionPerformance.IProp;
  /** The person's place, back to the bed, their heels at its `rightSide`. */
  entry: { x: number; z: number; yaw: number };
  /** Sit on the edge, then lie down supine with the head at the bed's `-Z` end. */
  lie: SceneBuild.Action[];
}

/** Place a single bed beside the origin and a person of this body at its edge. */
export function bedside(bodyId: string): IBedside {
  const { act }: typeof SceneBuild = SceneBuild;
  const frame = pose(0.8, 0, 0);
  const edge = AutoMovieGeometryTransform.compose(
    AutoMovieGeometryTransform.of(frame.position, frame.rotation),
    ArchetypeRegistry.build("createBed", BED).affordance("rightSide").frame,
  );
  const outward = AutoMovieGeometryQuaternion.rotateVector(edge.rotation, { x: 0, y: 0, z: 1 });
  const entry = AutoMovieGeometryTransform.compose(
    edge,
    AutoMovieGeometryTransform.of({ x: 0, y: 0, z: bodyMeasure(bodyId, "ankleHeight") }, origin.rotation),
  ).translation;
  return {
    bed: { ...stock("bed", "createBed", frame, BED), fixed: true },
    entry: { x: entry.x, z: entry.z, yaw: AutoMovieGeometryVector3.heading(outward) },
    lie: [
      act("seatedTransitionsSit", {
        seat: { type: "site", entity: "bed", site: "rightSide" },
        descent: 0.9, forward: 0.6, settle: 0.5, hold: 0,
      }),
      act("lieOnSurface", {
        prop: "bed", edge: "rightSide", position: "supine", rise: false, stage: 1.5, hold: 1,
      }),
    ],
  };
}
