import { AutoMovieGeometrySpace } from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanWalkableFloor,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { actingAt, actingDuring } from "../../../../executable/cases/feature/actingCase";
import type { IMotionFeaturePoint } from "../../../../executable/cases/feature/IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { supportedPlay } from "../../../../internal/play/supportedPlay";
import { here } from "../../../../internal/test/here";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanBase as Base } from "../locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanNavigation as Navigation } from "./AutoMovieMotionHumanNavigation";

const location = here();

function walkableFloor(): IAutoMovieMotionHumanWalkableFloor {
  const corners = (
    x: readonly [number, number],
    z: readonly [number, number],
  ): IAutoMovieVector3[] => [
    { x: x[0], y: 0, z: z[0] },
    { x: x[1], y: 0, z: z[0] },
    { x: x[1], y: 0, z: z[1] },
    { x: x[0], y: 0, z: z[1] },
  ];
  return {
    area: {
      outer: AutoMovieGeometrySpace.footprintRing(corners([-2, 2], [-1, 5])),
      holes: [],
    },
    obstacles: [{ footprint: corners([-0.5, 0.5], [1.5, 2.5]), top: 1 }],
  };
}

/** Walk to a place of the floor with the solid in the way, twice, and list every broken promise. */
function walked(body: string, to: IAutoMovieVector3, promises: readonly IMotionFeaturePromise[]): string[] {
  const route = Base.travel<"walk" | "start" | "end">({
    ...Navigation.walkPath({ floor: walkableFloor(), to }), start: "start", end: "end",
  });
  return playHumanOperand.feature({
    name: `walk-path-${body}-${to.z}`, location, promises,
    performers: [{ subject: "a", body }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      ...supportedPlay({ name: "walk", phases: [{ name: "walk", length: Base.route(route), fixed: true }], base: route, work: [], decisive: "end" }),
      id: "act", location,
    }),
  });
}

const ROOT: IMotionFeaturePoint = { type: "root" };

describe("AutoMovieMotionHumanNavigation", () => {
  test("walkPath gives the travel the place itself and the floor it keeps to", () => {
    const floor = walkableFloor();
    const to: IAutoMovieVector3 = { x: 0, y: 0, z: 4 };
    assert.deepEqual(Navigation.walkPath({ floor, to }), {
      target: { type: "world", transform: { position: to, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      within: floor,
    });
    const mark = { type: "site", entity: "stage", site: "mark" } as const;
    assert.deepEqual(Navigation.walkPath({ floor, to: mark }), { target: mark, within: floor });
  });

  test("walkPath leads each body round the solid between it and its place", () => {
    for (const body of ["m-average", "f-small"])
      assert.deepEqual(walked(body, { x: 0, y: 0, z: 4 }, [
        {
          type: "apart", on: "floor", a: ROOT, b: { type: "world", point: { x: 0, y: 0, z: 4 } },
          during: actingAt("end"), maximum: 0.05,
        },
        // The solid reaches half a metre to each side of its middle and as far ahead and behind.
        {
          type: "apart", on: "floor", a: ROOT, b: { type: "world", point: { x: 0, y: 0, z: 2 } },
          during: actingDuring("start", "end"), minimum: 0.5,
        },
        { type: "end", base: "standing" },
      ]), [], body);
  });

  test("walkPath refuses a place inside the solid", () => {
    assert.deepEqual(walked("m-average", { x: 0, y: 0, z: 2 }, [{ type: "refuse", axis: "target" }]), []);
  });
});
