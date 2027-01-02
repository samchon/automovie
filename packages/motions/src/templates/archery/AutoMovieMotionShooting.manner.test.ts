import type { IAutoMovieRig, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { LEVEL } from "../../internal/statement/LEVEL";
import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { at } from "../../internal/statement/at";
import { keptFrom } from "../../internal/statement/keptFrom";
import { onPart } from "../../internal/statement/onPart";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { checkVaried } from "../../internal/test/staging/checkVaried";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../internal/test/staging/worldAt";
import { AutoMovieMotionShooting } from "./AutoMovieMotionShooting";

useStageCompiler();

const { actOf, placed, secondOf, span } = checkVaried;
type Who = checkVaried.Who;
const PAIR = ["named", "beside"] as const;
const OPEN = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } as const;

const WEAPON: IAutoMovieRig = {
  type: "rig", id: "weapon",
  links: [
    { id: "rail", mass: null, solids: [] },
    { id: "string", solids: [], mass: { mass: 0.05, centre: ORIGIN, moments: { x: 0.0001, y: 0.0001, z: 0.0001 }, products: ORIGIN } },
  ],
  joints: [{
    id: "drawn", parent: "rail", child: "string", frame: { position: ORIGIN, rotation: LEVEL },
    motion: { type: "axes", axes: [{ id: "along", motion: "slide", direction: { x: 0, y: 0, z: 1 }, range: { least: -0.5, most: 0.4 }, rest: 0 }] },
  }],
  sites: [{ id: "nock", surface: { type: "point" }, on: { type: "link", id: "string", frame: { position: ORIGIN, rotation: LEVEL } } }],
};

const weaponOf = (who: Who, place: IAutoMovieVector3, drawn: number): IAutoMovieStagingBody => ({
  id: `weapon of ${who}`, rig: { ...WEAPON, id: `weapon of ${who}` }, fixed: true,
  start: { in: { type: "world" }, place: { position: placed(who, place), rotation: LEVEL }, values: [{ of: "drawn", value: drawn }] },
});

describe("Shooting templates under a manner", (): void => {
  test("a manner draws when a bow is met, pulled and held, and the string reaches its anchor all the same", (): void => {
    const anchor: IAutoMovieVector3 = { x: 0, y: 0.9, z: 0.45 };
    checkVaried({
      seconds: 3, props: PAIR.map((who) => weaponOf(who, { x: 0, y: 0.9, z: 0.7 }, 0)),
      body: (who) => placeReacher({ id: who, length: 0.5, at: placed(who, ORIGIN) }),
      numbers: { meets: span(0.6, "begin", "contact"), pulls: span(0.8, "contact", "drawn"), lasts: span(0.5, "drawn", "end") },
      act: (who, { meets, pulls, lasts }) => [AutoMovieMotionShooting.drawBow({
        id: actOf(who), from: STAGE_START, meets, pulls, lasts, raises: [], aims: [], holds: at(`${actOf(who)}/end`), stance: UNSTATED,
        draws: [{ a: onPart(who, "tip"), b: onPart(`weapon of ${who}`, "nock"), hold: OPEN, drawn: { ...keptFrom(at(`${actOf(who)}/contact`)), ...OPEN }, lead: 1 }],
        anchors: [{ type: "placed", end: onPart(who, "tip"), target: worldAt(placed(who, anchor)) }],
      })],
      holds: (played, who) => {
        for (const moment of ["contact", "drawn", "end"]) {
          const second = secondOf(played, who, moment);
          assertNear(distanceOf(played.frame(who, "tip", second, "left").position, played.frame(`weapon of ${who}`, "nock", second, "left").position), 0, `${who} holds nock at ${moment}`);
        }
        for (const moment of ["drawn", "end"])
          assertNear(played.value(`weapon of ${who}`, "drawn", secondOf(played, who, moment)), -0.25, `${who} string drawn at ${moment}`);
      },
    });
  });
});
