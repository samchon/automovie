import type { IAutoMovieDirections, IAutoMovieFrameReference } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, expectTypeOf, test } from "vitest";

import { ZERO } from "../../internal/statement/ZERO";
import { at } from "../../internal/statement/at";
import { bounded } from "../../internal/statement/bounded";
import { onPart } from "../../internal/statement/onPart";
import { shifted } from "../../internal/statement/shifted";
import { sum } from "../../internal/statement/sum";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { drawActs } from "../../internal/test/staging/drawActs";
import { findStatement } from "../../internal/test/staging/findStatement";
import { numberOf } from "../../internal/test/staging/numberOf";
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
const STEP_MOUNT_TIMES = { holds: 0.8, steps: 0.8, rises: 0.8, behind: 0.416, over: 0.32, planted: 0.416, seated: 0.448 } satisfies AutoMovieMotionMount.IMountTimes;
const PLAIN_MOUNT_TIMES = { holds: 1.092, behind: 0.44408, over: 0.3416, planted: 0.44408, seated: 0.47824 } satisfies AutoMovieMotionMount.IMountTimes;
const DISMOUNT_TIMES = { rises: 1, over: 0.6, behind: 0.48, down: 0.72, lands: 0.6, stands: 0.6 } satisfies AutoMovieMotionMount.IDismountTimes;
const LANDING = { out: 0.42, otherAhead: -0.12, sideAhead: 0.12, hipsAhead: 0 } satisfies AutoMovieMotionMount.ILanding;
const PASSES = { behind: { out: 0.35, up: 0.3, ahead: -0.75 }, over: { out: -0.3, up: 0.3, ahead: -0.55 } } satisfies AutoMovieMotionMount.IAstride["passes"];

const MOUNTED = AutoMovieMotionMount.mount({
  id: "mounts", from: STAGE_START, body: "a", on: SEAT, side: "left", holds: HOLDS, step: STEP, rests: RESTS,
  passes: PASSES, clears: 0.1, mount: "horse", seatHold: seatHoldOf("a"), times: STEP_MOUNT_TIMES,
});
const DISMOUNTED = AutoMovieMotionMount.dismount({
  id: "dismounts", from: STAGE_START, body: "a", on: SEAT, side: "left", holds: HOLDS, step: STEP, rests: RESTS,
  passes: PASSES, clears: 0.1, mount: "horse", seatHold: seatHoldOf("a"), footHold: footHoldOf("a"), onto: ["ground"], times: DISMOUNT_TIMES, landing: LANDING,
});

test("seating and landing approach their contact patches from outside the outline", (): void => {
  // Keep the two contacts emitted by the template. A single free pad can approach
  // either destination without any constraint from a second hand, foot or joint.
  // The mount and what the rider lands on are two bodies, as a horse and its ground are.
  const body = { id: "pad", names: { seat: "bottom", leftSole: "bottom", rightSole: "bottom" } } as const;
  const check = (landing: boolean, scale: number, beside: boolean, limited: boolean, reverse = scale !== 1, nearFoot = false, back = 0) => {
    const base = {
      id: "traverse", body, from: STAGE_START, side: "left" as const, holds: [...HOLDS, ...HOLDS],
      step: STEP, rests: RESTS, passes: PASSES, clears: 0.1, mount: "mount", seatHold: seatHoldOf(body), on: back === 0 ? onPart("mount", "top") : shifted(onPart("mount", "top"), { z: -back }),
    };
    const contact = landing
      ? findStatement(AutoMovieMotionMount.dismount({
        ...base, times: DISMOUNT_TIMES, footHold: footHoldOf(body), onto: ["ground"], landing: { ...LANDING, out: 0, otherAhead: 0, sideAhead: nearFoot ? 0 : LANDING.sideAhead },
      }), nearFoot ? "way/goes/way/touch6" : "way/goes/way/touch4", "relation")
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
      seconds: 1.5, gravity: 0, bodies: reverse ? [...above, under, pad] : [pad, under, ...above],
      statements: [{
        type: "group",
        id: "mount",
        label: "Mount",
        statements: [{
          ...contact,
          during: { type: "interval", from, to: null },
          // In the whole act the beats before it lead the foot. Alone the pad sets out at the begin.
          begin: { ...contact.begin, over: 0, approach: { from: STAGE_START } },
          ...(limited ? {} : { hold: { ...contact.hold, x: ZERO, z: ZERO } }),
        }],
      }],
    });
    const positions = [1, 1.25, 1.5].flatMap((t) => (["left", "right"] as const).map((side) => played.frame("pad", "bottom", t, side).position));
    return { landing, scale, beside, limited, reverse, nearFoot, back, positions, errors: errors.map(({ reason }) => reason) };
  };
  const rows = [true, false].flatMap((landing) => [1, 2].flatMap((scale) => [true, false].flatMap((beside) =>
    [true, false].map((limited) => check(landing, scale, beside, limited)))));
  // Swap only the body order at the same scale. Exercise both landing contacts
  // and the 9 cm seat offset independently of the order and scale changes.
  for (const landing of [true, false]) rows.push(check(landing, 1, true, false, true));
  rows.push(check(true, 1, true, false, false, true), check(false, 1, true, false, false, false, 0.09));
  const detail: string = JSON.stringify(rows);
  for (const { scale, limited, back, positions, errors } of rows) {
    assert.deepEqual(errors, [], detail);
    for (const { x, y, z } of positions) {
      const width = limited ? 0.027 * scale : 0;
      assert.ok(Math.abs(x) <= width + 0.001 && Math.abs(z + back) <= width + 0.001, detail);
      assertNear(y, 0, detail);
    }
  }
});

describe("Mounting and dismounting astride", (): void => {
  test("a stirrup requires both step beats and a landing, only for the foot above ground", () => {
    type Base = Omit<AutoMovieMotionMount.IAstride, "step">;
    type Down = Base & Pick<AutoMovieMotionMount.IDismount, "onto" | "footHold">;
    type Up = Required<AutoMovieMotionMount.IMountTimes>;
    type Plain = Omit<Up, "steps" | "rises">;
    type Off = Required<AutoMovieMotionMount.IDismountTimes>;
    type Landing = Required<AutoMovieMotionMount.ILanding>;
    type Raised = { step: IAutoMovieMotionJoin };
    type Ground = { step: null };
    expectTypeOf<Base & Raised & { times: Up }>().toExtend<AutoMovieMotionMount.IMount>();
    expectTypeOf<Base & Ground & { times: Plain }>().toExtend<AutoMovieMotionMount.IMount>();
    expectTypeOf<Base & Raised & { times: Omit<Up, "steps"> }>().not.toExtend<AutoMovieMotionMount.IMount>();
    expectTypeOf<Base & Raised & { times: Omit<Up, "rises"> }>().not.toExtend<AutoMovieMotionMount.IMount>();
    expectTypeOf<Base & Ground & { times: Up }>().not.toExtend<AutoMovieMotionMount.IMount>();
    expectTypeOf<Down & Raised & { times: Off; landing: Landing }>().toExtend<AutoMovieMotionMount.IDismount>();
    expectTypeOf<Down & Ground & { times: Omit<Off, "lands">; landing: Omit<Landing, "sideAhead"> }>().toExtend<AutoMovieMotionMount.IDismount>();
    expectTypeOf<Down & Raised & { times: Omit<Off, "lands">; landing: Landing }>().not.toExtend<AutoMovieMotionMount.IDismount>();
    expectTypeOf<Down & Raised & { times: Off; landing: Omit<Landing, "sideAhead"> }>().not.toExtend<AutoMovieMotionMount.IDismount>();
    expectTypeOf<Down & Ground & { times: Off; landing: Landing }>().not.toExtend<AutoMovieMotionMount.IDismount>();
  });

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

  test.each([["left", "right", 1], ["right", "left", -1]] as const)("from the %s side the %s sole has its places behind and over the seat, in the frame of the mount", (side, other, out): void => {
    const astride = {
      from: STAGE_START, body: "a", on: SEAT, side, holds: HOLDS, step: STEP, rests: RESTS, passes: PASSES, clears: 0.1, mount: "horse", seatHold: seatHoldOf("a"),
    } as const;
    const up = AutoMovieMotionMount.mount({ ...astride, id: "up", times: STEP_MOUNT_TIMES });
    const down = AutoMovieMotionMount.dismount({ ...astride, id: "down", footHold: footHoldOf("a"), onto: ["ground"], times: DISMOUNT_TIMES, landing: LANDING });
    // The third beat of getting off and the fourth of getting on are behind the seat, with `over` beside each.
    for (const [group, name, beat] of [[up, "behind", 3], [up, "over", 4], [down, "over", 1], [down, "behind", 2]] as const) {
      const { aim, when } = findStatement(group, `way/goes/way/named0At${beat}`, "goal");
      assert.deepEqual(when, { type: "moment", at: { type: "instant", id: `@Passage/${name}` } });
      assert.ok(aim.type === "frame");
      assert.deepEqual([aim.frame, aim.in], [onPart("a", `${other}Sole`), SEAT]);
      const legs = [aim.hold?.x, aim.hold?.y, aim.hold?.z].map((axis) => {
        assert.ok(axis?.type === "held" && typeof axis.value === "object" && "type" in axis.value && axis.value.type === "length");
        return numberOf(axis.value.share);
      });
      // The left is +X, so a place out on the right side has the other sign.
      const place = PASSES[name];
      assert.deepEqual(legs, [out * place.out, place.up, place.ahead]);
    }
  });

  test("scales seated and landing foot bounds by leg length", (): void => {
    const legBound = {
      type: "bounded",
      least: { type: "length", from: onPart("a"), to: onPart("a", "leftSole"), share: sum({ value: 0.054, factor: -1 }) },
      most: { type: "length", from: onPart("a"), to: onPart("a", "leftSole"), share: 0.054 },
    } as const;
    const unwrap = (value: unknown) =>
      typeof value === "object" && value !== null && "type" in value && value.type === "shared" && "number" in value
        ? value.number
        : value;

    const seated = findStatement(MOUNTED, "way/goes/way", "group").statements.find((statement) =>
      statement.type === "relation" && statement.a.type === "body" && statement.a.body === "horse" && statement.a.frame === "seat");
    const landing = findStatement(DISMOUNTED, "way/goes/way", "group").statements.find((statement) =>
      statement.type === "relation" && statement.a.type === "projected");
    for (const contact of [seated, landing]) {
      if (contact?.type !== "relation") assert.fail("expected relation");
      for (const axisHold of [contact.hold?.x, contact.hold?.z]) {
        assert.ok(axisHold?.type === "bounded");
        assert.deepEqual({ type: axisHold.type, least: unwrap(axisHold.least), most: unwrap(axisHold.most) }, legBound);
      }
    }
  });

  test("keeps the free leg clear of the mount by the stated margin and respects remapped parts", (): void => {
    const body = { id: "bot", names: { rightUpperLeg: "rThigh", rightLowerLeg: "rShin", rightFoot: "rFoot" } } as const;
    const mounted = AutoMovieMotionMount.mount({
      id: "mounts", from: STAGE_START, body, on: SEAT, side: "left",
      holds: [{ a: onPart("horse", "mane"), b: onPart(body, "leftPalm") }], step: null,
      rests: { a: onPart("horse", "rightStirrup"), b: onPart(body, "rightToePads") },
      passes: PASSES, clears: 0.14, mount: "horse", seatHold: seatHoldOf(body), times: PLAIN_MOUNT_TIMES,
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

  const moments = (group: typeof MOUNTED) => group.statements.flatMap((one) => one.type === "instant" ? [one.id] : []);

  test("follows the order of a rider, who sits last and stands last", (): void => {
    assert.deepEqual(moments(MOUNTED), ["begin", "holds", "steps", "rises", "behind", "over", "planted", "seated", "end"]);
    assert.deepEqual(moments(DISMOUNTED), ["begin", "rises", "over", "behind", "down", "lands", "stands", "end"]);
  });

  test("without a step its beats are left out, and the foot of that side stands from the begin on", (): void => {
    const astride = {
      from: STAGE_START, body: "a", on: SEAT, side: "left", holds: HOLDS, step: null, rests: RESTS, passes: PASSES, clears: 0.1, mount: "horse", seatHold: seatHoldOf("a"),
    } as const;
    const up = AutoMovieMotionMount.mount({ ...astride, id: "up", times: PLAIN_MOUNT_TIMES });
    const down = AutoMovieMotionMount.dismount({
      ...astride, id: "down", footHold: footHoldOf("a"), onto: ["ground"],
      times: { rises: 1, over: 0.6, behind: 0.48, down: 0.72, stands: 0.6 }, landing: { out: 0.42, otherAhead: -0.12, hipsAhead: 0 },
    });
    assert.deepEqual(moments(up), ["begin", "holds", "behind", "over", "planted", "seated", "end"]);
    assert.deepEqual(moments(down), ["begin", "rises", "over", "behind", "down", "stands", "end"]);
    const always = { type: "interval", from: at("@Passage/begin"), to: null };
    for (const group of [up, down]) {
      const spans = findStatement(group, "way/goes/way", "group").statements.flatMap((one) =>
        one.type === "relation" && /"left(Heel|ToePads|Sole)"/.test(JSON.stringify(one.b)) ? [one.during] : []);
      assert.deepEqual(spans, [always, always], "heel and toes of the left foot");
    }
  });
});
