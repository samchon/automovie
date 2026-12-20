import { AutoMovieCoreFilmTolerance, AutoMovieCoreKinematics } from "@automovie/core";
import { AutoMovieGeometryBoneIndex, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPartInput, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import {
  AutoMovieMotionCompiler,
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanReach,
  AutoMovieMotionHumanTrunk,
} from "../../../../index";
import { FamilyCaseKit } from "../../../../executable/cases/FamilyCaseKit";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import { playMotionFeatureCase } from "../../../../executable/cases/feature/playMotionFeatureCase";
import { readMotionFeatureInstant } from "../../../../executable/cases/feature/readMotionFeatureInstant";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

/** The bodies every played case runs on, by their fixture names. */
const BODIES = ["m-average", "f-small"] as const;

describe("AutoMovieMotionHumanAuthoring", () => {
  test("over solves a hand's reach on the body a crouch beneath it lowered, so the palm keeps its goal, where the same reach solved on the entered body misses it, for any body", (): void => {
    const layered = BODIES.map((body) => reaching(body, true));
    playHumanOperand.keeps(
      layered,
      Object.fromEntries(BODIES.map((body) => {
        const miss = missOf(reaching(body, false), body);
        return [`authoring-over-${body}-alone`, [typeof miss === "string" ? miss : miss > AutoMovieCoreFilmTolerance.SITE || `misses by ${miss.toFixed(4)} m`, true]];
      })),
    );
  });
});

/**
 * A performer who crouches and, from the same instant, holds the right palm on
 * a point ahead of the crouched chest; the reach declared over the crouch or
 * beside it.
 */
function reaching(body: string, over: boolean): IMotionFeatureCase {
  const target: IAutoMovieVector3 = goalOf(body);
  const reach: IAutoMovieMotionHumanPartInput = { type: "input", operation: "reachArm", index: 1 };
  const prepare = AutoMovieMotionCompiler.human<string, string>({
    type: "human",
    timing: { type: "input" },
    base: { type: "entered", props: {} },
    parts: [
      { type: "input", operation: "trunkCrouch", index: 0 },
      over ? AutoMovieMotionHumanAuthoring.over(reach, [0]) : reach,
    ],
    policy: {},
  });
  return {
    name: `authoring-over-${body}-${over ? "over" : "alone"}`,
    performers: [{ subject: "a", body }],
    composition: AutoMovieMotionHumanChain.subject("a").play({
      name: "act",
      template: (context: IAutoMovieMotionHumanActionContext<object>) => prepare(context, {
        timing: {
          phases: [
            { name: "lower", length: 0.8, fixed: true, event: false },
            { name: "held", length: 0.8, fixed: true, event: true },
            { name: "rise", length: 0.8, fixed: true, event: true },
          ],
          names: {},
        },
        operands: [
          AutoMovieMotionHumanTrunk.crouch({ start: "lower", end: "end", rise: { start: "lower", end: "held" }, fall: { start: "rise", end: "end" }, depth: { type: "knee", degrees: 60 }, pitch: 15 }),
          AutoMovieMotionHumanReach.arm({
            side: "right",
            stages: [{
              type: "goal",
              start: "held",
              end: "rise",
              goal: {
                effector: { type: "hand", side: "right", surface: "palm" },
                target: { type: "world", transform: { position: target, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
                align: "frame",
              },
            }],
            start: "start",
            back: "end",
          }),
        ],
      } as never),
      params: {},
    }).node,
    promises: [{
      type: "meet",
      // The palm socket is the point the `palm` surface holds to its goal.
      a: { type: "socket", socket: "palmRight" },
      b: { type: "world", point: target },
      during: { type: "between", from: own("held"), to: own("rise") },
    }],
  };
}

/** How far the right palm lies from its goal while it is held, or why it cannot be read. */
function missOf(feature: IMotionFeatureCase, name: string): number | string {
  const film = playMotionFeatureCase(feature);
  if (!film.success) return film.errors.map(({ axis, reason }) => `${axis}: ${reason}`).join("\n");
  const at = readMotionFeatureInstant(film.value, own("held"));
  if (typeof at === "string") return at;
  const { body } = FamilyCaseKit.body(name);
  const palm = body.surfaces.regions.palmRight;
  const shown = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(palm)(film.value.bones("a")(at)[AutoMovieGeometryBoneIndex[palm.bone]]!);
  return AutoMovieGeometryVector3.distance(shown, goalOf(name));
}

/** A point 35 cm under the standing right shoulder and 45 cm ahead of it. */
function goalOf(name: string): IAutoMovieVector3 {
  const shoulder = FamilyCaseKit.body(name).body.rest[AutoMovieGeometryBoneIndex.rightUpperArm]!;
  return { x: shoulder.x, y: shoulder.y - 0.35, z: shoulder.z + 0.45 };
}

/** An event of the performer's action. */
function own(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action: "act" };
}
