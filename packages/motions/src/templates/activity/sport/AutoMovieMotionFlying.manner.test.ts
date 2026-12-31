import type { IAutoMovieDirections, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import { shifted } from "../../../internal/statement/shifted";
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
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionSport } from "./AutoMovieMotionSport";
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

  test("a manner draws how softly a thing is caught and how long it is held", (): void => {
    const met: IAutoMovieVector3 = { x: 0, y: 0.9, z: 0.7 };
    const drawn: IAutoMovieVector3 = { x: 0, y: 0.85, z: 0.55 };
    checkVaried({
      seconds: 1.8, gravity: 0,
      props: PAIR.map((who) => placeBox({ id: `ball of ${who}`, half: SMALL, mass: 0.2, at: placed(who, { ...met, z: met.z + 0.6 }), velocity: { x: 0, y: 0, z: -1 } })),
      body: (id) => placeReacher({ id, length: 0.5, at: placed(id, ORIGIN) }),
      numbers: { loads: span(0.1, "contact", "closed"), lasts: span(0.6, "closed", "leaves"), gives: span(0.35, "contact", "end") },
      act: (who, { loads, lasts, gives }) => [AutoMovieMotionThrowing.catchObject({
        id: actOf(who), from: STAGE_START, goes: null, arrives: 0.6, loads, lasts, stance: UNSTATED,
        // Beside the tip, so that both are free of each other when it lets go.
        holds: [{ grip: { a: shifted(onPart(who, "tip"), { y: 0.06 }), b: ballOf(who), hold: OPEN }, closes: null }],
        gives: { end: ballOf(who), target: worldAt(placed(who, drawn)), arrives: gives, stance: UNSTATED },
      })],
      holds: (played, who) => {
        isAt(played, who, [`ball of ${who}`, "middle"], "contact", met);
        isAt(played, who, [`ball of ${who}`, "middle"], "end", drawn);
        for (const moment of ["contact", "end", "leaves"]) {
          const second = secondOf(played, who, moment);
          assertNear(distanceOf(played.frame(who, "tip", second, "left").position, played.frame(`ball of ${who}`, "middle", second, "left").position), 0.06, `${who} holds it at ${moment}`);
        }
      },
    });
  });

  test("a manner draws the beats of a hit, and the thing lies until it is hit and reaches its place", (): void => {
    const middle: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.7 };
    // Level at 1.5 m/s, it falls for 0.3 s.
    const target: IAutoMovieVector3 = { x: 0, y: middle.y - (9.81 * 0.3 * 0.3) / 2, z: middle.z + 0.45 };
    const radius = 0.02;
    checkVaried({
      seconds: 2.4,
      props: PAIR.flatMap((who) => [
        placeBox({ id: `ball of ${who}`, half: SMALL, mass: 0.2, at: placed(who, middle) }),
        placeBox({ id: `tee of ${who}`, half: { x: 0.02, y: 0.335, z: 0.02 }, mass: null, at: placed(who, { ...middle, y: 0.335 }) }),
      ]),
      body: (id) => placeReacher({ id, length: 0.5, at: placed(id, ORIGIN), values: { lift: 60, bend: -120 } }),
      numbers: { preparation: span(0.65, "begin", "turn"), delivery: span(0.4, "turn", "contact"), finish: span(0.35, "contact", "finish"), returns: span(0.5, "finish", "end") },
      act: (who, { preparation, delivery, finish, returns }) => [
        AutoMovieMotionSport.implementHit({
          id: actOf(who), from: STAGE_START, end: shifted(onPart(who, "tip"), { y: -radius }), target: worldAt(placed(who, { ...middle, z: middle.z - 0.03 - radius })),
          speed: { along: { x: 0, y: 0, z: 1 }, value: 2, tolerance: 0.05 }, windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.25 } },
          between: { a: { bodies: [who], only: [{ body: who, part: "far" }] }, b: { bodies: [`ball of ${who}`] } }, law: { type: "solid", depth: 0 },
          preparation, delivery, finish, grips: [], holds: null, struck: ballOf(who), leaves: { type: "place", target: worldAt(placed(who, target)), arrives: 0.3 },
          goes: null, raises: [], returns: [{ ...goesBack(who), arrives: returns }], ...STANDS,
        }),
        AutoMovieMotionContact.rest({
          id: `${who} lies`, from: STAGE_START, a: onPart(`tee of ${who}`, "top"), b: onPart(`ball of ${who}`, "bottom"), lasts: { type: "instant", id: `${actOf(who)}/contact` }, stance: UNSTATED,
        }),
      ],
      holds: (played, who) => {
        for (const moment of ["turn", "contact"]) isAt(played, who, [`ball of ${who}`, "middle"], moment, middle);
        isAt(played, who, [`ball of ${who}`, "middle"], "arrival", target);
        isAt(played, who, [who, "tip"], "end", BACK);
      },
    });
  });
});
