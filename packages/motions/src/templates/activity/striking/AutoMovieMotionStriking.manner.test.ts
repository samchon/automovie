import type { IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import type { IPlayedActs } from "../../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertEventOrder } from "../../../internal/test/staging/assertEventOrder";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionStriking } from "./AutoMovieMotionStriking";

useStageCompiler();

const { actOf, placed, secondOf, span } = checkVaried;
type Who = checkVaried.Who;
const PAIR = ["named", "beside"] as const;
const TARGET: IAutoMovieVector3 = { x: 0, y: 0.7, z: 0.7 };
const UP: IAutoMovieVector3 = { x: 0, y: 0.95, z: 0.5 };
const BACK: IAutoMovieVector3 = { x: 0.1, y: 0.95, z: 0.5 };
const PAD = placeBox({ id: "pad", half: { x: 0.03, y: 0.03, z: 0.03 }, mass: null, at: { x: 9, y: 1, z: 5 } });

const arm = (id: Who) => placeReacher({ id, length: 0.5, at: placed(id, ORIGIN) });
const goes = (who: Who, place: IAutoMovieVector3) => ({ end: onPart(who, "tip"), target: worldAt(placed(who, place)), stance: UNSTATED });
const blow = (who: Who) => ({
  end: onPart(who, "tip"), target: worldAt(placed(who, TARGET)), speed: { along: { x: 0, y: 0, z: 1 }, value: 1, tolerance: 0.05 },
  windup: { type: "place", turn: { x: 0, y: 0.05, z: -0.25 } }, between: { a: { bodies: [who], only: [{ body: who, part: "far" }] }, b: { bodies: ["pad"] } },
  law: { type: "pass" }, grips: [], holds: null, goes: null, raises: [], returns: [], bearings: [], balanced: [], root: null, named: [], free: [],
} as const);

/** Whether the arm is at a place at a moment of its act. */
const isAt = (played: Required<IPlayedActs>, who: Who, moment: string, place: IAutoMovieVector3): void =>
  assertNear(distanceOf(played.frame(who, "tip", secondOf(played, who, moment), "left").position, placed(who, place)), 0, `${who} at ${moment}`);

describe("Bodies that fight under a manner", (): void => {
  test("a manner draws the beats of a blow, and it meets its target with its speed", (): void => {
    checkVaried({
      seconds: 2.4, props: [PAD], body: arm,
      numbers: { preparation: span(0.65, "begin", "turn"), delivery: span(0.45, "turn", "contact"), finish: span(0.35, "contact", "finish"), returns: span(0.5, "finish", "end") },
      act: (who, { preparation, delivery, finish, returns }) => [AutoMovieMotionStriking.blow({
        ...blow(who), id: actOf(who), from: STAGE_START, preparation, delivery, finish, returns: [{ ...goes(who, BACK), arrives: returns }],
      })],
      holds: (played, who) => {
        isAt(played, who, "contact", TARGET);
        isAt(played, who, "end", BACK);
        const second = secondOf(played, who, "contact");
        const [before, after] = [-0.0005, 0.0005].map((beside) => played.frame(who, "tip", second + beside).position.z) as [number, number];
        assertNear((after - before) / 0.001, 1, `speed of ${who}`, 0.06);
      },
    });
  });

  test("a manner draws when a guard is taken and how long it is kept", (): void => {
    checkVaried({
      seconds: 1.8, body: arm, numbers: { arrives: span(0.5, "begin", "arrival"), lasts: span(0.8, "arrival", "end") },
      cut: ["begin", "arrival", "tip"],
      act: (who, { arrives, lasts }, stop) => [AutoMovieMotionStriking.guard({
        ...stop, id: actOf(who), from: STAGE_START, goes: null, arrives, lasts, sways: [], looks: [], stance: UNSTATED, raises: [{ ...goes(who, UP), arrives: "guard" }],
      })],
      holds: (played, who) => {
        assertActJoins(played, who, ["tip"], [actOf(who) + "/arrival", actOf(who) + "/end"]);
        for (const moment of ["arrival", "end"]) {
          const second = secondOf(played, who, moment);
          assertNear(secondOf(played, who, "way/raises0/" + moment), second, "hand follows " + moment, 0);
          isAt(played, who, moment, UP);
          assertNear(distanceOf(played.frame(who, "tip", second, "right").position, placed(who, UP)), 0, who + " after " + moment);
        }
      },
    });
  });

  test("a manner draws how late a defence sets out and how long it stays, and it is there when the attack comes", (): void => {
    checkVaried({
      seconds: 2.4, props: [PAD, ...PAIR.map((who) => placeReacher({ id: `foe of ${who}`, length: 0.5, at: placed(who, { x: 1.5, y: 0, z: 0 }) }))], body: arm,
      numbers: { reads: span(0.3, "begin", "read"), arrives: span(0.45, "read", "arrival"), lasts: span(0.2, "contact", "leaves"), returns: span(0.5, "leaves", "end") },
      act: (who, { reads, arrives, lasts, returns }) => {
        const foe = `foe of ${who}`;
        return [
          AutoMovieMotionStriking.defend({
            id: actOf(who), from: STAGE_START, reads, goes: null, arrives, contact: { type: "instant", id: `${foe} hits/contact` }, lasts, stance: UNSTATED,
            answers: [goes(who, UP)], returns: [{ ...goes(who, BACK), arrives: returns }],
          }),
          AutoMovieMotionStriking.blow({
            ...blow(who), id: `${foe} hits`, from: STAGE_START, preparation: 0.6, delivery: 0.5, finish: 0.3,
            end: onPart(foe, "tip"), target: worldAt(placed(who, { ...TARGET, x: 1.5 })), between: { a: { bodies: [foe], only: [{ body: foe, part: "far" }] }, b: { bodies: ["pad"] } },
          }),
        ];
      },
      holds: (played, who) => {
        assertNear(secondOf(played, who, "contact"), 1.1, `the attack on ${who} comes when it comes`);
        for (const moment of ["arrival", "contact", "leaves"]) isAt(played, who, moment, UP);
        isAt(played, who, "end", BACK);
      },
    });
  });

  test("a manner draws when the blows of an exchange set out and when the second is answered, and each meets its target", (): void => {
    const foeAt = { x: 1.5, y: 0, z: 0 };
    const beside = ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => ({ x: x + foeAt.x, y, z });
    checkVaried({
      seconds: 3.8, props: [PAD, ...PAIR.map((who) => placeReacher({ id: `foe of ${who}`, length: 0.5, at: placed(who, foeAt) }))], body: arm,
      numbers: {
        first: span(0.2, "begin", "set0"), next: span(0.5, "contact0", "set1"),
        reads: span(0.3, "set1", "answer1x0/read"), arrives: span(0.45, "answer1x0/read", "answer1x0/arrival"),
        lasts: span(0.2, "contact1", "answer1x0/leaves"), returns: span(0.5, "answer1x0/leaves", "answer1x0/end"),
      },
      act: (who, { first, next, reads, arrives, lasts, returns }) => {
        const struck = { ...blow(who), preparation: 0.6, delivery: 0.45, finish: 0.3 };
        const answers = (place: IAutoMovieVector3) => ({ end: onPart(`foe of ${who}`, "tip"), target: worldAt(placed(who, beside(place))), stance: UNSTATED });
        return [AutoMovieMotionStriking.exchange({
          id: actOf(who), from: STAGE_START,
          blows: [{ when: first, blow: struck, answers: [] }, {
            when: next, blow: struck,
            answers: [{ reads, goes: null, arrives, lasts, stance: UNSTATED, answers: [answers(UP)], returns: [{ ...answers(BACK), arrives: returns }] }],
          }],
        })];
      },
      holds: (played, who) => {
        assertEventOrder(played, [
          "set0", "contact0", "set1", "answer1x0/read", "answer1x0/arrival", "contact1", "answer1x0/leaves", "end", "answer1x0/end",
        ].map((moment) => `${actOf(who)}/${moment}`));
        for (const [moment, place] of [["arrival", UP], ["leaves", UP], ["end", BACK]] as const) {
          const tip = played.frame(`foe of ${who}`, "tip", secondOf(played, who, `answer1x0/${moment}`), "left").position;
          assertNear(distanceOf(tip, placed(who, beside(place))), 0, `the answer to ${who} at ${moment}`);
        }
        for (const index of [0, 1]) {
          assertNear(secondOf(played, who, `contact${index}`) - secondOf(played, who, `set${index}`), 1.05, `blow ${index} of ${who} takes its time`);
          isAt(played, who, `contact${index}`, TARGET);
        }
      },
    });
  });
});
