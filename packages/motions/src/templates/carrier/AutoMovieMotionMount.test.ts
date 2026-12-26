import type { IAutoMovieDirections, IAutoMovieFrameReference } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ZERO } from "../../internal/statement/ZERO";
import { bounded } from "../../internal/statement/bounded";
import { onPart } from "../../internal/statement/onPart";
import { sum } from "../../internal/statement/sum";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { drawActs } from "../../internal/test/staging/drawActs";
import { findStatement } from "../../internal/test/staging/findStatement";
import { placeBox } from "../../internal/test/staging/placeBox";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { limbsOf } from "../../internal/whole-body/limbsOf";
import { tilted } from "../../internal/whole-body/tilted";
import type { IAutoMovieMotionJoin } from "../../primitives/act/IAutoMovieMotionJoin";
import type { IAutoMovieMotionBody } from "../IAutoMovieMotionBody";
import { AutoMovieMotionMount } from "./AutoMovieMotionMount";

useStageCompiler();

const SEAT: IAutoMovieFrameReference = onPart("horse", "seat");
const STEP: IAutoMovieMotionJoin = { a: onPart("horse", "leftStirrup"), b: onPart("a", "leftToePads") };
const RESTS: IAutoMovieMotionJoin = { a: onPart("horse", "rightStirrup"), b: onPart("a", "rightToePads") };
const HOLDS: readonly IAutoMovieMotionJoin[] = [{ a: onPart("horse", "mane"), b: onPart("a", "leftPalm") }];

const seatHoldOf = (body: IAutoMovieMotionBody): IAutoMovieDirections => {
  const play = bounded(limbsOf(body).leg(0.054));
  return { ...tilted(50), x: play, y: ZERO, z: play, turnY: bounded(20) };
};
const footHoldOf = (body: IAutoMovieMotionBody): IAutoMovieDirections => {
  const play = bounded(limbsOf(body).leg(0.054));
  return { ...tilted(15), x: play, y: ZERO, z: play, turnY: bounded(30) };
};
const STEP_MOUNT_TIMES: AutoMovieMotionMount.IMountTimes = { holds: 0.8, steps: 0.8, rises: 0.8, behind: 0.416, over: 0.32, planted: 0.416, seated: 0.448 };
const PLAIN_MOUNT_TIMES: AutoMovieMotionMount.IMountTimes = { holds: 1.092, behind: 0.44408, over: 0.3416, planted: 0.44408, seated: 0.47824 };
const DISMOUNT_TIMES: AutoMovieMotionMount.IDismountTimes = { rises: 1, over: 0.6, behind: 0.48, down: 0.72, lands: 0.6, stands: 0.6 };
const LANDING: AutoMovieMotionMount.ILanding = { out: 0.42, otherAhead: -0.12, sideAhead: 0.12, hipsAhead: 0 };

const MOUNTED = AutoMovieMotionMount.mount({
  id: "mounts", from: STAGE_START, body: "a", on: SEAT, side: "left", holds: HOLDS, step: STEP, rests: RESTS,
  clears: 0.1, mount: "horse", seatHold: seatHoldOf("a"), times: STEP_MOUNT_TIMES,
});
const DISMOUNTED = AutoMovieMotionMount.dismount({
  id: "dismounts", from: STAGE_START, body: "a", on: SEAT, side: "left", holds: HOLDS, step: STEP, rests: RESTS,
  clears: 0.1, mount: "horse", seatHold: seatHoldOf("a"), footHold: footHoldOf("a"), onto: ["ground"], times: DISMOUNT_TIMES, landing: LANDING,
});

test("seating and landing approach their contact patches from outside the outline", (): void => {
  // Keep the two contacts emitted by the template. A single free pad can approach
  // either destination without any constraint from a second hand, foot or joint.
  // The mount and what the rider lands on are two bodies, as a horse and its ground are.
  const body = { id: "pad", names: { seat: "bottom", leftSole: "bottom", rightSole: "bottom" } } as const;
  const check = (landing: boolean, scale: number, beside: boolean, limited: boolean) => {
    const base = {
      id: "traverse", body, from: STAGE_START, side: "left" as const, holds: [...HOLDS, ...HOLDS],
      step: STEP, rests: RESTS, clears: 0.1, mount: "mount", seatHold: seatHoldOf(body), on: onPart("mount", "top"),
    };
    const contact = landing
      ? findStatement(AutoMovieMotionMount.dismount({
        ...base, times: DISMOUNT_TIMES, footHold: footHoldOf(body), onto: ["ground"], landing: { ...LANDING, out: 0, otherAhead: 0 },
      }), "way/goes/way/touch4", "relation")
      : findStatement(AutoMovieMotionMount.mount({ ...base, times: STEP_MOUNT_TIMES }), "way/goes/way/touch8", "relation");
    const from = { ...STAGE_START, offset: 1 };
    const pad = placeBox({
      id: "pad", half: { x: 0.06 * scale, y: 0.5 * scale, z: 0.1 * scale }, mass: 1,
      at: { x: beside ? 0.4 * scale : 0, y: scale, z: 0 },
    });
    const size = (landing ? 1 : 0.12) * scale;
    const under = placeBox({
      id: landing ? "ground" : "mount", half: { x: size, y: scale, z: size }, mass: null, at: { x: 0, y: -scale, z: 0 },
    });
    // The rider comes down from a mount, whose seat is straight above the place where a foot lands.
    const above = landing
      ? [placeBox({ id: "mount", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, at: { x: 0, y: 3 * scale, z: 0 } })]
      : [];
    const { played, errors } = drawActs({
      seconds: 1.5, gravity: 0, bodies: scale === 1 ? [pad, under, ...above] : [...above, under, pad],
      statements: [{
        ...contact,
        during: { type: "interval", from, to: null },
        // In the whole act the beats before it lead the foot. Alone the pad sets out at the begin.
        begin: { ...contact.begin, over: 0, approach: { from: STAGE_START } },
        ...(limited ? {} : { hold: { ...contact.hold, x: ZERO, z: ZERO } }),
      }],
    });
    const positions = [1, 1.25, 1.5].map((t) => played.frame("pad", "bottom", t, "left").position);
    return { landing, scale, beside, limited, positions, errors: errors.map(({ reason }) => reason) };
  };
  const rows = [true, false].flatMap((landing) => [1, 2].flatMap((scale) => [true, false].flatMap((beside) =>
    [true, false].map((limited) => check(landing, scale, beside, limited)))));
  const detail: string = JSON.stringify(rows);
  for (const { scale, limited, positions, errors } of rows) {
    assert.deepEqual(errors, [], detail);
    for (const { x, y, z } of positions) {
      const width = limited ? 0.027 * scale : 0;
      assert.ok(Math.abs(x) <= width + 0.001 && Math.abs(z) <= width + 0.001, detail);
      assertNear(y, 0, detail);
    }
  }
});

describe("Mounting and dismounting astride", (): void => {
  test("rises over a step with open height and a straight standing knee", (): void => {
    for (const [group, beat] of [[MOUNTED, 2], [DISMOUNTED, 0]] as const) {
      const root = findStatement(group, `way/goes/way/rootAt${beat}`, "goal");
      assert.ok(root.aim.type === "frame");
      assert.deepEqual(root.aim.in, { type: "aligned", place: STEP.a, attitude: SEAT });
      assert.deepEqual([root.aim.hold?.x, root.aim.hold?.y, root.aim.hold?.z], [{ type: "held", value: 0 }, { type: "open" }, { type: "held", value: 0 }]);

      const knee = findStatement(group, `way/goes/way/bend0At${beat}`, "goal");
      assert.ok(knee.aim.type === "measure");
      assert.deepEqual(knee.aim.measure, { type: "coordinate", coordinate: { body: "a", of: "leftLowerLeg", axis: "flexion" } });
      assert.deepEqual(knee.aim.within, { least: 0, most: 0 });
    }
  });

  test("scales seated and landing foot bounds by leg length", (): void => {
    const legBound = {
      type: "bounded",
      least: { type: "length", from: onPart("a"), to: onPart("a", "leftSole"), share: sum({ value: 0.054, factor: -1 }) },
      most: { type: "length", from: onPart("a"), to: onPart("a", "leftSole"), share: 0.054 },
    } as const;

    const seated = findStatement(MOUNTED, "way/goes/way", "group").statements.find((statement) =>
      statement.type === "relation" && statement.a.type === "body" && statement.a.body === "horse" && statement.a.frame === "seat");
    const landing = findStatement(DISMOUNTED, "way/goes/way", "group").statements.find((statement) =>
      statement.type === "relation" && statement.a.type === "projected");
    for (const contact of [seated, landing]) {
      assert.ok(contact?.type === "relation");
      assert.deepEqual(contact.hold?.x, legBound);
      assert.deepEqual(contact.hold?.z, legBound);
    }
  });

  test("keeps the free leg clear of the mount by the stated margin and respects remapped parts", (): void => {
    const body = { id: "bot", names: { rightUpperLeg: "rThigh", rightLowerLeg: "rShin", rightFoot: "rFoot" } } as const;
    const mounted = AutoMovieMotionMount.mount({
      id: "mounts", from: STAGE_START, body, on: SEAT, side: "left",
      holds: [{ a: onPart("horse", "mane"), b: onPart(body, "leftPalm") }], step: null,
      rests: { a: onPart("horse", "rightStirrup"), b: onPart(body, "rightToePads") },
      clears: 0.14, mount: "horse", seatHold: seatHoldOf(body), times: PLAIN_MOUNT_TIMES,
    });
    const clear = findStatement(mounted, "way/clears/way/clear", "meeting");
    assert.deepEqual(clear.law, { type: "clear", margin: 0.14, yields: "a" });
    assert.deepEqual(clear.a, {
      bodies: ["bot"],
      only: [
        { body: "bot", part: "rThigh" },
        { body: "bot", part: "rShin" },
        { body: "bot", part: "rFoot" },
      ],
    });
    assert.deepEqual(clear.b, { bodies: ["horse"] });
  });

  test("follows the order of a rider, who sits last and stands last", (): void => {
    const moments = (group: typeof MOUNTED) => group.statements.flatMap((one) => one.type === "instant" ? [one.id] : []);
    assert.deepEqual(moments(MOUNTED), ["begin", "holds", "steps", "rises", "behind", "over", "planted", "seated", "end"]);
    assert.deepEqual(moments(DISMOUNTED), ["begin", "rises", "over", "behind", "down", "lands", "stands", "end"]);
  });
});
