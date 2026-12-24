import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryFilmToleranceOperations,
} from "@automovie/geometry";
import type {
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
import { here } from "../../../../internal/test/here";
import { motionSession, readPerformance } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

const location = here();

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

  test("crossed lays each palm on the other upper arm, either forearm over the other", () => {
    playHumanOperand.keeps((["left", "right"] as const).flatMap((over) => BODIES.map((body): IMotionFeatureCase => {
      const under = over === "left" ? "right" : "left";
      const elbow = { height: "hips", outward: 0, forward: 1 } as const;
      const folded = { type: "between", from: own("folded"), to: own("part") } as const;
      return {
        name: `bend-crossed-${over}-over-${body}`,
        location,
        performers: [{ subject: "a", body }],
        composition: playHumanOperand.compose({
          location,
          phases: [
            { name: "fold", length: 0.8 },
            { name: "folded", length: 0.8, event: true },
            { name: "part", length: 0.8, event: true },
          ],
          declare: () => [Bend.crossed<string>({
            over, above: { left: 0.5, right: 0.5 }, elbows: { left: elbow, right: elbow },
            folded: "folded", part: "part", back: "end",
          })],
        }),
        promises: [
          {
            type: "meet", on: "surface", during: folded, within: 0.02,
            a: { type: "region", region: "palmLeft" }, b: { type: "region", region: "upperArmRight" },
          },
          {
            type: "meet", on: "surface", during: folded, within: 0.02,
            a: { type: "region", region: "palmRight" }, b: { type: "region", region: "upperArmLeft" },
          },
          {
            type: "past", during: folded, along: { x: 0, y: 0, z: 1 }, minimum: 0.02,
            point: { type: "region", region: over === "left" ? "forearmLeft" : "forearmRight" },
            of: { type: "region", region: under === "left" ? "forearmLeft" : "forearmRight" },
          },
        ],
      };
    })));
  });

  test("arm, solve, level and forearmLevel declare bend policies", () => {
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
  });
});
