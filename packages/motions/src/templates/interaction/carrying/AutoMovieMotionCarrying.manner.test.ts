import type { IAutoMovieDirections, IAutoMovieFrameOffset, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { reacherTip } from "../../../internal/test/staging/reacherTip";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionCarrying } from "./AutoMovieMotionCarrying";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const PAIR = ["named", "beside"] as const;
const TIP: IAutoMovieVector3 = reacherTip(0.5, { turn: 0, lift: 40, bend: -80 });
const ground = placeBox({ id: "ground", half: { x: 8, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
const cube = (id: string, position: IAutoMovieVector3) =>
  placeBox({ id, half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: position });
const offset = (body: string, part: string | undefined, position: IAutoMovieVector3): IAutoMovieFrameOffset =>
  ({ type: "offset", from: onPart(body, part), by: { position, rotation: turnedBy("y", 0) } });

describe("Carrying under a manner", (): void => {
  test("carryHang varies its standing time and load arrival under a manner", (): void => {
    const place: IAutoMovieVector3 = { x: -0.15, y: 0.82, z: 0.6 };
    checkVaried({
      seconds: 1.6,
      props: [
        ground,
        ...PAIR.flatMap((who) => [
          cube(`kept-${who}`, checkVaried.placed(who, { ...TIP, y: TIP.y - 0.04 })),
          cube(`foot-${who}`, checkVaried.placed(who, { x: 0.5, y: 0.04, z: 0 })),
        ]),
      ],
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.5, at: ORIGIN })),
      act: (who, { arrives, lasts }) => {
        const end = at(`${checkVaried.actOf(who)}/end`);
        const grip = { a: onPart(who, "tip"), b: onPart(`kept-${who}`, "top"), hold: OPEN };
        const stand = [{ a: offset("ground", "top", checkVaried.placed(who, { x: 0.5, y: 0, z: 0 })), b: onPart(`foot-${who}`, "bottom") }] as const;
        return [
          AutoMovieMotionCarrying.carryHang({
            id: checkVaried.actOf(who), from: STAGE_START,
            moves: { type: "stands", bears: { ends: stand, lasts, balanced: [], pose: UNSTATED } },
            loads: [{ grip, place: { end: onPart(`kept-${who}`, "middle"), target: worldAt(checkVaried.placed(who, place)), arrives, stance: UNSTATED }, limb: null }],
          }),
          AutoMovieMotionContact.bear({ id: `${who} stays`, from: end, ends: stand, lasts: null, balanced: [], pose: UNSTATED }),
          AutoMovieMotionContact.hold({ id: `${who} keeps`, from: end, ...grip, lasts: null, stance: UNSTATED }),
        ];
      },
      numbers: {
        arrives: checkVaried.span(0.6, "begin", "way/places0/arrival"),
        lasts: checkVaried.span(1.2, "begin", "end"),
      },
      holds: (played, who) => {
        const id = checkVaried.actOf(who);
        const joins = [id + "/way/places0/arrival", id + "/end"];
        assertActJoins(played, who, [null, "tip"], joins);
        assertActJoins(played, `kept-${who}`, [null, "top"], joins);
        const arrives: number = checkVaried.secondOf(played, who, "way/places0/arrival");
        const end: number = checkVaried.secondOf(played, who, "end");
        for (const second of [arrives, end]) {
          assertNear(distanceOf(played.frame(`kept-${who}`, "middle", second, "left").position, checkVaried.placed(who, place)), 0, `${who} load at ${second}`);
          assertNear(distanceOf(played.frame(who, "tip", second, "left").position, played.frame(`kept-${who}`, "top", second, "left").position), 0, `${who} grip at ${second}`);
        }
      },
    });
  });
});
