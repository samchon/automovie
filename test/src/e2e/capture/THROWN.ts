/** Where the thrown ball leaves, metres, and how fast, metres per second. */
export const THROWN = {
  place: { x: 3, y: 1, z: 0 },
  velocity: { x: 0, y: 6, z: 0 },
  gravity: { x: 0, y: -9.81, z: 0 },
  /** The error of a place that the staging counts as met, metres. */
  distance: 0.001,
  end: 2,
} as const;
