import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryFilmToleranceOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanReach,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  AutoMovieMotionHumanBend as Bend,
  AutoMovieMotionHumanReach as Reach,
} from "../../../../index";
import type { IMotionFeatureCase } from "../../../../executable/cases/feature/IMotionFeatureCase";
import { playMotionFeatureCase } from "../../../../executable/cases/feature/playMotionFeatureCase";
import { readMotionFeatureInstant } from "../../../../executable/cases/feature/readMotionFeatureInstant";
import { humanPerformer, motionSession, readPerformance } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/pose/AutoMovieMotionHumanBend.test.ts",
  line: 22,
  column: 3,
};

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;
const BODIES = ["m-average", "f-small"] as const;
const TARGET: IAutoMovieVector3 = { x: -0.25, y: 1.05, z: 0.35 };
/** The right palm down with fingers forward: no forearm twist is needed. */
const PALM_DOWN = { x: 0, y: 0, z: 1, w: 0 } as const;

function reached(
  name: string,
  body: string,
  elbow: IAutoMovieMotionHumanReach.IElbow | undefined,
): IMotionFeatureCase {
  return {
    name,
    location,
    performers: [{ subject: "a", body }],
    composition: playHumanOperand.compose({
      location,
      phases: [
        { name: "reach", length: 0.6 },
        { name: "hold", length: 0.6, event: true },
        { name: "release", length: 0.6, event: true },
      ],
      declare: () => [
        Reach.arm({
          side: "right",
          stages: [{
            type: "goal",
            start: "hold",
            end: "release",
            goal: {
              effector: { type: "hand", side: "right", surface: "palm" },
              target: { type: "world", transform: { position: TARGET, rotation: PALM_DOWN } },
              align: "frame",
            },
          }],
          start: "start",
          back: "end",
          ...(elbow === undefined ? {} : { elbow }),
        }),
      ],
    }),
    promises: [{
      type: "meet",
      a: { type: "socket", socket: "palmRight" },
      b: { type: "world", point: TARGET },
      during: { type: "between", from: own("hold"), to: own("release") },
    }],
  };
}

function elbowAt(feature: IMotionFeatureCase): IAutoMovieVector3 | string {
  const film = playMotionFeatureCase(motionSession(), feature);
  if (!film.success) return film.errors.map(({ reason }) => reason).join("\n");
  const at = readMotionFeatureInstant(film.value, own("hold"));
  if (typeof at === "string") return at;
  const sample = readPerformance(film.value, at);
  return sample.performers[0]!.bones![AutoMovieGeometryBoneIndex.rightLowerArm]!.worldPosition;
}

function own(event: string): IMotionFeatureCase.IEvent {
  return { type: "event", subject: "a", event, action: "act" };
}

describe("AutoMovieMotionHumanBend", () => {
  test("toward bends the right elbow toward the authored pole frame while keeping the palm on its goal", () => {
    const pole = (x: number, y: number) =>
      Bend.toward({ type: "world", transform: { position: { x, y, z: 0 }, rotation: IDENTITY } });
    const high = (body: string) => reached(`bend-toward-out-up-${body}`, body, pole(-0.8, 1.8));
    const low = (body: string) => reached(`bend-toward-in-down-${body}`, body, pole(0.2, 0.4));

    playHumanOperand.keeps(
      BODIES.flatMap((body) => [high(body), low(body), reached(`bend-toward-none-${body}`, body, undefined)]),
      Object.fromEntries(BODIES.map((body) => {
        const up = elbowAt(high(body));
        const down = elbowAt(low(body));
        return [`bend-toward-${body}`, [
          typeof up === "string" || typeof down === "string"
            ? [up, down]
            : {
                out: down.x - up.x > AutoMovieGeometryFilmToleranceOperations.FILM_SITE
                  || `${(down.x - up.x).toFixed(4)} m further out`,
                up: up.y - down.y > AutoMovieGeometryFilmToleranceOperations.FILM_SITE
                  || `${(up.y - down.y).toFixed(4)} m higher`,
              },
          { out: true, up: true },
        ]];
      })),
    );
  });

  test("arm, solve, level, forearmLevel and crossed declare bend policies and crossed-arm operations", () => {
    for (const side of ["left", "right"] as const) {
      const shoulder = { type: "link", link: `${side}UpperArm` };
      assert.deepEqual(Bend.arm(side, "hips", 1, 0.5), {
        type: "pole", target: {
          type: "proportional", of: { type: "root" },
          x: { from: shoulder, shares: { upperArm: side === "left" ? 1 : -1 } },
          y: { from: { type: "link", link: "hips" } },
          z: { from: shoulder, shares: { upperArm: 0.5 } },
        },
      });
    }
    assert.deepEqual(Bend.solve(), { type: "strain" });
    assert.deepEqual(Bend.level(), { type: "level" });
    assert.deepEqual(Bend.forearmLevel(), { type: "forearmLevel" });

    const crossed = Bend.crossed<"folded" | "part" | "rest">({
      shares: { left: 0.5, right: 1 },
      folded: "folded",
      part: "part",
      back: "rest",
    });
    assert.equal(crossed.type, "reachBoth");
    assert.deepEqual(crossed.props.left.elbow, Bend.arm("left", "hips", 0, 1));
    assert.deepEqual(crossed.props.right.rests, [{ part: "lowerArm", on: "leftLowerArm" }]);

    const [action] = humanPerformer(location, "a", [{
      name: "crossed",
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "entered", props: {} },
        parts: [{ type: "input", operation: "reachBoth", name: "arms" }],
        policy: {},
      },
      binding: {
        timing: {
          phases: [
            { name: "fold", length: 0.6, fixed: true, event: false },
            { name: "folded", length: 0.8, fixed: true },
            { name: "part", length: 0.6, fixed: true },
            { name: "rest", length: 0.2, fixed: true },
          ],
        },
        operands: { arms: crossed },
      },
    }]).actions;
    assert.ok(action?.program.type === "program");
    const compiled = motionSession().motion.author.program(action.program);
    if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
  });
});
