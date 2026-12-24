import { AutoMovieGeometryFilmToleranceOperations } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPlay,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  actingDuring, actingEvent, actingMoves, actingOrder, actingPast, actingRises,
} from "../../../../executable/cases/feature/actingCase";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { fightPlaces } from "../../../../internal/fight/fightPlaces";
import { here } from "../../../../internal/test/here";
import { motionSession } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanGuard as Guard } from "./AutoMovieMotionHumanGuard";

const session = motionSession.file();
const location = here();
const BODIES = ["m-average", "f-small"] as const;
const SITE = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;

/** Step into the stance, then hold both gloves up. */
function guard(
  lead: AutoMovieHumanSide,
  targets: Guard.IHold<string>["targets"] = fightPlaces.GLOVES,
): IAutoMovieMotionHumanPlay {
  const [feet, ...torso] = Guard.take<string>({
    start: "start", time: "rearSet", end: "set", holdEnd: "end", lead,
    targets: { left: fightPlaces.stance("left", undefined), right: fightPlaces.stance("right", undefined) },
    depth: { type: "knee", degrees: 30 }, tuck: 10, lift: 0.04,
  });
  assert.ok(feet?.type === "footwork");
  return {
    name: "guard",
    law: {
      type: "human", timing: { type: "input" },
      base: { type: "input", operation: "footwork", name: "stance" },
      parts: [{ type: "inputs", name: "layers", over: ["base"] }],
      policy: { decisive: "set" },
    },
    binding: {
      timing: { phases: [
        { name: "step", length: 0.3, fixed: true },
        { name: "rearSet", length: 0.3, fixed: true },
        { name: "set", length: 0.5, fixed: true },
      ] },
      operands: { stance: feet },
      groups: { layers: [...torso, Guard.hold<string>({ targets, start: "start", ready: "set", end: "end", lead })] },
    },
  };
}

function filmed(
  name: string,
  body: IMotionFeatureCase.IPerformer["body"],
  play: IAutoMovieMotionHumanPlay,
  promises: readonly IMotionFeaturePromise[],
): string[] {
  return playHumanOperand.feature({
    name, location, performers: [{ subject: "a", body }],
    composition: AutoMovieMotionHumanChain.subject("a").play({ id: "act", location, ...play }),
    promises,
  }, session);
}

/** A person's own seconds between two blows. The figures are inputs of these cases. */
function between(key: string, novice: number, elite: number): IAutoMovieMotionHumanVariation.IRange {
  return {
    key: `guard.film.${key}`, novice, elite, unit: "s",
    source: { type: "derived", formula: "the two ends that this case states", from: [] },
  };
}
const LONE = between("lone", 0.45, 0.3);
const SAME = between("same", 0.6, 0.5);
const ALTERNATING = between("alternating", 0.4, 0.35);

/** Bring the lead or the rear hand of a guard to its place, as where a blow would land. */
function blow(hand: "lead" | "rear"): IAutoMovieMotionHumanPlay {
  return {
    name: "punch",
    law: {
      type: "human", timing: { type: "input" }, base: { type: "entered", props: {} },
      parts: [{ type: "inputs", name: "arm", over: ["base"] }], policy: {},
    },
    binding: {
      timing: { phases: [
        {
          name: "deliver", event: false,
          length: Guard.delivery({
            family: "punch", contact: "impact", side: Guard.stance(hand),
            lone: LONE, intervals: { same: SAME, alternating: ALTERNATING }, least: 0.1,
          }),
        },
        { name: "impact", length: 0.3, fixed: true },
      ] },
      groups: { arm: [Guard.hold<string>({ targets: fightPlaces.GLOVES, start: "start", ready: "impact", end: "end", lead: "left", hand })] },
    },
  };
}

describe("a guard in the film", () => {
  test("the rear foot is set before the lead one, on either lead and any body, under both raised fists", () => {
    for (const body of BODIES)
      for (const lead of ["left", "right"] as const) {
        const [front, back] = lead === "left" ? (["soleLeft", "soleRight"] as const) : (["soleRight", "soleLeft"] as const);
        assert.deepEqual(filmed(`guard-${lead}-${body}`, body, guard(lead), [
          actingOrder("step", "rearSet", "set"),
          actingMoves(front, "start", "rearSet", { maximum: SITE }),
          actingMoves(back, "start", "rearSet", { minimum: 0.1 }),
          actingMoves(back, "rearSet", "end", { maximum: SITE }),
          actingPast(front, "ahead", back, actingDuring("set", "end"), 0.2),
          { type: "travel", measure: "height", point: { type: "joint", bone: "hips" }, from: actingEvent("start"), to: actingEvent("set"), maximum: -0.01 },
          actingPast("palmLeft", "above", "sternum", actingDuring("set", "end")),
          actingPast("palmRight", "above", "sternum", actingDuring("set", "end")),
          actingMoves("palmLeft", "set", "end", { maximum: SITE }),
        ]), [], `${lead} ${body}`);
      }
  });

  test("the lead a stance left behind chooses the glove that stays up", () => {
    for (const lead of ["left", "right"] as const) {
      const raised = lead === "left" ? "palmLeft" : "palmRight";
      const resting = lead === "left" ? "palmRight" : "palmLeft";
      assert.deepEqual(playHumanOperand({
        name: `guard-entered-${lead}`, location,
        before: (chain) => chain.play({ id: "guard", location, ...guard(lead) }),
        phases: [{ name: "rise", length: 0.5 }, { name: "held", length: 0.5, event: true }],
        declare: () => [Guard.hold<string>({ targets: fightPlaces.GLOVES, start: "start", ready: "held", end: "end", hand: "lead" })],
        promises: [
          actingPast(raised, "above", "sternum", actingDuring("held", "end")),
          actingRises(resting, "start", "end", { maximum: -0.1 }),
        ],
      }, session), [], lead);
    }
  });

  test("a glove sent past the arm is refused", () => {
    const far: Guard.IGlove = {
      fist: { type: "proportional", of: { type: "link", link: "head" }, axes: "heading", z: { shares: { forearm: 8 } } },
    };
    const targets: Guard.IHold<string>["targets"] = {
      left: { lead: far, rear: fightPlaces.GLOVES.left.rear },
      right: { lead: far, rear: fightPlaces.GLOVES.right.rear },
    };
    for (const lead of ["left", "right"] as const)
      assert.deepEqual(filmed(`guard-past-the-arm-${lead}`, "m-average", guard(lead, targets), [{ type: "refuse", axis: lead }]), [], lead);
  });

  test("a blow after a blow waits its own interval, longer for the same hand than for the other", () => {
    for (const body of BODIES)
      for (const [second, range] of [["rear", ALTERNATING], ["lead", SAME]] as const) {
        const instant = (action: string, event: string): IMotionFeatureCase.IEvent => ({ type: "event", subject: "a", action, event });
        assert.deepEqual(playHumanOperand.feature({
          name: `guard-delivery-${second}-${body}`, location, performers: [{ subject: "a", body }],
          composition: AutoMovieMotionHumanChain.subject("a")
            .play({ id: "guard", location, ...guard("left") })
            .play({ id: "first", location, ...blow("lead") })
            .play({ id: "second", location, ...blow(second) }),
          promises: [
            { type: "last", from: instant("first", "start"), to: instant("first", "impact"), minimum: LONE.elite - 1e-6, maximum: LONE.novice + 1e-6 },
            { type: "last", from: instant("first", "impact"), to: instant("second", "impact"), minimum: range.elite - 1e-6, maximum: range.novice + 1e-6 },
            // Each hand is up at its place when its blow is due.
            actingPast("palmLeft", "above", "sternum", { type: "at", instants: [instant("first", "impact")] }),
            actingPast(second === "lead" ? "palmLeft" : "palmRight", "above", "sternum", { type: "at", instants: [instant("second", "impact")] }),
          ],
        }, session), [], `${second} ${body}`);
      }
  });
});
