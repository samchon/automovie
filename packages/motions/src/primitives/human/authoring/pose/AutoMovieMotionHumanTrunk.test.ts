import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanTrunk } from "../../../../index";
import { FamilyCaseKit } from "../../../../executable/cases/FamilyCaseKit";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { playMotionFeatureCase } from "../../../../executable/cases/feature/playMotionFeatureCase";
import { readMotionFeatureInstant } from "../../../../executable/cases/feature/readMotionFeatureInstant";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

/** The bodies every played case runs on, by their fixture names. */
const BODIES = ["m-average", "f-small"] as const;

/** Degrees a displayed angle may lie from the authored one. */
const ANGLE: number = AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE;

describe("AutoMovieMotionHumanTrunk", () => {
  test("bow pitches the held trunk forward by the authored angle about the hips, carries the hips back by the authored travel, keeps both feet planted and stands up again, for any body", (): void => {
    const bowed = (body: string, back?: number): IMotionFeatureCase => leaned(
      `trunk-bow-${body}-${back ?? "none"}`,
      body,
      AutoMovieMotionHumanTrunk.bow({ ...SPAN, angle: 25, ...(back === undefined ? {} : { back }) }),
      [
        ...PLANTED,
        { type: "bend", bone: "spine", axis: "flexion", since: own("lean"), during: HELD, minimum: -ANGLE, maximum: ANGLE },
        { type: "travel", point: { type: "joint", bone: "head" }, from: own("lean"), to: own("rest"), maximum: AutoMovieCoreFilmTolerance.SITE },
        ...(back === undefined
          ? []
          : [{ type: "travel", point: { type: "joint", bone: "hips" }, from: own("lean"), to: own("held"), measure: "floor", minimum: back - AutoMovieCoreFilmTolerance.SITE, maximum: back + AutoMovieCoreFilmTolerance.SITE } as const]),
      ],
    );
    const cases = BODIES.flatMap((body) => [bowed(body), bowed(body, 0.05)]);
    playHumanOperand.keeps(cases, stated(cases, (film) => {
      const pitch = trunkPitch(film);
      return [typeof pitch === "string" ? pitch : Math.abs(pitch - 25) <= ANGLE || `pitched ${pitch.toFixed(2)} degrees`, true];
    }));
  });

  test("lean tilts the trunk by the authored angle toward the authored heading, shifts the weight upright by the authored travel, keeps both feet planted, and is refused without a heading, without an angle or shift, or for a negative angle, for any body", (): void => {
    const toward = (azimuth: number) => ({ type: "heading" as const, azimuth });
    const cases = BODIES.flatMap((body) => [
      leaned(`trunk-lean-ahead-${body}`, body, AutoMovieMotionHumanTrunk.lean({ ...SPAN, toward: toward(0), angle: 15, share: "hips" }), PLANTED),
      leaned(`trunk-lean-left-${body}`, body, AutoMovieMotionHumanTrunk.lean({ ...SPAN, toward: toward(90), angle: 15, share: "hips" }), PLANTED),
      leaned(`trunk-lean-shift-${body}`, body, AutoMovieMotionHumanTrunk.lean({ ...SPAN, toward: toward(0), shift: 0.08 }), [
        ...PLANTED,
        { type: "travel", point: { type: "joint", bone: "hips" }, from: own("lean"), to: own("held"), measure: "floor", minimum: 0.08 - AutoMovieCoreFilmTolerance.SITE, maximum: 0.08 + AutoMovieCoreFilmTolerance.SITE },
      ]),
      leaned(`trunk-lean-no-heading-${body}`, body, AutoMovieMotionHumanTrunk.lean({ ...SPAN, angle: 15 }), [{ type: "refuse", axis: axis("toward") }]),
      leaned(`trunk-lean-no-angle-${body}`, body, AutoMovieMotionHumanTrunk.lean({ ...SPAN, toward: toward(0) }), [{ type: "refuse", axis: axis("angle") }]),
      leaned(`trunk-lean-negative-${body}`, body, AutoMovieMotionHumanTrunk.lean({ ...SPAN, toward: toward(0), angle: -5 }), [{ type: "refuse", axis: axis("angle") }]),
    ]);
    const played = cases.filter(({ name }) => /-(ahead|left|shift)-/u.test(name));
    playHumanOperand.keeps(cases, stated(played, (film, { name }) => {
      const lean = trunkLean(film);
      if (typeof lean === "string") return [lean, true];
      // The body faces +Z with its left at +X: azimuth 0 leans ahead, 90 to the left.
      const [angle, heading] = name.includes("-shift-") ? [0, null] : [15, name.includes("-left-") ? 90 : 0];
      return [
        {
          angle: Math.abs(lean.angle - angle) <= ANGLE || `leaned ${lean.angle.toFixed(2)} degrees`,
          heading: heading === null || Math.abs(lean.heading - heading) <= ANGLE || `toward ${lean.heading.toFixed(2)} degrees`,
        },
        { angle: true, heading: true },
      ];
    }));
  });

  test("lean within leans just far enough that a hand goal out of the standing reach comes within the arm's reach, and is refused for a goal of an effector no lean serves, for any body", (): void => {
    const goal = (body: string) => {
      const { shoulder, arm } = reachOf(body);
      return { type: "world" as const, transform: { position: { x: shoulder.x, y: shoulder.y - 0.2 * arm, z: shoulder.z + 1.15 * arm }, rotation: IDENTITY } };
    };
    const cases = BODIES.flatMap((body) => [
      leaned(`trunk-within-${body}`, body, AutoMovieMotionHumanTrunk.lean({ ...SPAN, within: [{ effector: { type: "hand", side: "right", surface: "palm" }, target: goal(body) }] }), PLANTED),
      leaned(`trunk-within-foot-${body}`, body, AutoMovieMotionHumanTrunk.lean({ ...SPAN, within: [{ effector: { type: "foot", side: "right", point: "sole" }, target: goal(body) }] }), [{ type: "refuse", axis: axis("within[0].effector") }]),
    ]);
    playHumanOperand.keeps(cases, stated(cases.filter(({ name }) => !name.includes("-foot-")), (film, { name }) => {
      const body: string = name.replace("trunk-within-", "");
      const at = readMotionFeatureInstant(film, own("held"));
      if (typeof at === "string") return [at, true];
      const bones = film.bones("a")(at);
      const joint = (bone: "rightUpperArm" | "rightLowerArm" | "rightHand") => bones[AutoMovieGeometryBoneIndex[bone]]!.worldPosition;
      const arm: number = AutoMovieGeometryVector3.distance(joint("rightUpperArm"), joint("rightLowerArm")) + AutoMovieGeometryVector3.distance(joint("rightLowerArm"), joint("rightHand"));
      const reach: number = AutoMovieGeometryVector3.distance(joint("rightUpperArm"), goal(body).transform.position);
      return [reach <= arm + AutoMovieCoreFilmTolerance.SITE || `the goal lies ${reach.toFixed(3)} m from the shoulder, the arm ${arm.toFixed(3)} m`, true];
    }));
  });

  test("turn yaws the trunk by the authored angle either way, carries the head with it unless righting keeps it facing ahead, keeps both feet planted, and is refused past the trunk's range, for any body", (): void => {
    const turned = (body: string, degrees: number, righting?: true): IMotionFeatureCase => leaned(
      `trunk-turn-${body}-${degrees}${righting === true ? "-righting" : ""}`,
      body,
      AutoMovieMotionHumanTrunk.turn({ ...SPAN, by: { type: "yaw", degrees }, ...(righting === undefined ? {} : { righting }) }),
      degrees > 90 ? [{ type: "refuse", axis: axis("by.degrees") }] : PLANTED,
    );
    const cases = BODIES.flatMap((body) => [turned(body, 30), turned(body, -30), turned(body, 30, true), turned(body, 150)]);
    playHumanOperand.keeps(cases, stated(cases.filter(({ name }) => !name.includes("-150")), (film, { name }) => {
      const degrees: number = name.includes("--30") ? -30 : 30;
      const chest = yawSince(film, "chest");
      const head = yawSince(film, "head");
      if (typeof chest === "string" || typeof head === "string") return [[chest, head], true];
      const facing: number = name.endsWith("-righting") ? 0 : degrees;
      return [
        {
          trunk: Math.abs(chest - degrees) <= ANGLE || `the chest turned ${chest.toFixed(2)} degrees`,
          head: Math.abs(head - facing) <= ANGLE || `the head turned ${head.toFixed(2)} degrees`,
        },
        { trunk: true, head: true },
      ];
    }));
  });

  test("crouch bends the knees by the authored flexion, deeper for a deeper crouch, inclines the trunk by the authored pitch, keeps both feet planted, and is refused for a negative depth, for any body", (): void => {
    const crouched = (body: string, knee: number): IMotionFeatureCase => leaned(
      `trunk-crouch-${body}-${knee}`,
      body,
      AutoMovieMotionHumanTrunk.crouch({ ...SPAN, depth: { type: "knee", degrees: knee }, pitch: 20 }),
      knee < 0
        ? [{ type: "refuse", axis: axis("depth.degrees") }]
        : [
            ...PLANTED,
            ...(["leftLowerLeg", "rightLowerLeg"] as const).map((bone): IMotionFeaturePromise => ({
              type: "bend", bone, axis: "flexion", during: HELD, minimum: knee - ANGLE, maximum: knee + ANGLE,
            })),
          ],
    );
    const cases = BODIES.flatMap((body) => [crouched(body, 70), crouched(body, 35), crouched(body, -10)]);
    playHumanOperand.keeps(cases, stated(cases.filter(({ name }) => !name.endsWith("--10")), (film) => {
      const pitch = trunkPitch(film, false);
      return [typeof pitch === "string" ? pitch : Math.abs(pitch - 20) <= ANGLE || `inclined ${pitch.toFixed(2)} degrees`, true];
    }));
  });

  test("head brings the mouth onto a goal ahead of it, holds it there and returns, and is refused for an effector that is not of the head, for any body", (): void => {
    const target = (body: string): IAutoMovieVector3 => {
      const { body: man } = FamilyCaseKit.body(body);
      const head = man.rest[AutoMovieGeometryBoneIndex.head]!;
      return { x: head.x, y: head.y - 0.05, z: head.z + 0.2 };
    };
    const kissed = (body: string, effector: "head" | "hand"): IMotionFeatureCase => leaned(
      `trunk-head-${body}-${effector}`,
      body,
      AutoMovieMotionHumanTrunk.head({
        start: "lean",
        time: "held",
        holdEnd: "release",
        end: "rest",
        goal: {
          effector: effector === "head" ? { type: "head", point: "mouth" } : { type: "hand", side: "right", surface: "palm" },
          target: { type: "world", transform: { position: target(body), rotation: IDENTITY } },
          align: "contact",
        },
      }),
      effector === "head"
        ? [...PLANTED, { type: "meet", a: { type: "region", region: "mouth" }, b: { type: "world", point: target(body) }, during: { type: "between", from: own("held"), to: own("release") } }]
        : [{ type: "refuse", axis: axis("goal.effector") }],
    );
    playHumanOperand.keeps(BODIES.flatMap((body) => [kissed(body, "head"), kissed(body, "hand")]));
  });
});

/** The lean's interval: it rises from `lean` to `held` and falls from `release` to `rest`. */
const SPAN = {
  start: "lean",
  end: "rest",
  rise: { start: "lean", end: "held" },
  fall: { start: "release", end: "rest" },
} as const;

/** The span the trunk holds its lean. */
const HELD: IMotionFeatureCase.Span = { type: "at", instants: [{ type: "event", subject: "a", event: "held", action: "act" }] };

/** Both soles stay planted from the lean to the rest. */
const PLANTED: readonly IMotionFeaturePromise[] = (["leftFoot", "rightFoot"] as const).map((part): IMotionFeaturePromise => ({
  type: "contact", part, kind: "plant", open: true, during: { type: "between", from: own("lean"), to: own("rest") },
}));

/** One trunk operation of a standing performer over the lean's clock. */
function leaned(
  name: string,
  body: string,
  operation: unknown,
  promises: readonly IMotionFeaturePromise[],
): IMotionFeatureCase {
  return {
    name,
    performers: [{ subject: "a", body }],
    composition: playHumanOperand.compose({
      phases: [
        { name: "settle", length: 0.4 },
        { name: "lean", length: 0.8, event: true },
        { name: "held", length: 0.6, event: true },
        { name: "release", length: 0.8, event: true },
        { name: "rest", length: 0.4, event: true },
      ],
      declare: () => [operation],
    }),
    promises,
  };
}

/** The refusal's place on the one declared operation. */
function axis(path: string): string {
  return `groups[0][0].props.${path}`;
}

/** Stated outcomes of each case, read once off its film. */
function stated(
  cases: readonly IMotionFeatureCase[],
  read: (film: IAutoMovieMotionHumanPerformance.IView, feature: IMotionFeatureCase) => readonly [unknown, unknown],
): Record<string, readonly [unknown, unknown]> {
  return Object.fromEntries(cases.map((feature) => {
    const film = playMotionFeatureCase(feature);
    return [`${feature.name}-stated`, film.success ? read(film.value, feature) : [film.errors.map(({ axis, reason }) => `${axis}: ${reason}`), true]];
  }));
}

/**
 * The trunk's line from the hips to the neck at the hold: its tilt from the
 * vertical in degrees and the heading it tilts toward, degrees from +Z toward
 * +X.
 */
function trunkLean(film: IAutoMovieMotionHumanPerformance.IView): { angle: number; heading: number } | string {
  const at = readMotionFeatureInstant(film, own("held"));
  if (typeof at === "string") return at;
  const bones = film.bones("a")(at);
  const line = AutoMovieGeometryVector3.subtract(bones[AutoMovieGeometryBoneIndex.neck]!.worldPosition, bones[AutoMovieGeometryBoneIndex.hips]!.worldPosition);
  return {
    angle: (Math.atan2(Math.hypot(line.x, line.z), line.y) * 180) / Math.PI,
    heading: (Math.atan2(line.x, line.z) * 180) / Math.PI,
  };
}

/** The trunk's forward tilt at the hold, since the lean began or from the vertical. */
function trunkPitch(film: IAutoMovieMotionHumanPerformance.IView, relative: boolean = true): number | string {
  const pitch = (event: string): number | string => {
    const at = readMotionFeatureInstant(film, own(event));
    if (typeof at === "string") return at;
    const bones = film.bones("a")(at);
    const line = AutoMovieGeometryVector3.subtract(bones[AutoMovieGeometryBoneIndex.neck]!.worldPosition, bones[AutoMovieGeometryBoneIndex.hips]!.worldPosition);
    return (Math.atan2(line.z, line.y) * 180) / Math.PI;
  };
  const held = pitch("held");
  const before = relative ? pitch("lean") : 0;
  if (typeof held === "string") return held;
  if (typeof before === "string") return before;
  return held - before;
}

/** How far a bone's facing has turned about the vertical from the lean to the hold, degrees toward +X. */
function yawSince(film: IAutoMovieMotionHumanPerformance.IView, bone: "chest" | "head"): number | string {
  const yaw = (event: string): number | string => {
    const at = readMotionFeatureInstant(film, own(event));
    if (typeof at === "string") return at;
    const facing = AutoMovieGeometryQuaternion.rotateVector(film.bones("a")(at)[AutoMovieGeometryBoneIndex[bone]]!.worldRotation, { x: 0, y: 0, z: 1 });
    return (Math.atan2(facing.x, facing.z) * 180) / Math.PI;
  };
  const held = yaw("held");
  const before = yaw("lean");
  if (typeof held === "string") return held;
  if (typeof before === "string") return before;
  return held - before;
}

/** The right shoulder at rest and the arm's length to the wrist. */
function reachOf(name: string): { shoulder: IAutoMovieVector3; arm: number } {
  const { body } = FamilyCaseKit.body(name);
  return { shoulder: body.rest[AutoMovieGeometryBoneIndex.rightUpperArm]!, arm: body.measure.upperArm + body.measure.forearm };
}

/** An event of the performer's played operations. */
function own(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action: "act" };
}

/** The unturned rotation. */
const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };
