import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionBow } from "./AutoMovieMotionBow";

useStageCompiler();

const { actOf, aside, secondOf, span } = checkVaried;

/** Degrees by which one place lies ahead of upright over another. */
const lean = (from: IAutoMovieVector3, to: IAutoMovieVector3): number =>
  (AutoMovieGeometryMath.atan2(to.z - from.z, to.y - from.y) * 180) / Math.PI;

describe("Bowing under a manner", (): void => {
  test("a manner draws when a bow lowers, stays and rises while feet stay planted and the trunk leans as asked", (): void => {
    checkVaried({
      seconds: 3,
      body: (who) => aside(who, placeAthlete(who, "f-average", "feet")),
      numbers: {
        still: span(0.3, "begin", "still"),
        lowers: span(0.7, "still", "low"),
        stays: span(0.4, "low", "left"),
        rises: span(0.6, "left", "risen"),
      },
      act: (who, beats) => [
        AutoMovieMotionBow.bow({
          id: actOf(who),
          from: STAGE_START,
          body: who,
          ...beats,
          degrees: 35,
          tolerance: 3,
        }),
      ],
      holds: (played, who) => {
        const low = secondOf(played, who, "low");
        const left = secondOf(played, who, "left");
        const risen = secondOf(played, who, "risen");
        const trunk = (second: number): number =>
          lean(played.frame(who, null, second).position, played.frame(who, "chest", second).position);
        assertNear(trunk(low), 35, `${who} trunk lean at low`, 4);
        assertNear(trunk(left), 35, `${who} trunk stays low`, 4);
        assertNear(trunk(risen), 0, `${who} trunk returns upright`, 6);
        for (const side of ["left", "right"] as const) {
          const stood = played.frame(who, `${side}Sole`, 0).position;
          for (const second of [low, left, risen])
            assertNear(distanceOf(played.frame(who, `${side}Sole`, second).position, stood), 0, `${who} ${side} sole stays`, 0.003);
        }
      },
    });
  });
});
