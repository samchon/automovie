import type { IAutoMoviePartModel } from "@automovie/interface";

/** The drawn span has a contact frame but provides no physical solid or load. */
export function traverseRope(radius: number): IAutoMoviePartModel {
  return {
    type: "part-model",
    id: "rope",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: {
            type: "strut",
            radius,
            from: { part: null, offset: { x: -1.9 } },
            to: { part: null, offset: { x: 1.9 } },
          },
          color: "#8a6a3a",
          roughness: 0.8,
          weight: { type: "drawing" },
        },
        ports: {},
        sites: {
          line: {
            frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] },
            surface: { type: "span", length: 3.8, radius },
          },
        },
      },
    },
  };
}
