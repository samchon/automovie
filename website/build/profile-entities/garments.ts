import { AutoMovieArchetypeShirt as Shirt } from "@automovie/archetypes";
import type { IAutoMovieVector3 } from "@automovie/interface";
import {
  AutoMovieMotionGarmentClosures as Closures,
  AutoMovieMotionGarmentDressing as Dressing,
} from "@automovie/motions";

import { admitted, type IProfileEntityPlan, type ProfileEntityFactory } from "./plan";

/** A supported shirt with horizontal sleeves and a straight front track. */
function shirt(): Shirt.IPrepared {
  const left: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const right: IAutoMovieVector3 = { x: -1, y: 0, z: 0 };
  const quarters: Shirt.IQuarters = { frontLeft: 0.24, frontRight: 0.24, backLeft: 0.24, backRight: 0.24 };
  const ease: Shirt.IQuarters = { frontLeft: 0.02, frontRight: 0.02, backLeft: 0.02, backRight: 0.02 };
  return admitted(Shirt.prepare({
    left: { shoulder: 0.2, arm: 0.28, ease: 0.06, length: 0.6, cuff: 0.28, passage: 0.22 },
    chest: quarters, chestEase: ease, hip: quarters, hipEase: ease, levels: [],
    allowance: { seam: 0.01, neck: 0.006, hem: 0.02, cuff: 0.01 },
    hemHeight: 0.85, torso: 0.65, depth: 0.21, scoop: 0.04, frontDrop: 0.08, backDrop: 0.03,
    halfNeck: 0.09, placket: 0.025, band: 0.035, segments: 8, stations: [0.1, 0.3, 0.5], density: 0.16,
  }, { left: { upper: left, lower: left, elbow: 0.3 }, right: { upper: right, lower: right, elbow: 0.3 } }));
}

/** Pull the slider from the lower stop with the right facing held still. */
function closeZip(): IProfileEntityPlan {
  const { topology, positions, closures } = shirt();
  const state = admitted(Closures.prepare(topology, closures, { type: "zipper", width: 0.006 }));
  // Spread the free facing edge 4 mm forward, leaving the sewn edge on the shirt.
  const gap: number = 0.004;
  for (const [i, panel] of topology.panels.entries())
    if (panel === "left.placket" && topology.flat[i]!.x === 0)
      positions[3 * topology.particles[i]! + 2]! += gap;
  const stop = closures[0]!.right;
  const draw = topology.flat.findIndex((point, i) =>
    topology.panels[i] === stop.panel && point.x === stop.point.x && point.y === stop.point.y);
  const j: number = 3 * topology.particles[draw]!;
  const brace: IAutoMovieVector3 = { x: positions[j]!, y: positions[j + 1]!, z: positions[j + 2]! };
  const grip: IAutoMovieVector3 = { ...brace, z: brace.z + gap / 2 };
  return {
    duration: 1,
    read(t: number) {
      const frame = admitted(state.step(positions, 1, { type: "zip", travel: state.stop * t, grip, brace }));
      return { slider: frame.slider, contacts: frame.next.engaged.length, positions: frame.positions };
    },
  };
}

/** Transfer a moving shirt while independent hand envelopes cross the two cuffs. */
function dress(): IProfileEntityPlan {
  const { topology, positions } = shirt();
  const velocity: IAutoMovieVector3 = { x: 0, y: 0, z: 0.05 };
  const velocities = positions.map((_, i) => i % 3 === 2 ? velocity.z : 0);
  function support(owner: Dressing.Owner, start: number, end: number, particle: number): Dressing.ISupport {
    const i: number = 3 * particle;
    return { owner, start, end, particle, read: (t: number) => ({
      point: { x: positions[i]!, y: positions[i + 1]!, z: positions[i + 2]! + velocity.z * t }, velocity,
    }) };
  }
  const passages: Dressing.IPassage[] = [];
  for (const direction of ["enter", "remove"] as const)
    for (const side of ["left", "right"] as const) {
      const sign: number = side === "left" ? 1 : -1;
      const time: number = (direction === "enter" ? 3 : 8) + (side === "left" ? 0 : 1);
      passages.push({
        limb: `${side}Hand`, opening: side + ".cuff", start: time - 0.5, time, end: time + 0.5, direction, radius: 0.03,
        centre(t: number): IAutoMovieVector3 {
          // Shoulder plus sleeve reach. The sleeve axis sits one biceps radius below the shoulder.
          const travel: number = (t - time) * (direction === "enter" ? 0.4 : -0.4);
          return { x: sign * (0.8 + travel), y: 1.5 - 0.34 / (2 * Math.PI), z: velocity.z * t };
        },
      });
    }
  const prepared = admitted(Dressing.prepare({
    item: "shirt", material: "twill", garment: "shirt", topology, times: [0, 1, 4, 5, 6, 7, 10, 12],
    supports: [
      support("hanger", 0, 2, 0), support("grip", 1, 5.5, 1), support("wearer", 5, 7.5, 2),
      support("grip", 7, 11, 1), support("hanger", 10, 12, 0),
    ],
    dependencies: [], passages,
    read: (t: number) => ({
      item: "shirt", material: "twill", velocities,
      positions: positions.map((x, i) => x + velocities[i]! * t),
    }),
  }));
  return { duration: prepared.end, read: prepared.read };
}

export const garmentFixtures: Record<string, ProfileEntityFactory> = {
  "AutoMovieMotionGarmentClosures.prepare": closeZip,
  "AutoMovieMotionGarmentDressing.prepare": dress,
};
