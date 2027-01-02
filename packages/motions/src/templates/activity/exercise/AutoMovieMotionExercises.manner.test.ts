import type { IAutoMovieStagingNumber, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { underFeet } from "../../../internal/whole-body/underFeet";
import { AutoMovieMotionExercise } from "./AutoMovieMotionExercise";
import { AutoMovieMotionWorkout } from "./AutoMovieMotionWorkout";

useStageCompiler();

const { actOf, aside, placed, secondOf, span } = checkVaried;

describe("Repetitions under a manner", (): void => {
  test("a manner draws how fast and how far a repetition goes, and every one comes back", (): void => {
    const back: IAutoMovieVector3 = { x: 0.1, y: 0.95, z: 0.5 };
    checkVaried({
      seconds: 3.4, body: (id) => placeReacher({ id, length: 0.5, at: placed(id, ORIGIN) }),
      numbers: {
        comes: span(0.4, "begin", "starts"), period: span(0.9, "starts", "worked", 2), returns: span(0.5, "worked", "end"),
        low: { mean: -45, spread: 8, error: 0.501, read: (played, who) => played.value(who, "bend", secondOf(played, who, "way/set/way/low0")) },
      },
      act: (who, { comes, period, returns, low }) => {
        const bent = (name: string, share: number, value: IAutoMovieStagingNumber) => ({ name, share, root: null, named: [], bends: [{ coordinate: { body: who, of: "bend" }, value }] });
        return [AutoMovieMotionWorkout.workout({
          id: actOf(who), from: STAGE_START, arrives: comes, holds: [], stance: UNSTATED,
          set: { period: { least: period, most: period }, count: 2, parts: [{ id: "arm", phase: 0, overlap: 0.2, contacts: [], joints: [], positions: [bent("low", 0.5, low), bent("high", 1, -80)] }] },
          returns: [{ end: onPart(who, "tip"), target: worldAt(placed(who, back)), arrives: returns, stance: UNSTATED }],
        })];
      },
      holds: (played, who) => {
        for (const pass of [0, 1]) assertNear(played.value(who, "bend", secondOf(played, who, `way/set/way/high${pass}`)), -80, `${who} is up after pass ${pass}`, 0.501);
        assertNear(distanceOf(played.frame(who, "tip", secondOf(played, who, "end"), "left").position, placed(who, back)), 0, `${who} goes back`);
      },
    });
  });

  test("a manner draws how long a person stands before an exercise while both feet stay planted", (): void => {
    checkVaried({
      seconds: 2,
      body: (who) => aside(who, placeAthlete(who, "f-average", "feet")),
      numbers: {
        still: span(0.4, "begin", "still"),
      },
      act: (who, { still }) => [
        AutoMovieMotionExercise.exercise({
          id: actOf(who),
          from: STAGE_START,
          body: who,
          ground: underFeet(who, STAGE_START),
          kind: "quietStand",
          side: "right",
          still,
          seconds: { settled: 0.4, held: 0.4 },
        }),
      ],
      holds: (played, who) => {
        const joins = ["still", "settled", "end"].map((beat) => actOf(who) + "/" + beat);
        assertActJoins(played, who, [null, "leftSole", "rightSole"], joins);
        const stillAt = secondOf(played, who, "still");
        const settled = secondOf(played, who, "settled");
        const end = secondOf(played, who, "end");
        assertNear(settled - stillAt, 0.4, `${who} settles in 0.4 s`, 0.002);
        assertNear(end - settled, 0.4, `${who} holds for 0.4 s`, 0.002);
        for (const side of ["left", "right"] as const) {
          const stood = played.frame(who, `${side}Sole`, 0).position;
          assertNear(distanceOf(played.frame(who, `${side}Sole`, end).position, stood), 0, `${who} ${side} sole stays`, 0.003);
        }
      },
    });
  });
});
