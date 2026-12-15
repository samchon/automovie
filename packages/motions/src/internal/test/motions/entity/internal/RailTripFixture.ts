import assert from "node:assert/strict";
import { AutoMovieCoreMotionPath } from "@automovie/core";
import type { IAutoMovieEntity, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieMotionRail } from "../../../../../primitives/entity/vehicle/AutoMovieMotionRail";

/** Rigid cars, straight tracks and one run shared by the rail trip suites. */
export namespace RailTripFixture {
  /** A rigid car body with no articulated links. */
  export function car(id: string): IAutoMovieEntity<"body"> {
    return {
      id,
      profile: null,
      rig: {
        id,
        bones: [
          {
            bone: "body",
            parent: null,
            rest: {
              translation: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
              scale: { x: 1, y: 1, z: 1 },
            },
            joint: { type: "fixed" },
          },
        ],
      },
      bodies: [],
      sites: [],
      slots: [],
      effectors: [],
    };
  }

  /** A track through the points, failing the test when the path refuses. */
  export function track(points: IAutoMovieVector3[], closed?: boolean): AutoMovieCoreMotionPath.IPrepared {
    const path = AutoMovieCoreMotionPath.prepare({ points, join: "straight", ...(closed ? { closed } : {}) });
    assert.ok(path.success);
    return path.value;
  }

  /** A model origin 1 m behind its track frame. */
  export const BEHIND: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: -1 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };

  /** A 12 m straight track along +z. */
  export const LINE: AutoMovieCoreMotionPath.IPrepared = track([
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: 12 },
  ]);

  /** A run from 4 m to 10 m starting at 2 s. */
  export const RUN: AutoMovieMotionRail.ITrip["run"] = { start: 2, from: 4, to: 10, rate: 6, acceleration: 3, jerk: 6 };

  /** A 2 m lead car 0.5 m ahead of a 1.5 m tail car. */
  export const CARS: AutoMovieMotionRail.ICar<"body">[] = [
    { entity: car("head"), length: 2, gap: 0.5, mount: BEHIND },
    { entity: car("tail"), length: 1.5 },
  ];

  /** Whether two points agree within 1 nm. */
  export function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): boolean {
    return Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-9;
  }
}
