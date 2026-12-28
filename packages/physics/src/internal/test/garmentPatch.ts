import type { IAutoMovieGarmentCut, IAutoMovieGarmentSupport } from "@automovie/interface";

export const point = { x: 0, y: 0 };
export const fabric: IAutoMovieGarmentSupport["fabric"] = {
  id: "sheet", density: 2, thickness: 0.001, warp: 200, weft: 200, shear: 20, bending: 1e-5, damping: 0.05, friction: 0.5,
};
/** A square of cloth of 10 cm in four triangles about its middle. */
export const flat = [{ x: -0.05, y: -0.05 }, { x: 0.05, y: -0.05 }, { x: 0.05, y: 0.05 }, { x: -0.05, y: 0.05 }, point];
export const patch: IAutoMovieGarmentCut = {
  name: "patch", pattern: { panels: [{ id: "patch", grain: { x: 0, y: 1 }, edges: [] }] }, outlines: [], solution: {}, seams: [],
  density: 2, holds: [], sites: [], folds: [], overlays: [], closures: [],
  // The piece lies level, two centimetres above its support.
  placements: { patch: { pivot: point, translation: { x: 0, y: 0.02, z: 0 }, turn: { x: -90, y: 0, z: 0 } } },
  topology: {
    flat, panels: flat.map(() => "patch"), particles: [0, 1, 2, 3, 4], indices: [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4],
    masses: [1, 1, 1, 1, 2].map((share) => (share * 2 * 0.01) / 6), seams: [], rims: [],
  },
};
/** A block of 40 cm whose top is level at the origin. */
export const block = {
  positions: [-0.2, 0.2].flatMap((x) => [-0.4, 0].flatMap((y) => [-0.2, 0.2].flatMap((z) => [x, y, z]))),
  indices: [0, 1, 3, 0, 3, 2, 4, 6, 7, 4, 7, 5, 0, 4, 5, 0, 5, 1, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3],
  joints: {},
};
export const support: IAutoMovieGarmentSupport = { wearer: block, at: { x: 0, y: 0, z: 0 }, clearance: 0.002, stretch: 0.1, fabric };
export const left = { x: 1, y: 0, z: 0 };
