import { AutoMovieArchetypeCart, AutoMovieArchetypeSeat } from "@automovie/archetypes";
import { AutoMovieCoreBoneIndex, AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPartTravel,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanSlot,
} from "../../../../index";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import { readMotionFeatureInstant } from "../../../../executable/cases/feature/readMotionFeatureInstant";
import { requireArchetypeFixture } from "../../../../internal/test/requireArchetypeFixture";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

/** The bodies every played case runs on, by their fixture names. */
const BODIES = ["m-average", "f-small"] as const;

describe("AutoMovieMotionHumanSlot", () => {
  let bodies: Record<(typeof BODIES)[number], IAutoMovieMotionHumanBody>;
  beforeAll(async (): Promise<void> => {
    bodies = { "m-average": await humanFixtureBody("m-average"), "f-small": await humanFixtureBody("f-small") };
  });

  test("claim keeps a one-place seat for one performer over its window, admits the next once it closes, and refuses an overlapping claim, a claim kept past the action, or a role the seat does not admit, for any body", (): void => {
    keeps(BODIES.flatMap((body): IMotionFeatureCase[] => [
      claimed(`slot-claim-in-turn-${body}`, body, { wait: 1.2 }, [
        { type: "order", instants: [own("a", "hold"), own("b", "take")] },
      ]),
      claimed(`slot-claim-overlapping-${body}`, body, { wait: 0.6 }, [{ type: "refuse", axis: "claim" }]),
      claimed(`slot-claim-kept-${body}`, body, { wait: 1.5, end: "after" }, [{ type: "refuse", axis: "claim" }]),
      claimed(`slot-claim-wrong-role-${body}`, body, { wait: 1.2, role: "grip" }, [{ type: "refuse", axis: "claim" }]),
    ]));
  });

  test("frame stands the body before a trolley's handle, the handle within the near arm's reach ahead, for any body", (): void => {
    const stated = Object.fromEntries(BODIES.map((name): [string, readonly [unknown, unknown]] => {
      const walk: IAutoMovieMotionHumanPartTravel = {
        type: "travel",
        props: {
          target: AutoMovieMotionHumanSlot.frame({ entity: "trolley", site: "handle", posture: "stand" }),
          start: "start",
          end: "stand",
        },
      };
      const film = AutoMovieMotionHumanPerformance.prepare({
        seed: `slot-frame-${name}`,
        performers: [{ subject: "a", body: bodies[name], at: { x: 0, y: 0, z: 0 }, yaw: 0, proficiency: { type: "level", level: "trained" } }],
        props: [AutoMovieMotionHumanObject.prop(
          "trolley",
          requireArchetypeFixture(AutoMovieArchetypeCart.create({ kind: "trolley" })),
          { at: { x: 0, y: 0, z: 1.5 }, yaw: 0, fixed: true },
        )],
        composition: playHumanOperand.compose({
          phases: [{ name: "walk", length: () => ({ type: "operation", operation: walk }) }, { name: "stand", length: 0.5, event: true }],
          declare: () => [walk],
        }),
      });
      if (!film.success) return [name, [film.errors.map(({ axis, reason }) => `${axis}: ${reason}`).join("\n"), { inReach: true, ahead: true }]];
      const at: number | string = readMotionFeatureInstant(film.value, { type: "event", subject: "a", event: "stand", action: "act" });
      if (typeof at === "string") return [name, [at, { inReach: true, ahead: true }]];
      const site = film.value.site("trolley", "handle")(at);
      if (!site.success) return [name, [site.errors, { inReach: true, ahead: true }]];
      const end = film.value.bones("a")(at);
      const joint = (bone: "rightUpperArm" | "rightLowerArm" | "rightHand" | "rightMiddleProximal") => end[AutoMovieCoreBoneIndex[bone]]!.worldPosition;
      // The reach of a grip: shoulder to elbow, elbow to wrist and wrist to the knuckles the handle lies under.
      const arm: number = AutoMovieCoreVector3.distance(joint("rightUpperArm"), joint("rightLowerArm"))
        + AutoMovieCoreVector3.distance(joint("rightLowerArm"), joint("rightHand"))
        + AutoMovieCoreVector3.distance(joint("rightHand"), joint("rightMiddleProximal"));
      const reach: number = AutoMovieCoreVector3.distance(joint("rightUpperArm"), site.value.position);
      const hips = end[AutoMovieCoreBoneIndex.hips]!;
      const ahead: number = AutoMovieCoreVector3.dot(
        AutoMovieCoreQuaternion.rotateVector(hips.worldRotation, { x: 0, y: 0, z: 1 }),
        AutoMovieCoreVector3.subtract(site.value.position, hips.worldPosition),
      );
      return [name, [
        {
          inReach: reach <= arm || `${reach.toFixed(3)} m from the shoulder, arm ${arm.toFixed(3)} m`,
          ahead: ahead > 0 || `${ahead.toFixed(3)} m along the hips' facing`,
        },
        { inReach: true, ahead: true },
      ]];
    }));
    keeps([], stated);
  });
});

/**
 * Performer `a` keeps the chair's seat from `hold` to its end; performer `b`
 * waits `wait` seconds and keeps it from `take`.
 */
function claimed(
  name: string,
  body: string,
  { wait, end = "end", role = "seat" }: { wait: number; end?: "end" | "after"; role?: "seat" | "grip" },
  promises: IMotionFeatureCase["promises"],
): IMotionFeatureCase {
  return {
    name,
    performers: [
      { subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0 },
      { subject: "b", body, at: { x: 1, y: 0, z: 0 }, yaw: 0 },
    ],
    props: [chair()],
    composition: AutoMovieMotionHumanChain.subject("a")
      .play({ name: "keep", template: keeping(0.2, "hold", end, "seat"), params: {} })
      .with(AutoMovieMotionHumanChain.subject("b").play({ name: "keep", template: keeping(wait, "take", "end", role), params: {} }))
      .node,
    promises,
  };
}

/**
 * A performer who waits, then keeps the chair's seat in the stated role from
 * the phase `name` opens, for a second, until `end`.
 */
function keeping(
  wait: number,
  name: string,
  end: "end" | "after",
  role: "seat" | "grip",
): (context: IAutoMovieMotionHumanActionContext<object>) => ReturnType<ReturnType<typeof AutoMovieMotionCompiler.human<string, string>>> {
  const prepare = AutoMovieMotionCompiler.human<string, string>({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [AutoMovieMotionHumanSlot.claim<string>({ entity: "chair", site: "seat", role, start: name, end })],
    policy: {},
  });
  return (context) => prepare(context, {
    timing: { phases: [{ name: "wait", length: wait, fixed: true, event: false }, { name, length: 1, fixed: true }], names: {} },
  });
}

/** A dining chair 1.5 m ahead, its back toward the performers. */
function chair(): IAutoMovieMotionHumanProp {
  return AutoMovieMotionHumanObject.prop(
    "chair",
    requireArchetypeFixture(AutoMovieArchetypeSeat.create({ kind: "dining" })),
    { at: { x: 0, y: 0, z: 1.5 }, yaw: 0, fixed: true },
  );
}

/** An event of a performer's `keep`. */
function own(subject: string, event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject, event, action: "keep" };
}

/**
 * Require each played case to keep its promises and each stated outcome to be
 * as expected, judging all of them together so one failure hides no other.
 */
function keeps(
  cases: readonly IMotionFeatureCase[],
  stated: Readonly<Record<string, readonly [actual: unknown, expected: unknown]>> = {},
): void {
  assert.deepEqual(
    {
      stated: Object.fromEntries(Object.entries(stated).map(([name, [actual]]) => [name, actual])),
      played: Object.fromEntries(cases.map((feature) => [feature.name, playHumanOperand.feature(feature)])),
    },
    {
      stated: Object.fromEntries(Object.entries(stated).map(([name, [, expected]]) => [name, expected])),
      played: Object.fromEntries(cases.map(({ name }) => [name, []])),
    },
  );
}
