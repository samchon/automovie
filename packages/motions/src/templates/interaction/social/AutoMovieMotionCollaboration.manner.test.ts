import type { IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionCollaboration } from "./AutoMovieMotionCollaboration";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const MEETS: IAutoMovieVector3 = { x: 0, y: 0.95, z: 0.6 };
const PAIR = ["named", "beside"] as const;

describe("Collaboration under a manner", (): void => {
  test("bucketBrigadePass varies its lift, pass, dwell, stack and release times under a manner", (): void => {
    const side = (id: string): IAutoMovieFrameReference =>
      ({ type: "offset", from: onPart(id, "middle"), by: { position: { x: 0, y: 0, z: 0.04 }, rotation: turnedBy("x", 90) } });
    const on = (table: string): IAutoMovieFrameReference =>
      ({ type: "offset", from: onPart(table, "top"), by: { position: ORIGIN, rotation: turnedBy("y", 0) } });
    checkVaried({
      seconds: 3.2,
      props: PAIR.flatMap((who) => [
        placeReacher({ id: `two-${who}`, length: 0.5, at: checkVaried.placed(who, { x: 0, y: 0, z: 1.2 }), facing: 180 }),
        placeBox({ id: `source-${who}`, half: { x: 0.25, y: 0.3, z: 0.08 }, mass: null, at: checkVaried.placed(who, { x: 0, y: 0.3, z: 0.42 }) }),
        placeBox({ id: `goal-${who}`, half: { x: 0.25, y: 0.3, z: 0.08 }, mass: null, at: checkVaried.placed(who, { x: 0, y: 0.3, z: 0.78 }) }),
        placeBox({ id: `bucket-${who}`, half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: checkVaried.placed(who, { x: 0, y: 0.64, z: 0.42 }) }),
      ]),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.5, at: ORIGIN })),
      cut: ["way/item0Step0/end", "way/item0Step1/offered", "tip"],
      act: (who, { lifts, offers, dwell, stacks, releases }, stop) => [AutoMovieMotionCollaboration.bucketBrigadePass({
        ...stop, id: checkVaried.actOf(who), from: STAGE_START, bearings: [], balanced: [],
        items: [{
          lifts: {
            support: { a: on(`source-${who}`), b: onPart(`bucket-${who}`, "bottom"), clear: 0.03 },
            grip: { a: onPart(who, "tip"), b: onPart(`bucket-${who}`, "top"), hold: OPEN },
            arrives: lifts, loads: 0.2, closes: null, carry: null, stays: 0, pose: UNSTATED,
          },
          passes: [{
            offers: { end: onPart(`bucket-${who}`, "middle"), target: worldAt(checkVaried.placed(who, MEETS)), arrives: offers, stance: UNSTATED },
            dwell, receives: UNSTATED, returns: [],
            takes: { grip: { a: onPart(`two-${who}`, "tip"), b: side(`bucket-${who}`), hold: OPEN }, closes: null, opens: null },
          }],
          stacks: {
            place: { a: on(`goal-${who}`), b: onPart(`bucket-${who}`, "bottom"), clear: 0.03 },
            arrives: stacks, releases, opens: null, returns: null, stays: null, pose: UNSTATED,
          },
        }],
      })],
      numbers: {
        lifts: checkVaried.span(0.7, "begin", "way/item0Step0/contact"),
        offers: checkVaried.span(0.6, "way/item0Step0/end", "way/item0Step1/offered"),
        dwell: checkVaried.span(0.2, "way/item0Step1/offered", "way/item0Step1/leaves"),
        stacks: checkVaried.span(0.7, "way/item0Step1/leaves", "placed0"),
        releases: checkVaried.span(0.2, "placed0", "end"),
      },
      holds: (played, who) => {
        const joins = ["way/item0Step0/contact", "way/item0Step0/end", "way/item0Step1/offered", "way/item0Step1/leaves", "placed0", "end"].map((beat) => checkVaried.actOf(who) + "/" + beat);
        assertActJoins(played, who, ["tip"], joins);
        assertActJoins(played, `two-${who}`, ["tip"], joins);
        assertActJoins(played, `bucket-${who}`, ["top", "middle", "bottom"], joins);
        const contact: number = checkVaried.secondOf(played, who, "way/item0Step0/contact");
        const offered: number = checkVaried.secondOf(played, who, "way/item0Step1/offered");
        const leaves: number = checkVaried.secondOf(played, who, "way/item0Step1/leaves");
        const placed: number = checkVaried.secondOf(played, who, "placed0");
        for (const second of [contact, offered, leaves]) {
          assertNear(distanceOf(played.frame(who, "tip", second, "left").position, played.frame(`bucket-${who}`, "top", second, "left").position), 0, `${who} first holds at ${second}`);
        }
        for (const second of [offered, leaves, placed]) {
          assertNear(distanceOf(played.frame(`two-${who}`, "tip", second, "left").position, played.frame(`bucket-${who}`, "middle", second, "left").position), 0.04, `${who} second holds at ${second}`);
        }
        for (const second of [placed, 3.2]) {
          assertNear(distanceOf(played.frame(`bucket-${who}`, "middle", second).position, checkVaried.placed(who, { x: 0, y: 0.64, z: 0.78 })), 0, `${who} bucket lies at ${second}`);
        }
      },
    });
  });
});
