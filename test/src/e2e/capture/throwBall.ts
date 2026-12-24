import type { IAutoMovieStaging } from "@automovie/interface";

const LOCATION = { file: "throwBall.ts", line: 1, column: 1 } as const;

/** Where the ball leaves, metres, and how fast, metres per second. */
export const THROWN = {
  place: { x: 3, y: 1, z: 0 },
  velocity: { x: 0, y: 6, z: 0 },
  gravity: { x: 0, y: -9.81, z: 0 },
  /** The error of a place that the staging counts as met, metres. */
  distance: 0.001,
  end: 2,
} as const;

/** A ball that is thrown up and flies freely until the end. */
export const throwBall: IAutoMovieStaging = {
  type: "staging",
  id: "flight",
  location: LOCATION,
  tolerance: { distance: THROWN.distance, angle: 0.1, time: 0.001 },
  gravity: THROWN.gravity,
  clearance: null,
  end: { type: "instant", id: "end" },
  bodies: [{
    id: "ball",
    location: LOCATION,
    rig: {
      type: "rig",
      id: "ball",
      location: LOCATION,
      links: [{
        id: "ball",
        solids: [],
        mass: {
          mass: 0.4,
          centre: { x: 0, y: 0, z: 0 },
          moments: { x: 0.002, y: 0.002, z: 0.002 },
          products: { x: 0, y: 0, z: 0 },
        },
      }],
    },
    start: {
      in: { type: "world" },
      place: { position: THROWN.place, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      velocity: { linear: THROWN.velocity, angular: { x: 0, y: 0, z: 0 } },
    },
  }],
  statements: [{
    type: "instant",
    id: "end",
    location: LOCATION,
    at: { type: "second", second: THROWN.end },
  }],
};
