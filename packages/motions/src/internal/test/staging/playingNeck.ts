import type { IAutoMovieModelDeclaration, IAutoMovieModelSite } from "@automovie/interface";

/** Strings running along local X, stopped by the planes normal to each fret's local Z. */
export function playingNeck(parallel: boolean): IAutoMovieModelDeclaration {
  const stop = (id: string, string: string, fret: string): IAutoMovieModelSite => ({
    id,
    at: {
      part: "neck",
      cast: {
        from: { part: "neck", contact: string },
        toward: { to: { part: "neck", contact: string, offset: { x: 1 } } },
        // A cast reads the plane's Y. Both stops are behind the string origin.
        stop: { plane: { part: "neck", contact: fret, turn: { x: 90 } }, behind: true },
      },
      facing: { out: { x: 0, y: 0, z: 1 } },
      axes: "model",
    },
  });
  return {
    id: "guitar", type: "model", name: "neck", draw: { family: "neck", units: {} },
    parts: [{ id: "neck", shape: { type: "box", width: 0.4, height: 0.06, depth: 0.02 } }],
    connections: [{ parent: { part: null, offset: { x: -0.15, y: 1.24, z: 0.35 } }, child: { part: "neck" } }],
    sites: [
      { id: "string3", at: { part: "neck", offset: { y: 0.01, z: 0.01 }, turn: { x: 90 } } },
      { id: "string2", at: { part: "neck", offset: { y: -0.01, z: 0.01 }, turn: { x: 90 } } },
      { id: "fret4", at: { part: "neck", offset: { x: -0.07, z: 0.01 }, turn: { y: 90 } } },
      { id: "fret5", at: { part: "neck", offset: { x: -0.05, z: 0.01 }, turn: { y: 90 } } },
      { id: "along", at: { part: "neck", offset: { x: -0.05, z: 0.01 } } },
      stop("string3Fret4", "string3", parallel ? "along" : "fret4"),
      stop("string2Fret5", "string2", "fret5"),
    ],
    physics: { mass: 0.5, material: "wood" },
  };
}
