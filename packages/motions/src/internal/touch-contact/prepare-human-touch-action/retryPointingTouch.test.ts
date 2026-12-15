import { nclose, vclose } from "@automovie/config";
import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { retryPointingTouch } from "./retryPointingTouch";
import { touchLegAlternatives } from "./touchLegAlternatives";

function tip(side: AutoMovieHumanSide): IAutoMovieMotionHumanEffectorGoal {
  return {
    target: { type: "root" },
    effector: { type: "hand", side, surface: "indexTip" },
    align: "contact",
    freedom: { type: "cone", axis: { x: 0, y: 1, z: 0 }, from: 0, to: 60 },
  };
}

test("both wrists move outward without changing the tip, release line or legal slopes", (): void => {
  const legs: ReturnType<typeof touchLegAlternatives> = touchLegAlternatives(0.1, 0.04, true, true);
  for (const side of ["left", "right"] as const) {
    const goal: IAutoMovieMotionHumanEffectorGoal = tip(side);
    let calls: number = 0;
    const result: number | undefined = retryPointingTouch(
      side,
      goal,
      legs,
      (
        _label: string,
        directed: IAutoMovieMotionHumanEffectorGoal,
        leg?: (typeof legs)[number],
      ): number => {
        ++calls;
        assert.ok(leg && nclose(leg.approach, 0.04, 0) && nclose(leg.retreat, 0.04, 0));
        assert.equal(directed.target, goal.target);
        assert.ok(directed.offset && directed.approach && directed.freedom?.type === "cone");
        assert.ok(vclose(directed.offset.position, { x: 0, y: 0, z: 0 }, 0));
        const outward: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
          directed.offset.rotation,
          { x: 0, y: 1, z: 0 },
        );
        assert.ok(side === "right" ? outward.x > 0 : outward.x < 0);
        const slope: number = Math.acos(outward.y) * 180 / Math.PI;
        assert.ok(nclose(slope - directed.freedom.to, 30, 1e-12));
        assert.ok(nclose(slope + directed.freedom.to, 60, 1e-12));
        const incoming: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
          directed.offset.rotation,
          directed.approach,
        );
        assert.ok(vclose(incoming, { x: 0, y: -1, z: 0 }, 1e-12));
        return 0;
      },
    );
    assert.equal(result, 0);
    assert.equal(calls, 1);
    assert.equal(goal.offset, undefined);
  }
});

test("the wrist follows the elbow's tangent without moving the retreat off the normal", (): void => {
  for (const side of ["left", "right"] as const) {
    const sign: number = side === "right" ? 1 : -1;
    const wrist: IAutoMovieVector3 | undefined = retryPointingTouch(
      side,
      tip(side),
      [],
      (_label: string, directed: IAutoMovieMotionHumanEffectorGoal): IAutoMovieVector3 => {
        assert.ok(directed.offset && directed.approach);
        const incoming: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
          directed.offset.rotation,
          directed.approach,
        );
        assert.ok(vclose(incoming, { x: 0, y: -1, z: 0 }, 1e-12));
        return AutoMovieCoreQuaternion.rotateVector(directed.offset.rotation, { x: 0, y: 1, z: 0 });
      },
      { x: sign * 3, y: 7, z: 4 },
    );
    // The 60-degree cone's outer half is centred at 45 degrees.
    // A 3:4 tangent splits its sideways component into 3/5 and 4/5.
    assert.ok(wrist && vclose(wrist, {
      x: sign * 0.6 * Math.SQRT1_2,
      y: Math.SQRT1_2,
      z: 0.8 * Math.SQRT1_2,
    }, 1e-12));
  }
});

test("the outer wrist direction keeps a folded knuckle behind the fingertip in the receiving plane", (): void => {
  for (const side of ["left", "right"] as const) {
    for (const scale of [0.01, 0.02]) {
      const lead: number = 3 * scale;
      const breadth: number = 4 * scale;
      const goal: IAutoMovieMotionHumanEffectorGoal = tip(side);
      let calls: number = 0;
      retryPointingTouch(side, goal, [], (
        _label: string,
        directed: IAutoMovieMotionHumanEffectorGoal,
      ): true => {
        ++calls;
        assert.ok(directed.offset && directed.freedom?.type === "cone");
        const wrist: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
          directed.offset.rotation, { x: 0, y: 1, z: 0 },
        );
        const extreme: number = Math.acos(wrist.y) + directed.freedom.to * Math.PI / 180;
        // The limiting projected knuckle and index coincide at the 3:4:5 triangle.
        assert.ok(nclose(Math.cos(extreme), 0.8, 1e-12));
        assert.ok(nclose(Math.sin(extreme), 0.6, 1e-12));
        assert.ok(nclose(lead * Math.cos(extreme), breadth * Math.sin(extreme), 1e-12));
        return true;
      }, undefined, { lead, breadth });
      assert.equal(calls, 1);
      assert.ok(goal.freedom?.type === "cone" && nclose(goal.freedom.to, 60, 0));
    }
  }
});

test("the lifted wrist uses its additional normal room once at each inclination", (): void => {
  let trials: number = 0;
  retryPointingTouch("right", tip("right"), [], (
    _label: string,
    directed: IAutoMovieMotionHumanEffectorGoal,
    _path?: ReturnType<typeof touchLegAlternatives>[number],
    lifted?: (height: number) => IAutoMovieMotionHumanEffectorGoal,
  ): true => {
    ++trials;
    assert.ok(lifted);
    assert.equal(lifted(0), directed);
    const raised: IAutoMovieMotionHumanEffectorGoal = lifted(0.01);
    assert.equal(lifted(0.01), raised);
    assert.equal(raised.freedom, directed.freedom);
    assert.equal(raised.target, directed.target);
    assert.ok(raised.offset && raised.approach && raised.freedom?.type === "cone");
    const wrist: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      raised.offset.rotation, { x: 0, y: 1, z: 0 },
    );
    const angle: number = Math.acos(wrist.y) + raised.freedom.to * Math.PI / 180;
    assert.ok(nclose(0.04 * Math.sin(angle) - 0.03 * Math.cos(angle), 0.01, 1e-12));
    assert.ok(vclose(AutoMovieCoreQuaternion.rotateVector(raised.offset.rotation, raised.approach),
      { x: 0, y: -1, z: 0 }, 1e-12));
    const capped: IAutoMovieMotionHumanEffectorGoal = lifted(0.1);
    assert.equal(capped, lifted(0.2));
    assert.ok(capped.offset);
    const high: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      capped.offset.rotation, { x: 0, y: 1, z: 0 },
    );
    assert.ok(nclose(Math.acos(high.y) * 180 / Math.PI + raised.freedom.to, 60, 1e-12));
    return true;
  }, undefined, { lead: 0.03, breadth: 0.04 });
  assert.equal(trials, 1);
});

test("a refused wrist tries each distinct coupled length once and never multiplies mixed paths", (): void => {
  for (const lift of [0, 0.04, 0.1]) {
    const legs: ReturnType<typeof touchLegAlternatives> = touchLegAlternatives(0.1, lift, true, true);
    const calls: boolean[] = [];
    retryPointingTouch(
      "right",
      tip("right"),
      legs,
      (
        _label: string,
        _directed: IAutoMovieMotionHumanEffectorGoal,
        leg?: (typeof legs)[number],
      ): undefined => {
        calls.push(leg !== undefined);
        return undefined;
      },
    );
    assert.deepEqual(calls, lift === 0.04 ? [true, false] : [false]);
  }
});

test("a fixed direction or preplaced contact never launches a wrist trial", (): void => {
  const goal: IAutoMovieMotionHumanEffectorGoal = tip("left");
  const pinned: readonly IAutoMovieMotionHumanEffectorGoal[] = [
    { ...goal, freedom: { type: "fixed" } },
    { ...goal, freedom: { type: "cone", axis: { x: 0, y: 1, z: 0 }, from: 10, to: 10 } },
    {
      ...goal,
      offset: {
        position: { x: 0, y: 0.02, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
  ];
  for (const contact of pinned)
    assert.equal(retryPointingTouch("left", contact, [], (): never => {
      assert.fail("a restricted goal must retain its own orientation");
    }), undefined);
});
