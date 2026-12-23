import { AutoMovieArchetypeSeat } from "@automovie/archetypes";
import type { IAutoMovieMotionFrameTarget } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  actingAt, actingDuring, actingEvent, actingOrder,
} from "../../../../executable/cases/feature/actingCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import {
  AutoMovieMotionHumanLounge as Lounge, AutoMovieMotionHumanObject, AutoMovieMotionHumanSeatedTransitions,
} from "../../../../index";
import { here } from "../../../../internal/test/here";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

const session = motionSession.file();
const location = here();

/** A site of the armchair. */
const site = (name: string): IAutoMovieMotionFrameTarget => ({ type: "site", entity: "chair", site: name });

/** The sitting surface below the crease of the knee, and how far behind the ankles the chair stands, metres. */
const SEATS = {
  "m-average": { seatHeight: 0.45, behind: 0.36 },
  "f-small": { seatHeight: 0.4, behind: 0.33 },
} as const;

/** Play a lounging in an armchair the performer sat down in before. */
function findings(
  name: string,
  body: "m-average" | "f-small",
  props: Lounge.ILounge,
  promises: readonly IMotionFeaturePromise[],
): string[] {
  const { clock, operation } = Lounge.prepareLounge(props);
  const { seatHeight, behind } = SEATS[body];
  return playHumanOperand({
    name, location, performers: [{ subject: "a", body }], phases: clock,
    props: [AutoMovieMotionHumanObject.prop({
      id: "chair", location,
      subject: AutoMovieArchetypeSeat.create({ location, kind: "armchair", mass: 22, seatWidth: 0.48, seatHeight }, 1),
      frame: { position: { x: 0, y: 0, z: -behind }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      fixed: true,
    })],
    before: (chain) => chain.play({
      id: "sit", location,
      ...AutoMovieMotionHumanSeatedTransitions.sit({
        seat: { type: "site", entity: "chair", site: "seat" }, descent: 0.9, forward: 0.6, settle: 0.5, hold: 0.5,
      }),
    }),
    declare: () => [operation],
    promises,
  }, session);
}

describe("AutoMovieMotionHumanLounge", () => {
  test("the back comes to the backrest and leaves it again, the seat bones staying on the seat", () => {
    for (const body of ["m-average", "f-small"] as const)
      assert.deepEqual(findings(`lounge-${body}`, body, {
        base: "seated", posture: { pitch: -22, joints: {} }, settle: 0.9, hold: 2, leave: 0.8,
        against: [{ effector: { type: "back" }, on: site("back") }],
      }, [
        actingOrder("lounging", "leaving"),
        { type: "last", from: actingEvent("start"), to: actingEvent("lounging"), minimum: 0.9 - 1e-6, maximum: 0.9 + 1e-6 },
        { type: "last", from: actingEvent("lounging"), to: actingEvent("leaving"), minimum: 2 - 1e-6, maximum: 2 + 1e-6 },
        // The chest goes back over a pelvis that stays, and comes forward again.
        {
          type: "travel", point: { type: "joint", bone: "upperChest" }, along: { x: 0, y: 0, z: -1 },
          from: actingEvent("start"), to: actingEvent("lounging"), minimum: 0.05,
        },
        {
          type: "travel", point: { type: "joint", bone: "upperChest" }, along: { x: 0, y: 0, z: 1 },
          from: actingEvent("leaving"), to: actingEvent("end"), minimum: 0.05,
        },
        { type: "contact", part: "back", with: "chair", open: true, during: actingDuring("lounging", "leaving") },
        { type: "contact", part: "seat", with: "chair", open: true, during: actingAt("start", "lounging", "leaving", "end") },
        { type: "end", base: "seated" },
      ]), [], body);
  });

  test("a leg stretches out to its place on the floor and draws back, the other foot staying", () => {
    const ahead = { x: 0, y: 0, z: 1 };
    assert.deepEqual(findings("lounge-stretched-leg", "m-average", {
      base: "seated", posture: { pitch: -10, joints: {} }, settle: 0.9, hold: 1, leave: 0.8,
      feet: {
        left: {
          on: { type: "world", transform: { position: { x: 0.12, y: 0, z: 0.45 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
          lift: 0.03,
        },
      },
    }, [
      {
        type: "travel", point: { type: "region", region: "soleLeft" }, along: ahead,
        from: actingEvent("start"), to: actingEvent("lounging"), minimum: 0.1,
      },
      {
        type: "travel", point: { type: "region", region: "soleLeft" },
        from: actingEvent("start"), to: actingEvent("end"), maximum: 0.02,
      },
      {
        type: "travel", point: { type: "region", region: "soleRight" },
        from: actingEvent("start"), to: actingEvent("lounging"), maximum: 0.002,
      },
      { type: "contact", part: "leftFoot", open: true, during: actingDuring("lounging", "leaving") },
    ]), []);
  });

  test("a standing body leans its back on a wall for as long as the clock of its caller says", () => {
    for (const body of ["m-average", "f-small"] as const)
      assert.deepEqual(playHumanOperand({
        name: `lounge-wall-${body}`, location, performers: [{ subject: "a", body }],
        phases: [
          { name: "coming", length: 0.8 }, { name: "lounging", length: 1.5, event: true },
          { name: "leaving", length: 0.8, event: true },
        ],
        declare: () => [Lounge.bear({
          base: "standing", posture: { pitch: -8, joints: {} },
          against: [{
            effector: { type: "back" },
            // The wall stands 0.25 m behind the heels' mark and faces the way the body does.
            on: {
              type: "world",
              transform: { position: { x: 0, y: 1.25, z: -0.25 }, rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } },
            },
          }],
        })],
        promises: [
          actingOrder("lounging", "leaving"),
          { type: "contact", part: "back", open: true, during: actingDuring("lounging", "leaving") },
          { type: "contact", part: "back", open: false, during: actingAt("start") },
          ...(["soleLeft", "soleRight"] as const).map((region): IMotionFeaturePromise => ({
            type: "travel", point: { type: "region", region },
            from: actingEvent("start"), to: actingEvent("lounging"), maximum: 0.002,
          })),
          { type: "end", base: "standing" },
        ],
      }, session), [], body);
  });

  test("a hand laid on a place past the arm is refused on its arm", () => {
    assert.deepEqual(findings("lounge-past-the-arm", "m-average", {
      base: "seated", posture: { pitch: -10, joints: {} }, settle: 0.9, hold: 1,
      wraps: [{
        side: "right",
        on: { type: "world", transform: { position: { x: 0, y: 1, z: 6 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      }],
    }, [{ type: "refuse", axis: "right" }]), []);
  });
});
