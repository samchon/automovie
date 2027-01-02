import type { IAutoMovieStagingGroup } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { at } from "../../internal/statement/at";
import { onPart } from "../../internal/statement/onPart";
import { handStrike } from "../../internal/test/staging/handStrike";
import { hindTarget, hoofStrike } from "../../internal/test/staging/hoofStrike";
import { worldAt } from "../../internal/test/staging/worldAt";

const ZERO = { x: 0, y: 0, z: 0 };
const LEVEL = { ...ZERO, w: 1 };
const FLOOR = onPart("ground", "top");
const CONTACT = at("@Strike/contact");
const OPEN = { type: "open" };
const HOLD = { turnX: OPEN, turnY: OPEN, turnZ: OPEN };

function sole(body: string, end: string) {
  return {
    type: "offset", from: onPart(body, end),
    by: { position: ZERO, rotation: { x: 0, y: 0, z: 1, w: 0 } },
  };
}

/** Read the declaration before any rig, clock solver or contact response intervenes. */
function parts({ statements }: IAutoMovieStagingGroup, body: string, delivery: number) {
  assert.deepEqual(statements.slice(0, 5), [
    { type: "instant", id: "begin", bounds: [{ after: at("start"), least: 0, most: 0 }] },
    { type: "instant", id: "turn", bounds: [{ after: at("@Strike/begin"), least: 0.6, most: 0.6 }] },
    { type: "instant", id: "contact", bounds: [{ after: at("@Strike/turn"), least: delivery, most: delivery }] },
    { type: "instant", id: "end", bounds: [{ after: CONTACT, least: 0.4, most: 0.4 }] },
    {
      type: "meeting", id: "touch", during: { type: "interval", from: at("@Strike/begin"), to: null },
      a: { bodies: [body] }, b: { bodies: ["pad"] }, law: { type: "pass" },
    },
  ]);
  const way = statements.at(-1);
  assert.ok(way?.type === "group" && way.id === "way");
  return { bearings: statements.slice(5, -1), goals: way.statements };
}

test.each([0, 0.2, 0.4])("the palm strike keeps its windup and the support intervals for a %d m step", (ahead): void => {
  const front = { x: 0.09, y: 0.01, z: 0.125 };
  const rear = { x: -0.09, y: 0.02, z: -0.125 };
  const target = { x: -0.15, y: 1.3, z: 0.6 };
  const { bearings, goals } = parts(handStrike(front, rear, ahead, worldAt(target)), "person", 0.4);
  const supports = ahead === 0
    ? [["leftSole", 0.09, 0.125, at("start"), null], ["rightSole", -0.09, -0.125, at("start"), null]] as const
    : [
        ["leftSole", 0.09, 0.125, at("start"), at("start", 0.3)],
        ["leftSole", 0.09, { type: "sum", terms: [{ value: 0.125 }, { value: ahead }] }, at("blow/turn"), null],
        ["rightSole", -0.09, -0.125, at("start"), null],
      ] as const;
  assert.deepEqual(bearings, supports.map(([end, x, z, from, to], i) => ({
    type: "relation", id: `bearing${i}`, meet: "frames", during: { type: "interval", from, to },
    a: { type: "offset", from: FLOOR, by: { position: ZERO, rotation: LEVEL }, shift: { x, z } },
    b: sole("person", end),
  })));
  assert.deepEqual(goals, [
    ...([["rightUpperArm", "x", 0.3, -20, 65], ["rightLowerArm", "flexion", 0.2, 110, 40]] as const)
      .map(([of, axis, begins, turn, value], i) => {
        // The seconds before the contact stay the author's, and their sign is a declared factor.
        const start = at("@Strike/contact", { type: "sum", terms: [{ value: begins, factor: -1 }] });
        return {
          type: "base", id: `joint${i}`, body: "person", during: { type: "interval", from: at("@Strike/begin"), to: at("@Strike/end") },
          ramp: start, pace: { type: "eased", passes: 0.7 },
          keys: [
            { at: start, values: [{ of, axis, value: turn }] },
            { at: CONTACT, values: [{ of, axis, value }] },
          ],
        };
      }),
    {
      type: "goal", id: "arrives", when: { type: "moment", at: CONTACT }, approach: { from: at("@Strike/begin") },
      aim: { type: "frame", frame: onPart("person", "rightPalm"), in: worldAt(target), hold: HOLD },
    },
    ...(ahead === 0 ? [] : [{
      type: "goal", id: "swing", required: true,
      when: { type: "moment", at: { type: "between", from: at("start", 0.3), to: at("blow/turn"), share: 0.5 } },
      approach: { from: at("start", 0.3) },
      aim: {
        type: "frame", frame: sole("person", "leftSole"), in: FLOOR,
        tolerance: { distance: 0.001, angle: 0.5 },
        hold: {
          x: { type: "held", value: 0.09 }, y: { type: "held", value: 0.025 },
          z: { type: "held", value: { type: "sum", terms: [{ value: 0.125 }, { value: ahead, factor: 0.5 }] } },
          turnX: { type: "held", value: 0 }, turnY: { type: "held", value: 0 }, turnZ: { type: "held", value: 0 },
        },
      },
    }, {
      type: "goal", id: "clear", required: true,
      when: { type: "interval", from: at("start", 0.3), to: at("blow/turn") },
      aim: {
        type: "frame", frame: sole("person", "leftSole"), in: FLOOR,
        tolerance: { distance: 0.001, angle: 0.5 },
        hold: {
          x: { type: "held", value: 0.09 }, z: OPEN,
          y: { type: "bounded", least: { keys: [
            { at: at("start", 0.3), value: 0, rate: 0 },
            { at: { type: "between", from: at("start", 0.3), to: at("blow/turn"), share: 0.5 }, value: 0.025, rate: 0 },
            { at: at("blow/turn"), value: 0, rate: 0 },
          ] } },
          turnX: { type: "held", value: 0 }, turnY: { type: "held", value: 0 }, turnZ: { type: "held", value: 0 },
        },
      },
    }]),
  ]);
});

test.each([0.52, 1.42])("the kick uses the initial hoof in world axes at height %s", (height) => {
  const target = hindTarget(height);
  assert.deepEqual(target, {
    type: "offset",
    from: {
      type: "aligned", place: { type: "held", frame: onPart("horse", "leftHind"), at: at("start") },
      attitude: { type: "world" },
    },
    by: { position: ZERO, rotation: LEVEL },
    shift: {
      y: { type: "sum", terms: [{ value: height, factor: 0.35 }] },
      z: { type: "sum", terms: [{ value: height, factor: -0.5 }] },
    },
  });
  const { goals: [back, hit] } = parts(hoofStrike(target), "horse", 0.2);
  const shared = { ...target, shared: "@Strike/target" };
  assert.ok(back?.type === "goal" && back.aim.type === "frame" && back.aim.in.type === "offset");
  assert.deepEqual(back.aim.in.from, { type: "held", frame: shared, at: CONTACT });
  assert.ok(hit?.type === "goal" && hit.aim.type === "frame");
  assert.deepEqual(hit.aim.in, shared);
  assert.equal(back.aim.in.from.frame, hit.aim.in);
});

test("the hind hoof approaches backwards at 4 m/s while three hooves keep all six axes", (): void => {
  const target = { x: 0.1, y: 0.35, z: -0.75 };
  const { bearings, goals } = parts(hoofStrike(worldAt(target)), "horse", 0.2);
  const kept = { type: "kept", at: at("@Strike/begin") };
  assert.deepEqual(bearings, ["leftFore", "rightFore", "rightHind"].map((end, i) => ({
    type: "relation", id: `bearing${i}`, meet: "frames", a: FLOOR, b: sole("horse", end),
    during: { type: "interval", from: at("@Strike/begin"), to: at("@Strike/end") },
    hold: { x: kept, y: kept, z: kept, turnX: kept, turnY: kept, turnZ: kept },
  })));
  const frame = onPart("horse", "leftHind");
  const when = { type: "moment", at: CONTACT };
  const sharedTarget = { ...worldAt(target), shared: "@Strike/target" };
  assert.deepEqual(goals, [
    {
      type: "goal", id: "back", when: { type: "moment", at: at("@Strike/turn") }, approach: { from: at("@Strike/begin") },
      aim: {
        type: "frame", frame, hold: HOLD,
        in: {
          type: "offset", from: { type: "held", frame: sharedTarget, at: CONTACT },
          by: { position: ZERO, rotation: LEVEL }, shift: { ...ZERO, z: 0.4 },
        },
      },
    },
    {
      type: "goal", id: "arrives", when, approach: { from: at("@Strike/turn") },
      aim: { type: "frame", frame, in: sharedTarget, hold: HOLD },
    },
    {
      type: "goal", id: "speed", when,
      aim: {
        type: "measure", within: { least: 4, most: 4 }, tolerance: 0.3,
        measure: {
          type: "rate", of: {
            type: "distance", to: frame, along: { ...ZERO, z: 1 },
            from: {
              type: "offset", from: sharedTarget,
              by: { position: ZERO, rotation: { ...LEVEL, align: { ahead: { ...ZERO, z: -1 } } } },
            },
          },
        },
      },
    },
  ]);
});
