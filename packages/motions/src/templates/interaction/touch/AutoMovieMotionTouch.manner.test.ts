import type { IAutoMovieDirections, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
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
import { AutoMovieMotionTouch } from "./AutoMovieMotionTouch";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const PAIR = ["named", "beside"] as const;
const table = (who: checkVaried.Who) => placeBox({ id: `table-${who}`, half: { x: 0.5, y: 0.3, z: 0.2 }, mass: null, at: checkVaried.placed(who, { x: 0, y: 0.3, z: 0.65 }) });
const onTable = (who: checkVaried.Who) => ({ type: "offset" as const, from: onPart(`table-${who}`, "top"), by: { position: ORIGIN, rotation: turnedBy("y", 0) } });

describe("Touch under a manner", (): void => {
  test("touch varies its approach, stay and return times under a manner", (): void => {
    const back: IAutoMovieVector3 = { x: 0.1, y: 0.9, z: 0.5 };
    checkVaried({
      seconds: 2.4,
      props: PAIR.map(table),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.5, at: ORIGIN })),
      act: (who, { arrives, lasts, returns }) => [AutoMovieMotionTouch.touch({
        id: checkVaried.actOf(who), from: STAGE_START, arrives, lasts, stance: UNSTATED,
        ends: [{
          type: "rests", touch: { a: onTable(who), b: onPart(who, "tip"), hold: OPEN }, shape: null, strokes: null,
          returns: { end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, back)), arrives: returns, stance: UNSTATED },
        }],
      })],
      numbers: {
        arrives: checkVaried.span(0.7, "begin", "contact"),
        lasts: checkVaried.span(0.6, "contact", "leaves"),
        returns: checkVaried.span(0.5, "leaves", "end"),
      },
      holds: (played, who) => {
        const contact: number = checkVaried.secondOf(played, who, "contact");
        const leaves: number = checkVaried.secondOf(played, who, "leaves");
        const end: number = checkVaried.secondOf(played, who, "end");
        for (const second of [contact, (contact + leaves) / 2, leaves]) {
          assertNear(distanceOf(played.frame(who, "tip", second, "left").position, checkVaried.placed(who, { x: 0, y: 0.6, z: 0.65 })), 0, `${who} rests at ${second}`);
        }
        assertNear(distanceOf(played.frame(who, "tip", end).position, checkVaried.placed(who, back)), 0, `${who} returns`);
      },
    });
  });

  test("highFive varies its meeting, dwell and return times under a manner", (): void => {
    const meets: IAutoMovieVector3 = { x: 0, y: 0.95, z: 0.6 };
    const back: IAutoMovieVector3 = { x: 0.1, y: 0.8, z: 0.45 };
    checkVaried({
      seconds: 2.2,
      props: PAIR.map((who) => placeReacher({ id: `two-${who}`, length: 0.5, at: checkVaried.placed(who, { x: 0, y: 0, z: 1.2 }), facing: 180 })),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.5, at: ORIGIN })),
      act: (who, { arrives, dwell, returns }) => [AutoMovieMotionTouch.highFive({
        id: checkVaried.actOf(who), from: STAGE_START, arrives, dwell, stance: UNSTATED,
        meets: [{ a: onPart(who, "tip"), b: onPart(`two-${who}`, "tip"), hold: OPEN }],
        offers: [{ end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, meets)), stance: UNSTATED }],
        returns: [{ end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, back)), arrives: returns, stance: UNSTATED }],
      })],
      numbers: {
        arrives: checkVaried.span(0.8, "begin", "contact"),
        dwell: checkVaried.span(0.2, "contact", "leaves"),
        returns: checkVaried.span(0.5, "leaves", "end"),
      },
      holds: (played, who) => {
        const contact: number = checkVaried.secondOf(played, who, "contact");
        const leaves: number = checkVaried.secondOf(played, who, "leaves");
        const end: number = checkVaried.secondOf(played, who, "end");
        assertNear(distanceOf(played.frame(who, "tip", contact).position, checkVaried.placed(who, meets)), 0, `${who} meets`);
        for (const second of [contact, (contact + leaves) / 2, leaves]) {
          assertNear(distanceOf(played.frame(who, "tip", second, "left").position, played.frame(`two-${who}`, "tip", second, "left").position), 0, `${who} together at ${second}`);
        }
        assertNear(distanceOf(played.frame(who, "tip", end).position, checkVaried.placed(who, back)), 0, `${who} returns`);
      },
    });
  });

  test("blownKiss varies its touch, send, stay and return times under a manner", (): void => {
    const sent: IAutoMovieVector3 = { x: 0.1, y: 0.95, z: 0.7 };
    const back: IAutoMovieVector3 = { x: 0, y: 0.8, z: 0.4 };
    checkVaried({
      seconds: 3.0,
      props: PAIR.map(table),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.5, at: ORIGIN })),
      act: (who, { arrives, dwell, sends, stays, returns }) => [AutoMovieMotionTouch.blownKiss({
        id: checkVaried.actOf(who), from: STAGE_START, touch: { a: onTable(who), b: onPart(who, "tip"), hold: OPEN }, arrives, dwell,
        sends: { end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, sent)), arrives: sends, stance: UNSTATED },
        opens: null, stays, stance: UNSTATED,
        returns: { end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, back)), arrives: returns, stance: UNSTATED },
      })],
      numbers: {
        arrives: checkVaried.span(0.8, "begin", "contact"),
        dwell: checkVaried.span(0.2, "contact", "leaves"),
        sends: checkVaried.span(0.5, "leaves", "sent"),
        stays: checkVaried.span(0.3, "sent", "way/sends/end"),
        returns: checkVaried.span(0.5, "way/sends/end", "end"),
      },
      holds: (played, who) => {
        const contact: number = checkVaried.secondOf(played, who, "contact");
        const leaves: number = checkVaried.secondOf(played, who, "leaves");
        const sentAt: number = checkVaried.secondOf(played, who, "sent");
        const sentEnd: number = checkVaried.secondOf(played, who, "way/sends/end");
        const end: number = checkVaried.secondOf(played, who, "end");
        for (const second of [contact, leaves]) {
          assertNear(distanceOf(played.frame(who, "tip", second, "left").position, checkVaried.placed(who, { x: 0, y: 0.6, z: 0.65 })), 0, `${who} touch at ${second}`);
        }
        for (const second of [sentAt, sentEnd]) {
          assertNear(distanceOf(played.frame(who, "tip", second, "left").position, checkVaried.placed(who, sent)), 0, `${who} sent at ${second}`);
        }
        assertNear(distanceOf(played.frame(who, "tip", end).position, checkVaried.placed(who, back)), 0, `${who} returns`);
      },
    });
  });
});
