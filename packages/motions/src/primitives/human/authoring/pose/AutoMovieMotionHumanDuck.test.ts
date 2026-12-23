import type { IAutoMovieMotionPerformance } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { actingAt, actingDuring, actingEvent } from "../../../../executable/cases/feature/actingCase";
import type { IMotionFeaturePoint } from "../../../../executable/cases/feature/IMotionFeaturePoint";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { AutoMovieMotionHumanDuck as Duck } from "../../../../index";
import { here } from "../../../../internal/test/here";
import { humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { F_SMALL } from "../../../../internal/test/people/F_SMALL";
import { M_AVERAGE } from "../../../../internal/test/people/M_AVERAGE";

const location = here();
const CROWN: IMotionFeaturePoint = { type: "region", region: "crown" };
const UP = { x: 0, y: 1, z: 0 } as const;

/** A body, and a beam at the height of its forehead. */
const BEAMS = [
  ["m-average", M_AVERAGE.params.body.anatomy.stature! * 0.93],
  ["f-small", F_SMALL.params.body.anatomy.stature! * 0.93],
] as const;

/** The underside of a beam at this height over the performer, +Y down from it. */
const beam = (height: number) => ({
  type: "world" as const,
  transform: { position: { x: 0, y: height, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } },
});

/** Crouch under a beam at a share of the body's own height and list what is broken. */
function passed(body: string, height: number, depth: number, promises: readonly IMotionFeaturePromise[]): string[] {
  return playHumanOperand({
    name: `duck-${body}-${depth}`, location, promises,
    performers: [{ subject: "a", body }],
    phases: [{ name: "down", length: 0.8 }, { name: "under", length: 0.6, event: true }, { name: "up", length: 0.8, event: true }],
    declare: () => Duck.pass<"down" | "under" | "up" | "start" | "end">({
      edge: beam(height), margin: 0.05, start: "under", end: "up",
      by: {
        depth, pitch: 20, start: "start", end: "end",
        rise: { start: "start", end: "under" }, fall: { start: "up", end: "end" },
      },
    }),
  });
}

describe("AutoMovieMotionHumanDuck", () => {
  test("pass takes each head under a beam it would strike, and up again", () => {
    for (const [body, height] of BEAMS)
      assert.deepEqual(passed(body, height, 0.35, [
        // Upright, the crown is above the beam.
        { type: "past", point: CROWN, of: { type: "world", point: { x: 0, y: height, z: 0 } }, along: UP, during: actingAt("start", "end"), minimum: 0.02 },
        {
          type: "past", point: CROWN, of: { type: "world", point: { x: 0, y: height - 0.05, z: 0 } }, along: UP,
          during: actingDuring("under", "up"), maximum: 0,
        },
        { type: "travel", point: { type: "joint", bone: "hips" }, measure: "height", from: actingEvent("start"), to: actingEvent("under"), maximum: -0.3 },
      ]), [], body);
  });

  test("pass refuses a crouch too shallow for the beam", () => {
    for (const [body, height] of BEAMS)
      assert.match(passed(body, height, 0.02, [{ type: "end", base: "standing" }]).join(), /clear|gap|crown|forehead|headBack/, body);
  });

  test("under declares a keepClear operation over head regions, admits in a program and refuses a passage the body cannot clear", () => {
    const edge = beam(1.5);
    const duck = Duck.under<"pass" | "rise">({ edge, start: "pass", end: "rise", margin: 0.05 });
    assert.deepEqual(duck, {
      type: "keepClear",
      props: {
        regions: ["crown", "forehead", "headBack"],
        obstacle: { type: "surface", frame: edge },
        gap: 0.05,
        start: "pass",
        end: "rise",
      },
    });

    const performance: IAutoMovieMotionPerformance = {
      type: "performance",
      id: "duck-under",
      location,
      performers: [
        humanPerformer(location, "a", [{
          name: "duck",
          law: {
            type: "human",
            timing: { type: "input" },
            base: { type: "entered", props: {} },
            parts: [{ type: "input", operation: "keepClear", name: "duck" }],
            policy: {},
          },
          binding: {
            timing: {
              phases: [
                { name: "wait", length: 0.6, fixed: true, event: false },
                { name: "pass", length: 0.8, fixed: true },
                { name: "rise", length: 1, fixed: true },
              ],
            },
            operands: { duck },
          },
        }]),
      ],
    };
    const [action] = performance.performers[0]!.actions;
    assert.ok(action?.program.type === "program");
    const compiled = motionSession().motion.author.program(action.program);
    if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));

    const prepared = motionSession().motion.author.prepare(performance);
    assert.equal(prepared.success, false);
    // The keep only certifies: the body standing still cannot clear an edge
    // at head height, so the compiler refuses the passage.
    assert.ok(prepared.errors.some((error) => error.kind === "clearance"));
  });
});
