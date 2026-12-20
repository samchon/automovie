import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieArchetypeCyclingHelmet, AutoMovieArchetypeStageJacket } from "@automovie/archetypes";

import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import {
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanWardrobe,
} from "../../../../index";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { requireArchetypeFixture } from "../../../../internal/object-affordances/requireArchetypeFixture";
import { compileHumanOperand } from "../../../../internal/test/motions/compileHumanOperand";
import { humanFixtureBody } from "../../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../../internal/test/motions/motionActionContext";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

/** The bodies every played case runs on, by their fixture names. */
const BODIES = ["m-average", "f-small"] as const;

describe("AutoMovieMotionHumanReach", () => {
  const bodies: Partial<Record<(typeof BODIES)[number], IAutoMovieMotionHumanBody>> = {};
  beforeAll(async (): Promise<void> => {
    for (const name of BODIES) bodies[name] = await humanFixtureBody(name);
  });

  test("both lays each palm on its own point over the hold and brings both arms back by the end, for any body", (): void => {
    keeps({}, BODIES.map((name): playHumanOperand.IProps => ({
      name: `reach-both-${name}`,
      performers: [{ subject: "a", body: name }],
      phases: REACH,
      declare: () => [
        AutoMovieMotionHumanReach.both<string>({
          left: palmArm("left", LEFT_POINT),
          right: palmArm("right", RIGHT_POINT),
        }),
      ],
      promises: [
        ...landed("left", LEFT_POINT),
        ...landed("right", RIGHT_POINT),
        ...(["leftHand", "rightHand"] as const).map((bone): IMotionFeaturePromise => ({
          type: "travel",
          point: { type: "joint", bone },
          from: { type: "film", bound: "start" },
          to: { type: "film", bound: "end" },
          measure: "distance",
          maximum: AutoMovieCoreFilmTolerance.SITE,
        })),
      ],
    })));
  });

  test("point lays the index finger in line with a target out of touch on either side, for any body, and relaxes the hand by the end", (): void => {
    const pointed = BODIES.flatMap((name) => SIDES.map((side) => {
      const body = bodies[name]!;
      const target: IAutoMovieVector3 = { x: (side === "left" ? 1 : -1) * 0.8, y: 1.6, z: 2.5 };
      const film = AutoMovieMotionHumanPerformance.prepare({
        seed: `reach-point-${name}-${side}`,
        performers: [{ subject: "a", body, at: { x: 0, y: 0, z: 0 }, yaw: 0, proficiency: { type: "level", level: "trained" } }],
        composition: playHumanOperand.compose({
          phases: POINT,
          declare: () => [
            AutoMovieMotionHumanReach.point<string>({
              side,
              target: { type: "world", transform: { position: target, rotation: AutoMovieGeometryQuaternion.identity() } },
              times: { point: "point", relax: "relax" },
            }),
          ],
        }),
      });
      if (!film.success) return [`${name}-${side}`, film.errors.map(({ axis, reason }) => `${axis}: ${reason}`)] as const;
      const bones = film.value.bones("a");
      // At the point instant, which opens the pointing phase 0.8 s into the
      // film.
      const [knuckle, tip] = (["IndexProximal", "IndexIntermediate"] as const).map((joint) =>
        bones(0.8)[AutoMovieGeometryBoneIndex[`${side}${joint}`]]!.worldPosition);
      // The degrees between the finger's first phalanx, from its knuckle to
      // its middle joint, and the line from the knuckle to the target.
      const off = angle(AutoMovieGeometryVector3.subtract(tip!, knuckle!), AutoMovieGeometryVector3.subtract(target, knuckle!));
      const hand = (t: number) => bones(t)[AutoMovieGeometryBoneIndex[`${side}Hand`]]!.worldPosition;
      return [
        `${name}-${side}`,
        [
          off <= AutoMovieCoreFilmTolerance.SITE_ATTITUDE ? "in line" : `${off.toFixed(1)} degrees off`,
          AutoMovieGeometryVector3.distance(hand(0), hand(film.value.end)) <= AutoMovieCoreFilmTolerance.SITE ? "relaxed" : "not back",
        ],
      ] as const;
    }));
    assert.deepEqual(
      Object.fromEntries(pointed),
      Object.fromEntries(pointed.map(([key]) => [key, ["in line", "relaxed"]])),
    );
  });

  test("strike drives the palm through its target and brings it back, faster at the contact for a faster stated speed, for any body", (): void => {
    const struck = (speed: number) => (): readonly unknown[] => [
      AutoMovieMotionHumanReach.strike<string>({
        limb: "rightArm",
        effector: { type: "hand", side: "right", surface: "palm" },
        target: { type: "world", transform: { position: STRUCK, rotation: AutoMovieGeometryQuaternion.identity() } },
        outcome: { type: "land" },
        speed,
        start: "start",
        time: "impact",
        end: "end",
      }),
    ];
    // The hand's speed at the contact, 0.4 s into the film, over the window
    // the stated speed takes to move one refinement step either side of it.
    const atContact = (speed: number): number | string => {
      const film = AutoMovieMotionHumanPerformance.prepare({
        seed: `reach-strike-speed-${speed}`,
        performers: [{ subject: "a", body: bodies["m-average"]!, at: { x: 0, y: 0, z: 0 }, yaw: 0, proficiency: { type: "level", level: "trained" } }],
        composition: playHumanOperand.compose({ phases: STRIKE, declare: struck(speed) }),
      });
      if (!film.success) return film.errors.map(({ axis, reason }) => `${axis}: ${reason}`).join("\n");
      const bones = film.value.bones("a");
      const window: number = AutoMovieCoreFilmTolerance.REFINEMENT / speed;
      const hand = (t: number) => bones(t)[AutoMovieGeometryBoneIndex.rightHand]!.worldPosition;
      return AutoMovieGeometryVector3.distance(hand(0.4 - window), hand(0.4 + window)) / (2 * window);
    };
    const [slow, fast] = [atContact(4), atContact(6)];
    keeps({
      faster: [typeof slow === "number" && typeof fast === "number" ? fast > slow : [slow, fast], true],
    }, BODIES.map((name): playHumanOperand.IProps => ({
      name: `reach-strike-${name}`,
      performers: [{ subject: "a", body: name }],
      phases: STRIKE,
      declare: struck(4),
      promises: [
        {
          type: "meet",
          a: { type: "region", region: "palmRight" },
          b: { type: "world", point: STRUCK },
          during: { type: "at", instants: [{ type: "event", subject: "a", event: "impact", action: "act" }] },
        },
        {
          type: "travel",
          point: { type: "joint", bone: "rightHand" },
          from: { type: "film", bound: "start" },
          to: { type: "film", bound: "end" },
          measure: "distance",
          maximum: AutoMovieCoreFilmTolerance.SITE,
        },
      ],
    })));
  });

  test("overHead lifts a held helmet over the crown, seats its wear site on the head and lets go of it, for any body", (): void => {
    const at = (event: string): IMotionFeatureCase.Instant => ({ type: "event", subject: "a", event, action: "act" });
    keeps({}, BODIES.map((name): playHumanOperand.IProps => ({
      name: `reach-over-head-${name}`,
      performers: [{ subject: "a", body: name }],
      props: [
        {
          ...AutoMovieMotionHumanObject.prop(
            "helmet",
            requireArchetypeFixture(AutoMovieArchetypeCyclingHelmet.create()),
            { at: { x: 0, y: 1, z: 0.35 }, yaw: 0 },
          ),
          held: { subject: "a", side: "right", site: "hold" },
        },
      ],
      phases: OVER_HEAD,
      declare: () => [
        AutoMovieMotionHumanReach.overHead<string>({
          prop: "helmet",
          wear: "wear",
          times: { lifted: "lifted", placed: "placed", release: "release" },
        }),
      ],
      promises: [
        { type: "order", instants: [at("lifted"), at("placed"), at("release")] },
        {
          type: "meet",
          a: { type: "site", prop: "helmet", site: "wear" },
          b: { type: "region", region: "crown" },
          during: { type: "at", instants: [at("release"), { type: "film", bound: "end" }] },
        },
        ...(["rightHand", "leftHand"] as const).map((part): IMotionFeaturePromise => ({
          type: "contact",
          part,
          kind: "grip",
          with: "helmet",
          open: false,
          during: { type: "at", instants: [{ type: "film", bound: "end" }] },
        })),
      ],
    })));
  });

  test("thread passes either hand through its sleeve of a worn jacket from the opening to the clear, for any body", (): void => {
    const at = (event: string): IMotionFeatureCase.Instant => ({ type: "event", subject: "a", event, action: "act" });
    keeps({}, BODIES.flatMap((name) => SIDES.map((side): playHumanOperand.IProps => ({
      name: `reach-thread-${name}-${side}`,
      performers: [{ subject: "a", body: name }],
      props: [AutoMovieMotionHumanObject.prop("jacket", JACKET(), { at: { x: 0, y: 1.06, z: 0.24 }, yaw: 0 })],
      before: (chain) =>
        chain
          .play({
            name: "pickUp",
            template: AutoMovieMotionHumanHandling.pickUp,
            params: { prop: "jacket", handle: "hold", hand: "left", lift: 0.02 },
          })
          .play({
            name: "jacketOn",
            template: AutoMovieMotionHumanWardrobe.jacketOn,
            params: { prop: "jacket", hand: "left" },
          }),
      phases: THREAD,
      declare: () => [
        AutoMovieMotionHumanReach.thread<string>({
          garment: "jacket",
          limb: `${side}Arm`,
          opening: `${side}SleeveOpening`,
          direction: "on",
          times: { opening: "crossing", clear: "recovery" },
        }),
      ],
      promises: [
        { type: "order", instants: [at("crossing"), at("recovery")] },
        // The hand is inside the sleeve's opening as it crosses it.
        {
          type: "meet",
          a: { type: "joint", bone: `${side}Hand` },
          b: { type: "site", prop: "jacket", site: `${side}SleeveOpening` },
          during: { type: "at", instants: [at("crossing")] },
          within: SLEEVE_WIDTH / 2,
        },
        {
          type: "travel",
          point: { type: "joint", bone: `${side}Hand` },
          from: at("crossing"),
          to: at("recovery"),
          measure: "distance",
          minimum: AutoMovieCoreFilmTolerance.SITE,
        },
      ],
    }))));
  });

  test("travel times an aimed approach by the hand's distance to its goal, longer the farther the goal lies from the hand", (): void => {
    const body = bodies["m-average"]!;
    const context = motionActionContext(body, {}, {});
    const approach = (point: IAutoMovieVector3): number | string => {
      const compiled = compileHumanOperand(context, "reachArm", AutoMovieMotionHumanReach.arm<string>(palmArm("right", point)), [
        {
          name: "reach",
          length: {
            type: "aimed",
            reach: AutoMovieMotionHumanReach.travel({
              limb: "rightArm",
              side: "right",
              target: { type: "world", transform: { position: point, rotation: AutoMovieGeometryQuaternion.identity() } },
            }),
            target: 0,
          },
        },
        { name: "hold", length: 0.6 },
        { name: "back", length: 0.6 },
      ] as never);
      return compiled.success ? compiled.value.end : compiled.errors.map(({ axis, reason }) => `${axis}: ${reason}`).join("\n");
    };
    const [near, far, farthest] = [approach(HANG), approach(RIGHT_POINT), approach(AHEAD)];
    assert.deepEqual(
      { refused: [near, far, farthest].filter((end) => typeof end === "string"), farther: near < far, farthest: far < farthest },
      { refused: [], farther: true, farthest: true },
    );
  });
});

/** Reach for 0.6 s, hold for 0.6 s, then go back over 0.6 s. */
const REACH: readonly playHumanOperand.IPhase[] = [
  { name: "reach", length: 0.6 },
  { name: "hold", length: 0.6, event: true },
  { name: "back", length: 0.6, event: true },
];

/** Raise the finger for 0.8 s, point for 0.6 s, then relax over 0.8 s. */
const POINT: readonly playHumanOperand.IPhase[] = [
  { name: "raise", length: 0.8 },
  { name: "point", length: 0.6, event: true },
  { name: "relax", length: 0.8, event: true },
];

/** Launch over 0.4 s to the contact, then return over 0.8 s. */
const STRIKE: readonly playHumanOperand.IPhase[] = [
  { name: "launch", length: 0.4 },
  { name: "impact", length: 0.8, event: true },
];

/**
 * Lift for 1 s, lower over the crown for 0.8 s, steady the seated shell for
 * 0.5 s, then let go and recover over 0.8 s.
 */
const OVER_HEAD: readonly playHumanOperand.IPhase[] = [
  { name: "lift", length: 1 },
  { name: "lifted", length: 0.8, event: true },
  { name: "placed", length: 0.5, event: true },
  { name: "release", length: 0.8, event: true },
];

/** Approach for 0.8 s, cross the opening for 0.8 s, then recover over 0.6 s. */
const THREAD: readonly playHumanOperand.IPhase[] = [
  { name: "approach", length: 0.8 },
  { name: "crossing", length: 0.8, event: true },
  { name: "recovery", length: 0.6, event: true },
];

/** The jacket's sleeve width across its opening, metres. */
const SLEEVE_WIDTH = 0.19;

/** A stage jacket with a sleeve opening on each side, laid on the collar. */
const JACKET = () =>
  requireArchetypeFixture(
    AutoMovieArchetypeStageJacket.create({
      id: "jacket",
      width: 0.39,
      depth: 0.3,
      sleeveWidth: SLEEVE_WIDTH,
      sleeveLength: 0.04,
      length: 0.48,
      zipTravel: 0.15,
    }),
  );

/** Both hands. */
const SIDES: readonly AutoMovieHumanSide[] = ["right", "left"];

/** A point ahead of the right shoulder and below it, within the arm. */
const RIGHT_POINT: IAutoMovieVector3 = { x: -0.2, y: 1.1, z: 0.45 };

/** A point ahead of the left shoulder and below it, within the arm. */
const LEFT_POINT: IAutoMovieVector3 = { x: 0.2, y: 1.1, z: 0.45 };

/** A point straight ahead of the right shoulder at its height, within the arm. */
const AHEAD: IAutoMovieVector3 = { x: -0.2, y: 1.45, z: 0.55 };

/** A point a hand's breadth before the right hip, where the arm nearly hangs. */
const HANG: IAutoMovieVector3 = { x: -0.2, y: 0.85, z: 0.2 };

/** A point at chest height ahead of the right shoulder, struck. */
const STRUCK: IAutoMovieVector3 = { x: -0.15, y: 1.35, z: 0.55 };

/** The arm of a side that lays its palm on a world point over the hold. */
function palmArm(side: AutoMovieHumanSide, point: IAutoMovieVector3) {
  const goal: IAutoMovieMotionHumanEffectorGoal = {
    effector: { type: "hand", side, surface: "palm" },
    target: { type: "world", transform: { position: point, rotation: AutoMovieGeometryQuaternion.identity() } },
    align: "contact",
  };
  return {
    side,
    stages: [{ type: "goal" as const, goal, start: "hold", end: "back" }],
    start: "start",
    back: "end",
    recourse: [],
  };
}

/** The palm of a side lies on its point from the hold to the going back. */
function landed(side: AutoMovieHumanSide, point: IAutoMovieVector3): readonly IMotionFeaturePromise[] {
  return [
    {
      type: "meet",
      a: { type: "region", region: side === "left" ? "palmLeft" : "palmRight" },
      b: { type: "world", point },
      during: {
        type: "between",
        from: { type: "event", subject: "a", event: "hold", action: "act" },
        to: { type: "event", subject: "a", event: "back", action: "act" },
      },
    },
  ];
}

/** The degrees between two directions. */
function angle(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  const cosine = AutoMovieGeometryVector3.dot(a, b) / (AutoMovieGeometryVector3.length(a) * AutoMovieGeometryVector3.length(b));
  return (Math.acos(Math.max(-1, Math.min(1, cosine))) * 180) / Math.PI;
}

/**
 * Require each stated outcome to be as expected and each played case to keep
 * its promises, judging all of them together so one failure hides no other.
 */
function keeps(
  stated: Readonly<Record<string, readonly [actual: unknown, expected: unknown]>>,
  cases: readonly playHumanOperand.IProps[],
): void {
  assert.deepEqual(
    {
      stated: Object.fromEntries(Object.entries(stated).map(([name, [actual]]) => [name, actual])),
      played: Object.fromEntries(cases.map((props) => [props.name, playHumanOperand(props)])),
    },
    {
      stated: Object.fromEntries(Object.entries(stated).map(([name, [, expected]]) => [name, expected])),
      played: Object.fromEntries(cases.map(({ name }) => [name, []])),
    },
  );
}
