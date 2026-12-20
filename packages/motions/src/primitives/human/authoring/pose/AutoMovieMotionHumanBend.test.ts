import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieGeometryBoneIndex } from "@automovie/geometry";
import type {
  IAutoMovieMotionHumanReach,
  IAutoMovieVector3,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanBend, AutoMovieMotionHumanReach } from "../../../../index";
import { FamilyCaseKit } from "../../../../executable/cases/FamilyCaseKit";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { playMotionFeatureCase } from "../../../../executable/cases/feature/playMotionFeatureCase";
import { readMotionFeatureInstant } from "../../../../executable/cases/feature/readMotionFeatureInstant";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

/** The bodies every played case runs on, by their fixture names. */
const BODIES = ["m-average", "f-small"] as const;

/** The degrees from level a held segment may lie. */
const LEVEL: number = AutoMovieCoreFilmTolerance.REFINEMENT_ANGLE;

describe("AutoMovieMotionHumanBend", () => {
  test("arm places the elbow as the named preset holds it, akimbo wider and higher than hanging, while the palm keeps its goal, for any body", (): void => {
    keeps(
      BODIES.flatMap((body) => [reached(`bend-arm-hang-${body}`, body, AutoMovieMotionHumanBend.arm("hang"), side(body)), reached(`bend-arm-akimbo-${body}`, body, AutoMovieMotionHumanBend.arm("akimbo"), side(body))]),
      Object.fromEntries(BODIES.map((body) => {
        const hang = elbowAt(reached(`bend-arm-hang-${body}`, body, AutoMovieMotionHumanBend.arm("hang"), side(body)));
        const akimbo = elbowAt(reached(`bend-arm-akimbo-${body}`, body, AutoMovieMotionHumanBend.arm("akimbo"), side(body)));
        return [`bend-arm-${body}`, [
          typeof hang === "string" || typeof akimbo === "string"
            ? [hang, akimbo]
            : {
                // The right elbow lies at -X: wider out is further toward -X.
                wider: hang.x - akimbo.x > AutoMovieCoreFilmTolerance.SITE || `${(hang.x - akimbo.x).toFixed(4)} m wider`,
                higher: akimbo.y - hang.y > AutoMovieCoreFilmTolerance.SITE || `${(akimbo.y - hang.y).toFixed(4)} m higher`,
              },
          { wider: true, higher: true },
        ]];
      })),
    );
  });

  test("toward bends the elbow toward the authored frame, out and up for a pole out and up, in and down for one in and down, while the palm keeps its goal, for any body", (): void => {
    const poled = (body: string, out: number, up: number) => reached(
      `bend-toward-${out > 0 ? "out-up" : "in-down"}-${body}`,
      body,
      AutoMovieMotionHumanBend.toward({ type: "world", transform: { position: pole(body, out, up), rotation: IDENTITY } }),
      side(body),
    );
    keeps(
      BODIES.flatMap((body) => [poled(body, 1, 1), poled(body, -1, -1), reached(`bend-toward-none-${body}`, body, undefined, side(body))]),
      Object.fromEntries(BODIES.map((body) => {
        const high = elbowAt(poled(body, 1, 1));
        const low = elbowAt(poled(body, -1, -1));
        return [`bend-toward-${body}`, [
          typeof high === "string" || typeof low === "string"
            ? [high, low]
            : {
                out: low.x - high.x > AutoMovieCoreFilmTolerance.SITE || `${(low.x - high.x).toFixed(4)} m further out`,
                up: high.y - low.y > AutoMovieCoreFilmTolerance.SITE || `${(high.y - low.y).toFixed(4)} m higher`,
              },
          { out: true, up: true },
        ]];
      })),
    );
  });

  test("solve reaches the goal ahead of the shoulder with the elbow it chooses, for any body", (): void => {
    keeps(BODIES.map((body) => reached(`bend-solve-${body}`, body, AutoMovieMotionHumanBend.solve(), ahead(body))));
  });

  test("level holds the upper arm level and forearmLevel the forearm, while the palm keeps its goal, for any body", (): void => {
    const level = (body: string) => reached(`bend-level-${body}`, body, AutoMovieMotionHumanBend.level(), ahead(body));
    const forearm = (body: string) => reached(`bend-forearm-level-${body}`, body, AutoMovieMotionHumanBend.forearmLevel(), ahead(body));
    keeps(
      BODIES.flatMap((body) => [level(body), forearm(body)]),
      Object.fromEntries(BODIES.flatMap((body) => [
        [`bend-level-${body}`, [pitch(level(body), "rightUpperArm", "rightLowerArm"), true]],
        [`bend-forearm-level-${body}`, [pitch(forearm(body), "rightLowerArm", "rightHand"), true]],
      ])),
    );
  });

  test("crossed folds each palm onto the other upper arm with the right forearm over the left, holds them until they part and lets them back, for any body", (): void => {
    const folded = (body: string): IMotionFeatureCase => ({
      name: `bend-crossed-${body}`,
      performers: [{ subject: "a", body }],
      composition: playHumanOperand.compose({
        phases: [
          { name: "fold", length: 0.6 },
          { name: "folded", length: 0.8, event: true },
          { name: "part", length: 0.6, event: true },
          { name: "rest", length: 0.2, event: true },
        ],
        declare: () => [AutoMovieMotionHumanBend.crossed({ shares: { left: 0.5, right: 1 }, folded: "folded", part: "part", back: "rest" })],
      }),
      promises: [
        ...(["leftHand", "rightHand"] as const).map((part): IMotionFeaturePromise => ({
          type: "contact", part, open: true, during: { type: "between", from: own("folded"), to: own("part") },
        })),
        ...(["leftHand", "rightHand"] as const).map((part): IMotionFeaturePromise => ({
          type: "contact", part, open: false, during: { type: "at", instants: [own("rest")] },
        })),
      ],
    });
    keeps(
      BODIES.map(folded),
      Object.fromEntries(BODIES.map((body) => {
        const film = playMotionFeatureCase(folded(body));
        if (!film.success) return [`bend-crossed-over-${body}`, [film.errors.map(({ axis, reason }) => `${axis}: ${reason}`), true]];
        const at = readMotionFeatureInstant(film.value, own("folded"));
        if (typeof at === "string") return [`bend-crossed-over-${body}`, [at, true]];
        const bones = film.value.bones("a")(at);
        const forearm = (side: "left" | "right"): number =>
          (bones[AutoMovieGeometryBoneIndex[`${side}LowerArm`]]!.worldPosition.z + bones[AutoMovieGeometryBoneIndex[`${side}Hand`]]!.worldPosition.z) / 2;
        // The body faces +Z: the forearm over the other lies ahead of it.
        const over: number = forearm("right") - forearm("left");
        return [`bend-crossed-over-${body}`, [over > 0 || `the right forearm lies ${over.toFixed(4)} m ahead of the left`, true]];
      })),
    );
  });
});

/** A right-hand reach to a world point, held from `hold` to `release`. */
function reached(
  name: string,
  body: string,
  elbow: IAutoMovieMotionHumanReach.IElbow | undefined,
  target: IAutoMovieVector3,
): IMotionFeatureCase {
  return {
    name,
    performers: [{ subject: "a", body }],
    composition: playHumanOperand.compose({
      phases: [
        { name: "reach", length: 0.6 },
        { name: "hold", length: 0.6, event: true },
        { name: "release", length: 0.6, event: true },
      ],
      declare: () => [AutoMovieMotionHumanReach.arm({
        side: "right",
        stages: [{
          type: "goal",
          start: "hold",
          end: "release",
          goal: {
            effector: { type: "hand", side: "right", surface: "palm" },
            target: { type: "world", transform: { position: target, rotation: IDENTITY } },
            align: "frame",
          },
        }],
        start: "start",
        back: "end",
        ...(elbow === undefined ? {} : { elbow }),
      })],
    }),
    promises: [{
      type: "meet",
      // The palm socket is the point the `palm` surface holds to its goal.
      a: { type: "socket", socket: "palmRight" },
      b: { type: "world", point: target },
      during: { type: "between", from: own("hold"), to: own("release") },
    }],
  };
}

/** The right elbow's place where the held reach is judged, or why it cannot be read. */
function elbowAt(feature: IMotionFeatureCase): IAutoMovieVector3 | string {
  const film = playMotionFeatureCase(feature);
  if (!film.success) return film.errors.map(({ axis, reason }) => `${axis}: ${reason}`).join("\n");
  const at = readMotionFeatureInstant(film.value, own("hold"));
  if (typeof at === "string") return at;
  return film.value.bones("a")(at)[AutoMovieGeometryBoneIndex.rightLowerArm]!.worldPosition;
}

/** Whether the segment from one joint to the next lies level at the hold, or its pitch. */
function pitch(
  feature: IMotionFeatureCase,
  from: "rightUpperArm" | "rightLowerArm",
  to: "rightLowerArm" | "rightHand",
): true | string {
  const film = playMotionFeatureCase(feature);
  if (!film.success) return film.errors.map(({ axis, reason }) => `${axis}: ${reason}`).join("\n");
  const at = readMotionFeatureInstant(film.value, own("hold"));
  if (typeof at === "string") return at;
  const bones = film.value.bones("a")(at);
  const a = bones[AutoMovieGeometryBoneIndex[from]]!.worldPosition;
  const b = bones[AutoMovieGeometryBoneIndex[to]]!.worldPosition;
  const degrees: number = (Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)) * 180) / Math.PI;
  return Math.abs(degrees) <= LEVEL || `${degrees.toFixed(2)} degrees from level`;
}

/** A point low beside the right hip, the hand's goal for the elbow presets and poles. */
function side(body: string): IAutoMovieVector3 {
  const { shoulder, arm } = reachOf(body);
  return { x: shoulder.x - 0.4 * arm, y: shoulder.y - 0.2 * arm, z: shoulder.z + 0.1 * arm };
}

/** A point ahead of the right shoulder at three fifths of the arm. */
function ahead(body: string): IAutoMovieVector3 {
  const { shoulder, arm } = reachOf(body);
  return { x: shoulder.x, y: shoulder.y - 0.1 * arm, z: shoulder.z + 0.6 * arm };
}

/** A pole half an arm out (or in) and most of an arm up (or down) from the right shoulder. */
function pole(body: string, out: number, up: number): IAutoMovieVector3 {
  const { shoulder, arm } = reachOf(body);
  return { x: shoulder.x - out * 0.5 * arm, y: shoulder.y + up * 0.8 * arm, z: shoulder.z };
}

/** The right shoulder at rest and the arm's length to the wrist. */
function reachOf(name: string): { shoulder: IAutoMovieVector3; arm: number } {
  const { body } = FamilyCaseKit.body(name);
  return {
    shoulder: body.rest[AutoMovieGeometryBoneIndex.rightUpperArm]!,
    arm: body.measure.upperArm + body.measure.forearm,
  };
}

/** An event of the performer's played operations. */
function own(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action: "act" };
}

/** The unturned rotation. */
const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

const { keeps } = playHumanOperand;
