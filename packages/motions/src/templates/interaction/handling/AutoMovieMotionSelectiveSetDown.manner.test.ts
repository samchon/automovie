import type { IAutoMovieDirections, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { AutoMovieMotionSelectiveSetDown } from "./AutoMovieMotionSelectiveSetDown";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const PAIR = ["named", "beside"] as const;
const onTable = (who: checkVaried.Who, x: number) => ({ type: "offset" as const, from: onPart(`table-${who}`, "top"), by: { position: { x, y: 0, z: 0 }, rotation: turnedBy("y", 0) } });

describe("Selective set down under a manner", (): void => {
  test("stage varies its pick-up, stow and set-down times under a manner while keeping the first thing stowed", (): void => {
    const takes = (who: checkVaried.Who, id: string, x: number, carried: IAutoMovieVector3, arrives: Parameters<typeof AutoMovieMotionSelectiveSetDown.stage>[0]["takes"]["arrives"]) => ({
      support: { a: onTable(who, x), b: onPart(id, "bottom"), clear: 0.04 },
      grip: { a: onPart(who, "tip"), b: onPart(id, "top"), hold: OPEN },
      arrives, loads: 0.1, closes: null, stance: UNSTATED,
      carry: { end: onPart(id, "middle"), target: worldAt(checkVaried.placed(who, carried)), arrives: 0.6, stance: UNSTATED },
    });
    checkVaried({
      seconds: 5.4,
      props: PAIR.flatMap((who) => [
        placeReacher({ id: `palm-${who}`, length: 0.45, at: checkVaried.placed(who, { x: 0, y: 0, z: 1.2 }), facing: 180 }),
        placeBox({ id: `table-${who}`, half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: checkVaried.placed(who, { x: 0, y: 0.3, z: 0.6 }) }),
        placeBox({ id: `kept-${who}`, half: { x: 0.03, y: 0.03, z: 0.03 }, mass: 0.1, at: checkVaried.placed(who, { x: 0.15, y: 0.63, z: 0.6 }) }),
        placeBox({ id: `put-${who}`, half: { x: 0.03, y: 0.03, z: 0.03 }, mass: 0.1, at: checkVaried.placed(who, { x: -0.15, y: 0.63, z: 0.6 }) }),
      ]),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.45, at: ORIGIN })),
      act: (who, { retained, selected, overlap, sets, releases }) => [
        AutoMovieMotionSelectiveSetDown.stage({
          id: checkVaried.actOf(who), from: STAGE_START,
          takes: takes(who, `kept-${who}`, 0.15, { x: 0.1, y: 0.85, z: 0.6 }, retained),
          selects: takes(who, `put-${who}`, -0.15, { x: -0.1, y: 0.85, z: 0.6 }, selected),
          stowed: 0.6,
          stows: { to: { a: onPart(`palm-${who}`, "tip"), b: onPart(`kept-${who}`, "bottom"), hold: OPEN }, overlap, holds: null, closes: null, stance: UNSTATED },
          sets: { place: { a: onTable(who, 0), b: onPart(`put-${who}`, "bottom"), clear: 0.04 }, arrives: sets, releases, opens: null, returns: null, stays: null, stance: UNSTATED },
        }),
        AutoMovieMotionContact.rest({
          id: `${who} waits`, from: STAGE_START, a: onTable(who, -0.15), b: onPart(`put-${who}`, "bottom"),
          lasts: at(`${checkVaried.actOf(who)}/stowed`), stance: UNSTATED,
        }),
      ],
      numbers: {
        retained: checkVaried.span(0.7, "begin", "retained"),
        overlap: checkVaried.span(0.2, "way/stows/regrasped", "stowed"),
        selected: checkVaried.span(0.7, "stowed", "selected"),
        sets: checkVaried.span(0.7, "way/selects/end", "settled"),
        releases: checkVaried.span(0.2, "settled", "leaves"),
      },
      holds: (played, who) => {
        const stowed: number = checkVaried.secondOf(played, who, "stowed");
        const settled: number = checkVaried.secondOf(played, who, "settled");
        for (const second of [stowed, settled, 5.4]) {
          assertNear(distanceOf(played.frame(`palm-${who}`, "tip", second, "left").position, played.frame(`kept-${who}`, "bottom", second, "left").position), 0, `${who} keeps first at ${second}`);
        }
        for (const second of [settled, 5.4]) {
          assertNear(distanceOf(played.frame(`put-${who}`, null, second).position, checkVaried.placed(who, { x: 0, y: 0.63, z: 0.6 })), 0, `${who} puts second at ${second}`);
        }
      },
    });
  });
});
