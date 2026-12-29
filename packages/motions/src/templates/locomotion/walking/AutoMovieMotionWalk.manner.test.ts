import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ZERO } from "../../../internal/statement/ZERO";
import { during } from "../../../internal/statement/during";
import { facing } from "../../../internal/statement/facing";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertJoined } from "../../../internal/test/staging/assertJoined";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeWalker } from "../../../internal/test/staging/placeWalker";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { AutoMovieMotionWalk } from "./AutoMovieMotionWalk";

useStageCompiler();

const { actOf, secondOf, span } = checkVaried;
const GROUND = placeBox({ id: "ground", half: { x: 8, y: 0.5, z: 6 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
const walker = (who: checkVaried.Who) =>
  placeWalker({ id: who, legs: 2, height: 0.52, speed: 0, x: who === "named" ? 0 : 4, sole: { x: 0.03, z: 0.06 } });

test.each(["walk", "onMarks"] as const)("Walk.%s varies the first transfer while the feet reach and keep their own places", (kind) => {
  const ground = onPart("ground", "top");
  checkVaried({
    seconds: 2, props: [GROUND], body: walker,
    numbers: { loads: span(0.4, "begin", "off1") },
    act: (who, { loads }) => {
      const course = {
        id: actOf(who), from: STAGE_START, loads, seconds: 0.6, shared: 0.25,
        body: { id: who, names: { leftSole: "foot0", rightSole: "foot1" } },
      };
      const x = who === "named" ? 0 : 4;
      return [kind === "walk"
        ? AutoMovieMotionWalk.walk({
            ...course, by: "scene", arms: null, on: "Sole", lifts: 0.07,
            steps: [{ side: "left", z: 0.12 }, { side: "right", z: 0.12 }],
          })
        : AutoMovieMotionWalk.onMarks({
            ...course, ground,
            marks: [
              { side: "left", to: shifted(ground, { x: x + 0.1, z: 0.12 }), lift: 0.04 },
              { side: "right", to: shifted(ground, { x: x - 0.1, z: 0.12 }), lift: 0.04 },
            ],
          })];
    },
    holds: (played, who) => {
      const time = (name: string) => secondOf(played, who, name);
      const beats = ["off1", "mid1", "land1", "off2", "mid2", "land2"];
      assertJoined(played, who, [null, "foot0", "foot1"], beats.map((name) => actOf(who) + "/" + name));
      assertNear(time("land1") - time("off1"), 0.45, "first swing");
      assertNear(time("off2") - time("land1"), 0.15, "shared support");
      assertNear(time("land2") - time("off2"), 0.45, "second swing");
      for (const [foot, step] of [["foot0", 1], ["foot1", 2]] as const) {
        const start = played.frame(who, foot, 0).position;
        const goal = { ...start, z: start.z + 0.12 };
        const place = (second: number) => played.frame(who, foot, second).position;
        assertNear(distanceOf(place(time("off" + step)), start), 0, who + " " + foot + " before departure");
        assert.ok(place(time("mid" + step)).y > start.y + 0.02, who + " " + foot + " clears the floor");
        for (const t of [time("land" + step), time("end"), played.motion.interval.end])
          assertNear(distanceOf(place(t), goal), 0, who + " " + foot + " stays planted at " + t);
      }
    },
  });
});

const holdAfterEnd = (who: checkVaried.Who) => {
  const end = { type: "instant" as const, id: `${actOf(who)}/end` };
  const kept = { type: "kept" as const, at: end };
  return (["foot0", "foot1"] as const).map((foot) => ({
    type: "relation" as const,
    id: `${who}-rest-${foot}`,
    during: during(end, null),
    // Continue the same facing frame as the final step. The walker mounts
    // its sole by a half turn about Z, with its forward tangent along +Z.
    meet: "frames" as const,
    a: onPart("ground", "top"),
    b: facing(onPart(who, foot)),
    hold: { x: kept, y: ZERO, z: kept, turnX: ZERO, turnY: ZERO, turnZ: ZERO },
  }));
};

describe("Even walking under a manner", (): void => {
  test("a manner draws the step duration of Walk.evenly while both feet advance by their steps", (): void => {
    checkVaried({
      seconds: 2.3,
      props: [GROUND],
      body: walker,
      numbers: {
        stepSeconds: {
          ...span(0.5, "begin", "end"),
          per: "body",
          read: (played, who) => (secondOf(played, who, "end") - 0.35) / 3,
        },
      },
      act: (who, { stepSeconds }) => [
        AutoMovieMotionWalk.evenly({
          id: actOf(who),
          from: STAGE_START,
          body: { id: who, names: { leftSole: "foot0", rightSole: "foot1" } },
          by: "scene",
          first: "right",
          lowers: -0.035,
          shared: 0.22,
          loads: 0.35,
          step: 0.16,
          passes: 1,
          seconds: stepSeconds,
          on: "Sole",
          lifts: 0.02,
        }),
        ...holdAfterEnd(who),
      ],
      holds: (played, who) => {
        const end = secondOf(played, who, "end");
        for (const [foot, goes] of [["foot1", 0.16], ["foot0", 0.32]] as const) {
          const stood = played.frame(who, foot, 0).position;
          assertNear(distanceOf(played.frame(who, foot, end).position, { ...stood, z: stood.z + goes }), 0, `${who} ${foot} reaches its step`, 0.003);
        }
      },
    });
  });

  test("a manner draws the loading time of Walk.evenSteps passed to Passage.steps while both feet advance", (): void => {
    checkVaried({
      seconds: 2.3,
      props: [GROUND],
      body: walker,
      numbers: {
        loads: {
          mean: 0.4,
          spread: 0.05,
          error: 0.001001,
          per: "body",
          read: (played, who) => secondOf(played, who, "end") - 1.5,
        },
      },
      act: (who, { loads }) => [
        AutoMovieMotionPassage.steps({
          ...AutoMovieMotionWalk.evenSteps({
            body: { id: who, names: { leftSole: "foot0", rightSole: "foot1" } },
            stood: STAGE_START,
            begins: `${actOf(who)}/begin`,
            stops: `${actOf(who)}/end`,
            by: "scene",
            first: "right",
            lowers: -0.035,
            shared: 0.22,
            loads,
            step: 0.16,
            passes: 1,
            seconds: 0.5,
            on: "Sole",
            lifts: 0.02,
          }),
          id: actOf(who),
          from: STAGE_START,
        }),
        ...holdAfterEnd(who),
      ],
      holds: (played, who) => {
        const end = secondOf(played, who, "end");
        for (const [foot, goes] of [["foot1", 0.16], ["foot0", 0.32]] as const) {
          const stood = played.frame(who, foot, 0).position;
          assertNear(distanceOf(played.frame(who, foot, end).position, { ...stood, z: stood.z + goes }), 0, `${who} ${foot} reaches its step`, 0.003);
        }
      },
    });
  });
});
