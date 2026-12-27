import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { SIGNS } from "../../../internal/sign/SIGNS";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeGesturer } from "../../../internal/test/staging/placeGesturer";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionSign } from "./AutoMovieMotionSign";

useStageCompiler();

const BODIES = [{ ...placeGesturer("a"), fixed: true }];
const START = { from: STAGE_START, body: "a" } as const;

describe("Signs that a body with hands and a head gives", (): void => {
  test("both thumbs come up at the seconds that are asked for", (): void => {
    const began = { ...STAGE_START, offset: 0.1 };
    const played = playActs({
      seconds: 1.5, bodies: BODIES,
      statements: [AutoMovieMotionSign.give({
        ...START, id: "thumbs", from: began, stood: began, side: "right", both: true, sign: "thumbUp", toward: worldAt({ x: 0, y: 1.5, z: 2 }),
        times: { passes: 0, cycle: 0.5, keep: 1, ...SIGNS.thumbUp.times, arrives: 0.4, lasts: 0.5, back: 0.4 },
      })],
    });
    for (const [moment, second] of Object.entries({ shown: 0.5, leaves: 1, end: 1.4 })) assertNear(played.second(`thumbs/${moment}`), second, moment);
    for (const side of ["left", "right"] as const) {
      const [stood, shown] = [0, 0.75].map((second) => played.frame("a", `${side}Palm`, second).position.y) as [number, number];
      assert.ok(shown > stood + 0.15, `the ${side} hand rises from ${stood} to ${shown}`);
    }
  });

  test.each(["index", "palm", "gun", "thumb"] as const)("the hand comes up to point with the %s and goes back", (by): void => {
    const played = playActs({
      seconds: 1.3, bodies: BODIES,
      statements: [AutoMovieMotionSign.point({
        ...START, id: "points", side: "right", with: by, toward: worldAt({ x: 0.4, y: 1.4, z: 2 }), arrives: 0.4, lasts: 0.4, back: 0.4,
        within: { aim: 4 }, ...(by === "palm" ? { palmUp: { shift: { x: 0, y: 1, z: 0 }, within: 45 } } : {}),
      })],
    });
    for (const [moment, second] of Object.entries({ stroke0: 0.4, left0: 0.8, end: 1.2 })) assertNear(played.second(`points/${moment}`), second, moment);
    const [stood, pointed] = [0, 0.6].map((second) => played.frame("a", "rightPalm", second).position.y) as [number, number];
    if (!(pointed > stood + 0.1)) {
      const rig = played.motion.bodies.find(({ id }) => id === "a")!.rig;
      const joints = rig.coordinates.filter(({ of }) => of.startsWith("right")).flatMap(({ of, axis }) => {
        const values = [0, 0.4, 0.6, 0.8].map((second) => played.value("a", of, second, axis));
        return values.every((value) => value === values[0]) ? [] : [{ of, axis, values }];
      });
      assert.fail(JSON.stringify({ by, stood, pointed, joints }));
    }
  });

  test("the palms stand as far apart as the size that is shown, and then as the next one", (): void => {
    const played = playActs({
      seconds: 1.9, bodies: BODIES,
      statements: [AutoMovieMotionSign.size({
        ...START, id: "measures", metres: 0.25, to: { metres: 0.45, arrives: 0.5 }, fingers: "flat", place: { up: 0.1, ahead: 0.45 }, arrives: 0.5, lasts: 0.4, back: 0.4,
      })],
    });
    for (const [moment, second] of Object.entries({ stroke0: 0.5, stroke1: 1, end: 1.8 })) assertNear(played.second(`measures/${moment}`), second, moment);
    for (const [second, metres] of [[0.5, 0.25], [1.2, 0.45]] as const) {
      const [left, right] = ["leftPalm", "rightPalm"].map((palm) => played.frame("a", palm, second).position) as [ReturnType<typeof worldAt>["by"]["position"], ReturnType<typeof worldAt>["by"]["position"]];
      assertNear(distanceOf(left, right), metres, `metres between the palms at ${second} s`, 0.03);
    }
  });
});
