import type { IAutoMovieDirections, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionFace } from "./AutoMovieMotionFace";

useStageCompiler();

const { actOf, placed, secondOf, span } = checkVaried;
type Who = checkVaried.Who;
const PAIR = ["named", "beside"] as const;
const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const SLIDES: IAutoMovieDirections = { ...OPEN, x: { type: "open" }, z: { type: "open" } };
const arm = (id: Who) => placeReacher({ id, length: 0.5, at: placed(id, ORIGIN) });
const tables = () => PAIR.map((who) => placeBox({ id: `table of ${who}`, half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: placed(who, { x: 0, y: 0.3, z: 0.65 }) }));

describe("Face tasks under a manner", (): void => {
  test("a manner draws when a thing is shown, how long it stays and when it goes back", (): void => {
    const [place, back]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [{ x: 0, y: 0.95, z: 0.5 }, { x: 0.1, y: 0.8, z: 0.4 }];
    checkVaried({
      seconds: 3, gravity: 0, body: arm,
      numbers: { arrives: span(0.8, "begin", "shown"), lasts: span(0.6, "shown", "leaves"), returns: span(0.6, "leaves", "end") },
      act: (who, { arrives, lasts, returns }) => [AutoMovieMotionFace.present({
        id: actOf(who), from: STAGE_START, arrives, lasts, stance: UNSTATED, helps: [], aims: [], works: [],
        shows: { type: "placed", end: onPart(who, "tip"), target: worldAt(placed(who, place)) },
        returns: [{ end: onPart(who, "tip"), target: worldAt(placed(who, back)), arrives: returns, stance: UNSTATED }],
      })],
      holds: (played, who) => {
        for (const moment of ["shown", "leaves"])
          assertNear(distanceOf(played.frame(who, "tip", secondOf(played, who, moment), "left").position, placed(who, place)), 0, `${who} holds at ${moment}`);
        assertNear(distanceOf(played.frame(who, "tip", secondOf(played, who, "end"), "left").position, placed(who, back)), 0, `${who} returns`);
      },
    });
  });

  test("a manner draws the beats of striking a match, and it slides, lights and goes back all the same", (): void => {
    const [lit, back]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [{ x: 0, y: 0.95, z: 0.5 }, { x: 0.1, y: 0.8, z: 0.4 }];
    checkVaried({
      seconds: 4, props: tables(), body: arm,
      numbers: { arrives: span(0.8, "begin", "contact"), takes: span(0.3, "contact", "struck"), carries: span(0.6, "struck", "lit"), burns: span(0.5, "lit", "leaves"), returns: span(0.6, "out", "end") },
      act: (who, { arrives, takes, carries, burns, returns }) => [AutoMovieMotionFace.strikeMatch({
        id: actOf(who), from: STAGE_START, arrives, takes, burns, holds: [], shakes: null, stance: UNSTATED,
        strikes: {
          a: onPart(`table of ${who}`, "top"), b: onPart(who, "tip"), hold: SLIDES,
          way: { points: [{ place: { x: -0.1, y: 0, z: 0 } }, { place: { x: 0, y: 0, z: 0 } }], attitude: { type: "free" }, pace: { type: "eased" } },
        },
        carries: { end: onPart(who, "tip"), target: worldAt(placed(who, lit)), arrives: carries, stance: UNSTATED },
        returns: [{ end: onPart(who, "tip"), target: worldAt(placed(who, back)), arrives: returns, stance: UNSTATED }],
      })],
      holds: (played, who) => {
        assertNear(distanceOf(played.frame(who, "tip", secondOf(played, who, "contact"), "left").position, placed(who, { x: -0.1, y: 0.6, z: 0.65 })), 0, `${who} contacts strip`);
        assertNear(distanceOf(played.frame(who, "tip", secondOf(played, who, "struck"), "left").position, placed(who, { x: 0, y: 0.6, z: 0.65 })), 0, `${who} finishes strike`);
        for (const moment of ["lit", "leaves"])
          assertNear(distanceOf(played.frame(who, "tip", secondOf(played, who, moment), "left").position, placed(who, lit)), 0, `${who} holds lit at ${moment}`);
        assertNear(distanceOf(played.frame(who, "tip", secondOf(played, who, "end"), "left").position, placed(who, back)), 0, `${who} returns`);
      },
    });
  });
});
