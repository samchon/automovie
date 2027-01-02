import type { IAutoMovieQuaternion, IAutoMovieRig } from "@automovie/interface";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/**
 * Pure geometric aircraft rig with nose (`+Z = 4 m`) and symmetric wingtip (`+X = +5 m`,
 * `-X = -5 m`) landmarks for independent heading and bank verification.
 *
 * Declares zero mass (`mass: null`) and zero aerodynamic surfaces.
 */
export function createAircraftRig(id: string): IAutoMovieRig {
  return {
    type: "rig",
    id,
    links: [{ id: "fuselage", mass: null, solids: [] }],
    sites: [
      {
        id: "nose",
        on: { type: "link", id: "fuselage", frame: { position: { x: 0, y: 0, z: 4 }, rotation: IDENTITY } },
        surface: { type: "point" },
      },
      {
        id: "leftWingtip",
        on: { type: "link", id: "fuselage", frame: { position: { x: 5, y: 0, z: 0 }, rotation: IDENTITY } },
        surface: { type: "point" },
      },
      {
        id: "rightWingtip",
        on: { type: "link", id: "fuselage", frame: { position: { x: -5, y: 0, z: 0 }, rotation: IDENTITY } },
        surface: { type: "point" },
      },
    ],
  };
}
