import type { IAutoMovieRig, IAutoMovieRigJoint, IAutoMovieRigLink } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { STAGE_LOCATION as location } from "../../internal/test/staging/STAGE_LOCATION";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { onPart } from "../../internal/statement/onPart";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { playActs } from "../../internal/test/staging/playActs";
import { AutoMovieMotionClosing } from "./AutoMovieMotionClosing";

const STILL = { x: 0, y: 0, z: 0, w: 1 };
const SIDES = [{ id: "left", sign: 1 }, { id: "right", sign: -1 }] as const;

/** Two jaws that slide toward each other. The value of each is the distance of its face from the middle. */
const VICE: IAutoMovieRig = {
  type: "rig", id: "vice", location,
  links: [{ id: "bed", mass: null, solids: [] }, ...SIDES.map(({ id, sign }): IAutoMovieRigLink => ({
    id: `${id}Jaw`, mass: { mass: 0.2, centre: ORIGIN, moments: { x: 1e-4, y: 1e-4, z: 1e-4 }, products: ORIGIN },
    solids: [{ kind: "box", id: `${id}Hull`, material: "steel", halfExtents: { x: 0.01, y: 0.03, z: 0.03 }, transform: { position: { x: 0.01 * sign, y: 0, z: 0 }, rotation: STILL } }],
  }))],
  materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
  joints: SIDES.map(({ id, sign }): IAutoMovieRigJoint => ({
    id, parent: "bed", child: `${id}Jaw`, frame: { position: ORIGIN, rotation: STILL },
    motion: { type: "axes", axes: [{ id: "along", motion: "slide", direction: { x: sign, y: 0, z: 0 }, range: { least: 0, most: 0.1 }, rest: 0.08 }] },
  })),
};

describe("Members that close and members that stand between others", (): void => {
  const member = (id: string, later: number) => ({ solid: { body: "vice", part: `${id}Jaw` }, by: [{ body: "vice", of: id }] as const, later, spread: 0.001 });

  // The hold is never over, so a way to open says nothing about it.
  const never: AutoMovieMotionClosing.IClose.IParting = { begins: 0.4, solid: 0.2, bends: [{ coordinate: { body: "vice", of: "left" }, value: 0.09, spread: 0.001 }] };
  test.each<[number, AutoMovieMotionClosing.IClose.IParting | null]>([[0.02, null], [0.045, never]])("each jaw stops at a block of %d m, the second one later", (half, parts): void => {
    const played = playActs({
      seconds: 2,
      bodies: [
        { id: "vice", location, rig: VICE, fixed: true, start: { in: { type: "world" }, place: { position: ORIGIN, rotation: STILL } } },
        placeBox({ id: "block", half: { x: half, y: 0.05, z: 0.05 }, mass: null, at: ORIGIN }),
      ],
      statements: [AutoMovieMotionClosing.close({
        id: "grips", location, from: STAGE_START, on: { bodies: ["block"] }, arrives: 0.4, closes: 0.6, depth: 0.001, lasts: null,
        opens: [{ coordinate: { body: "vice", of: "left" }, value: 0.09, spread: 0.001 }, { coordinate: { body: "vice", of: "right" }, value: 0.07, spread: 0.001 }],
        members: [member("left", 0), member("right", 0.2)], parts,
      })],
    });
    assertNear(played.second("grips/closed"), 1, "closed");
    assertNear(played.value("vice", "left", 0.4), 0.09, "left open");
    assertNear(played.value("vice", "right", 0.4), 0.07, "right open");
    for (const second of [1, 1.5, 2]) assertNear(played.value("vice", "left", second), half, `left at ${second}`, 0.0021);
    for (const second of [1.2, 1.5, 2]) assertNear(played.value("vice", "right", second), half, `right at ${second}`, 0.0021);
    assert.ok(played.value("vice", "right", 1) > half + 0.001, "the second one is still on its way");
    for (let step = 0; step <= 100; step++) for (const { id } of SIDES) assert.ok(played.value("vice", id, step / 50) >= half - 0.0021, `${id} goes in at ${step / 50}`);
  });

  test("jaws begin to open before the hold is over and stand open at its end", (): void => {
    const half: number = 0.03;
    const played = playActs({
      seconds: 2.5,
      bodies: [
        { id: "vice", location, rig: VICE, fixed: true, start: { in: { type: "world" }, place: { position: ORIGIN, rotation: STILL } } },
        placeBox({ id: "block", half: { x: half, y: 0.05, z: 0.05 }, mass: null, at: ORIGIN }),
      ],
      statements: [AutoMovieMotionClosing.close({
        id: "grips", location, from: { ...STAGE_START, offset: 0.2 }, on: { bodies: ["block"] }, arrives: 0.3, closes: 0.5, depth: 0.001, lasts: 1,
        opens: [{ coordinate: { body: "vice", of: "left" }, value: 0.09, spread: 0.001 }, { coordinate: { body: "vice", of: "right" }, value: 0.07, spread: 0.001 }],
        members: [member("left", 0), member("right", 0.2)],
        parts: {
          begins: 0.4, solid: 0.2,
          bends: [{ coordinate: { body: "vice", of: "left" }, value: 0.06, spread: 0.001 }, { coordinate: { body: "vice", of: "right" }, value: 0.09, spread: 0.001 }],
        },
      })],
    });
    assertNear(played.second("grips/end"), 2, "end");
    for (const { id } of SIDES) {
      for (const second of [0, 0.1, 0.2]) assertNear(played.value("vice", id, second), 0.08, `${id} rests before the act at ${second}`);
      for (const second of [1.3, 1.6]) assertNear(played.value("vice", id, second), half, `${id} is closed at ${second}`, 0.0021);
      assert.ok(played.value("vice", id, 1.8) > half + 0.003, `${id} is on its way`);
    }
    assertNear(played.value("vice", "left", 2), 0.06, "left open again");
    assertNear(played.value("vice", "right", 2), 0.09, "right open again");
  });

  test("a member stands in the middle of its gap and goes with it", (): void => {
    const post = (id: string, x: number) => placeBox({ id, half: { x: 0.02, y: 0.1, z: 0.02 }, mass: 1, at: { x, y: 0.7, z: 0.7 }, velocity: { x: 0, y: 0, z: 0.05 } });
    const played = playActs({
      seconds: 2, gravity: 0, bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN }), post("one", -0.05), post("two", 0.15)],
      statements: [AutoMovieMotionClosing.thread({
        id: "threads", location, from: STAGE_START, arrives: 1, lasts: null,
        members: [{
          frame: onPart("arm", "tip"), gap: [onPart("one", "middle"), onPart("two", "middle")], by: ["turn", "lift", "bend"].map((of) => ({ body: "arm", of })),
          // The turns are absent, which leaves them open.
          hold: { x: { type: "held", value: 0 }, y: { type: "held", value: 0 }, z: { type: "held", value: 0 } },
        }],
      })],
    });
    for (const second of [1, 1.5, 2]) {
      assertNear(distanceOf(played.frame("arm", "tip", second).position, { x: 0.05, y: 0.7, z: 0.7 + 0.05 * second }), 0, `gap at ${second}`);
    }
  });
});
