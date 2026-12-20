import type { IAutoMovieSoftBodyDomain } from "@automovie/interface";

import { softPanel } from "./softPanel";

/**
 * A 4 x 4 panel hung from two corner hooks with gravity, drag, gusting wind
 * and floor contact live, capped at step 64; its "gathered" state draws the
 * hem hook to x = -1/4.
 */
export function seekableSoftPanel(): IAutoMovieSoftBodyDomain {
  return softPanel({
    columns: 4,
    rows: 4,
    origin: { x: -0.375, y: 0, z: 0 },
    overrides: {
      id: "seekable",
      solver: {
        fixedStepDuration: 0.015625,
        gravity: { x: 0, y: -8, z: 0 },
        drag: 0.75,
        iterations: 3,
        stiffness: { structural: 1, shear: 0.5, bend: 0.25 },
        referenceSpeed: 4,
        maxSteps: 64,
      },
      anchors: [
        { id: "hook", particle: 0, position: null },
        { id: "hem", particle: 3, position: null },
      ],
      states: [{ id: "gathered", anchors: [{ anchor: "hem", position: { x: -0.25, y: 0, z: 0 } }] }],
      colliders: [{ kind: "plane", id: "floor", normal: { x: 0, y: 1, z: 0 }, offset: -1.5 }],
      wind: { direction: { x: 0.5, y: 0, z: 1 }, acceleration: 1, gustAcceleration: 3, gustHz: 6 },
    },
  });
}
