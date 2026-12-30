import type { IAutoMovieDirections, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionGrappling } from "./AutoMovieMotionGrappling";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const BACK: IAutoMovieVector3 = { x: 0.2, y: 0.8, z: 0.4 };
const PAIR = ["named", "beside"] as const;

describe("Grappling under a manner", (): void => {
  test("hold varies its arrival, closing, hold and return times under a manner", (): void => {
    checkVaried({
      seconds: 2.6,
      props: PAIR.map((who) => placeReacher({ id: `partner-${who}`, length: 0.45, at: checkVaried.placed(who, { x: 0, y: 0, z: 1.2 }), facing: 180, values: { turn: 20 } })),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.5, at: ORIGIN })),
      cut: ["begin", "contact", "tip"],
      act: (who, { arrives, loads, lasts, returns }, stop) => [AutoMovieMotionGrappling.hold({
        ...stop, id: checkVaried.actOf(who), from: STAGE_START, arrives, loads, lasts, stance: UNSTATED,
        holds: [{ grip: { a: onPart(who, "tip"), b: onPart(`partner-${who}`, "tip"), hold: OPEN, lead: 0 }, closes: null }],
        returns: [{ end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, BACK)), arrives: returns, stance: UNSTATED }],
      })],
      numbers: {
        arrives: checkVaried.span(0.8, "begin", "contact"),
        loads: checkVaried.span(0.2, "contact", "closed"),
        lasts: checkVaried.span(0.5, "closed", "leaves"),
        returns: checkVaried.span(0.4, "leaves", "end"),
      },
      holds: (played, who) => {
        const contact: number = checkVaried.secondOf(played, who, "contact");
        const closed: number = checkVaried.secondOf(played, who, "closed");
        const leaves: number = checkVaried.secondOf(played, who, "leaves");
        const end: number = checkVaried.secondOf(played, who, "end");
        const start: IAutoMovieVector3 = played.frame(`partner-${who}`, "tip", 0).position;
        const joins = ["contact", "closed", "leaves", "end"].map((name) => `${checkVaried.actOf(who)}/${name}`);
        for (const id of [who, `partner-${who}`]) assertActJoins(played, id, ["tip"], joins);
        for (const side of ["left", "right"] as const) for (const second of [contact, closed, (closed + leaves) / 2, leaves]) {
          assertNear(distanceOf(played.frame(who, "tip", second, side).position, played.frame(`partner-${who}`, "tip", second, side).position), 0, `${who} holds at ${second} from the ${side}`);
          assertNear(distanceOf(played.frame(`partner-${who}`, "tip", second, side).position, start), 0, `${who} partner stays at ${second} from the ${side}`);
        }
        assertNear(distanceOf(played.frame(who, "tip", end).position, checkVaried.placed(who, BACK)), 0, `${who} returns`);
      },
    });
  });
});
