import type { IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionAquatic } from "./AutoMovieMotionAquatic";

useStageCompiler();

const { actOf, placed, secondOf, span } = checkVaried;
const PAIR = ["named", "beside"] as const;

describe("A body in water under a manner", (): void => {
  test("a manner draws how fast a limb treads, and every cycle goes from one turn to the other", (): void => {
    checkVaried({
      seconds: 4.6, body: (id) => placeReacher({ id, length: 0.3, at: placed(id, ORIGIN) }),
      numbers: { period: { ...span(1, "begin", "end", 4), per: "body" } },
      cut: ["begin", "end", "tip", 5 / 16],
      act: (who, { period }, stop) => [AutoMovieMotionAquatic.treadWater({
        ...stop, id: actOf(who), from: STAGE_START, body: who, period, cycles: 4, ramp: 0.3,
        limbs: [{ id: "arm", phase: 0, joints: [{ of: "turn", sign: 1, curve: { mean: 20, sines: [{ amplitude: 10, phase: 0.25 }] } }] }],
        stays: { frame: onPart(who), in: { type: "world" }, place: placed(who, ORIGIN), spread: { distance: 0.01, angle: 5 } },
      })],
      holds: (played, who) => {
        const period = secondOf(played, who, "end") / 4;
        assertActJoins(played, who, [null, "tip"], [`${actOf(who)}/end`]);
        for (const [cycles, degrees] of [[1, 30], [1.5, 10], [2, 30], [2.5, 10]] as const) assertNear(played.value(who, "turn", cycles * period), degrees, `${who} after ${cycles} cycles`, 0.5);
        assertNear(distanceOf(played.frame(who, null, 2 * period).position, placed(who, ORIGIN)), 0, `${who} stays`, 0.01);
      },
    });
  });

  test("a manner draws how fast and how far a stroke goes, and the trunk comes to the same place", (): void => {
    const trunkAt = (who: checkVaried.Who, z: number): IAutoMovieVector3 => placed(who, { x: -1, y: 1, z });
    checkVaried({
      seconds: 2.6,
      props: PAIR.map((who) => placeBox({ id: `trunk of ${who}`, half: { x: 0.2, y: 0.1, z: 0.5 }, mass: 30, at: trunkAt(who, 0) })),
      body: (id) => placeReacher({ id, length: 0.3, at: placed(id, ORIGIN) }),
      numbers: {
        period: span(1, "begin", "end", 2),
        reach: { mean: 40, spread: 8, error: 0.5, read: (played, who) => played.value(who, "turn", secondOf(played, who, "way/strokes/way/reach1")) },
      },
      cut: ["begin", "way/strokes/way/reach0", "tip"],
      act: (who, { period, reach }, stop) => [AutoMovieMotionAquatic.swim({
        ...stop, id: actOf(who), from: STAGE_START,
        strokes: {
          period: { least: period, most: period }, count: 2,
          parts: [{
            id: "arm", phase: 0, overlap: 0.2, contacts: [], joints: [],
            positions: ([["reach", 0.5, reach], ["back", 1, 0]] as const).map(([name, share, value]) => ({ name, share, root: null, named: [], bends: [{ coordinate: { body: who, of: "turn" }, value }] })),
          }],
        },
        carrier: {
          pace: { type: "even", ramp: 0.2 },
          course: { type: "points", frame: onPart(`trunk of ${who}`), in: { type: "world" }, points: [{ place: trunkAt(who, 2) }], attitude: { type: "along", axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 } } },
        },
      })],
      holds: (played, who) => {
        const end = secondOf(played, who, "end");
        const joins = [`${actOf(who)}/way/strokes/way/back0`, `${actOf(who)}/end`];
        assertNear(played.second(joins[0]!), end / 2, "first stroke border");
        assertActJoins(played, who, ["tip"], joins);
        assertActJoins(played, `trunk of ${who}`, [null], joins);
        assertNear(played.value(who, "turn", end, undefined, "left"), 0, `${who} is back`, 0.5);
        assertNear(distanceOf(played.frame(`trunk of ${who}`, null, end, "left").position, trunkAt(who, 2)), 0, `the trunk of ${who} is there`);
        assertNear(played.frame(`trunk of ${who}`, null, end / 2).position.z, 1, `the trunk of ${who} is half way`);
      },
    });
  });
});
