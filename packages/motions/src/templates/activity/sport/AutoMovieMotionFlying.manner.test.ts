import type { IAutoMovieDirections, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import type { IPlayedActs } from "../../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { reacherTip } from "../../../internal/test/staging/reacherTip";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionThrowing } from "./AutoMovieMotionThrowing";

useStageCompiler();

const { actOf, placed, secondOf, span } = checkVaried;
type Who = checkVaried.Who;
const PAIR = ["named", "beside"] as const;
const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const SMALL: IAutoMovieVector3 = { x: 0.03, y: 0.03, z: 0.03 };
const BACK: IAutoMovieVector3 = { x: 0.1, y: 0.95, z: 0.5 };
const STANDS = { bearings: [], balanced: [], root: null, named: [], free: [] } as const;

const ballOf = (who: Who) => onPart(`ball of ${who}`, "middle");
const goesBack = (who: Who) => ({ end: onPart(who, "tip"), target: worldAt(placed(who, BACK)), stance: UNSTATED });

/** Whether a part is at a place of the world at a moment of the act. */
function isAt(played: Required<IPlayedActs>, who: Who, [body, part]: readonly [string, string], moment: string, place: IAutoMovieVector3): void {
  assertNear(distanceOf(played.frame(body, part, secondOf(played, who, moment), "left").position, placed(who, place)), 0, `${part} of ${body} at ${moment}`);
}

describe("Things that fly under a manner", (): void => {
  test("a manner draws the beats of a throw, and the thing reaches its place all the same", (): void => {
    const start = reacherTip(0.5, { turn: 0, lift: 40, bend: -80 });
    const target: IAutoMovieVector3 = { x: 0.2, y: 0.5, z: 2.2 };
    checkVaried({
      seconds: 2.4, props: PAIR.map((who) => placeBox({ id: `ball of ${who}`, half: SMALL, mass: 0.2, at: placed(who, start) })),
      body: (id) => placeReacher({ id, length: 0.5, at: placed(id, ORIGIN) }),
      numbers: {
        preparation: span(0.6, "begin", "turn"), delivery: span(0.45, "turn", "release"), finish: span(0.4, "release", "finish"),
        flies: span(0.6, "release", "arrival"), returns: span(0.5, "finish", "end"),
      },
      act: (who, { preparation, delivery, finish, flies, returns }) => [AutoMovieMotionThrowing.throwObject({
        id: actOf(who), from: STAGE_START, thrown: ballOf(who), grips: [{ a: onPart(who, "tip"), b: ballOf(who), hold: OPEN }],
        windup: { type: "joints", joints: [
          { coordinate: { body: who, of: "lift" }, begins: 0.3, turn: 45, at: 10, share: 0.7 },
          { coordinate: { body: who, of: "bend" }, begins: 0.2, turn: -130, at: -70, share: 0.6 },
        ] },
        leaves: { type: "place", target: worldAt(placed(who, target)), arrives: flies }, preparation, delivery, finish, opens: null, goes: null, guides: [],
        returns: [{ ...goesBack(who), arrives: returns }], ...STANDS,
      })],
      holds: (played, who) => {
        const turn = secondOf(played, who, "turn");
        assertNear(distanceOf(played.frame(who, "tip", turn).position, played.frame(`ball of ${who}`, "middle", turn).position), 0, `${who} holds it in the turn`);
        isAt(played, who, [`ball of ${who}`, "middle"], "arrival", target);
        isAt(played, who, [who, "tip"], "end", BACK);
      },
    });
  });
});
