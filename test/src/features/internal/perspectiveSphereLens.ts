import type { AutoMovieEngineProjection } from "@automovie/engine";

/** An origin camera looking down -Z with a 2:1 gate and depths 1 to 10. */
export const perspectiveSphereLens: Parameters<
  typeof AutoMovieEngineProjection.preparePerspectiveFrustumSphere
>[0] = {
  camera: {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
  near: 1,
  far: 10,
  halfY: 0.5,
  aspect: 2,
};
