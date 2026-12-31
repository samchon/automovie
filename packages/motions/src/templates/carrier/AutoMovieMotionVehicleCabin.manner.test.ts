import type { IAutoMovieRig, IAutoMovieStagingBody, IAutoMovieStagingNumber, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { LEVEL } from "../../internal/statement/LEVEL";
import { ORIGIN } from "../../internal/statement/ORIGIN";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { onPart } from "../../internal/statement/onPart";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { checkVaried } from "../../internal/test/staging/checkVaried";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../internal/test/staging/worldAt";
import { AutoMovieMotionVehicleCabin } from "./AutoMovieMotionVehicleCabin";

useStageCompiler();

const { actOf, placed, secondOf, span } = checkVaried;
type Who = checkVaried.Who;
const PAIR = ["named", "beside"] as const;
const OPEN = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } as const;

const DESK: IAutoMovieRig = {
  type: "rig", id: "desk",
  links: [
    { id: "frame", mass: null, solids: [] },
    { id: "bar", solids: [], mass: { mass: 0.5, centre: ORIGIN, moments: { x: 0.001, y: 0.001, z: 0.001 }, products: ORIGIN } },
  ],
  joints: [{
    id: "barSlide", parent: "frame", child: "bar", frame: { position: ORIGIN, rotation: LEVEL },
    motion: { type: "axes", axes: [{ id: "along", motion: "slide", direction: { x: 0, y: 0, z: 1 }, range: { least: 0, most: 0.4 }, rest: 0 }] },
  }],
  sites: [{ id: "grip", surface: { type: "point" }, on: { type: "link", id: "bar", frame: { position: ORIGIN, rotation: LEVEL } } }],
};

const deskOf = (who: Who): IAutoMovieStagingBody => ({
  id: `desk of ${who}`, rig: { ...DESK, id: `desk of ${who}` }, fixed: true,
  start: { in: { type: "world" }, place: { position: placed(who, { x: 0, y: 0.9, z: 0.45 }), rotation: LEVEL }, values: [{ of: "barSlide", value: 0 }] },
});
const beat = (name: string, arrives: IAutoMovieStagingNumber) => ({ name, arrives, sets: null, turns: null, root: null, named: [], joints: [], free: [] });

describe("Vehicle cabin controls under a manner", (): void => {
  test("a manner draws the beats and travel of operating a control, and the end stays on the grip", (): void => {
    const home: IAutoMovieVector3 = { x: 0, y: 0.8, z: 0.5 };
    checkVaried({
      seconds: 3, props: PAIR.map(deskOf),
      body: (who) => placeReacher({ id: who, length: 0.5, at: placed(who, ORIGIN) }),
      numbers: {
        holds: span(0.6, "begin", "way/goes/held"),
        shifts: span(0.8, "way/goes/held", "worked"),
        returns: span(0.4, "worked", "end"),
        travel: { mean: 0.2, spread: 0.04, error: 0.001001, read: (played, who) => played.value(`desk of ${who}`, "barSlide", secondOf(played, who, "worked")) },
      },
      act: (who, { holds, shifts, returns, travel }) => [AutoMovieMotionVehicleCabin.operate({
        id: actOf(who), from: STAGE_START, bearings: [], aims: [],
        goes: {
          balanced: [], beats: [beat("held", holds), beat("shifted", shifts)],
          contacts: [{ a: onPart(`desk of ${who}`, "grip"), b: onPart(who, "tip"), hold: OPEN, lead: 1, from: "held", to: "shifted", sets: "begin" }],
        },
        drives: [{ coordinate: { body: `desk of ${who}`, of: "barSlide" }, pace: { type: "eased" }, values: [{ beat: "held", value: 0 }, { beat: "shifted", value: travel }] }],
        returns: [{ end: onPart(who, "tip"), target: worldAt(placed(who, home)), arrives: returns, stance: UNSTATED }],
      })],
      holds: (played, who) => {
        for (const moment of ["way/goes/held", "worked"]) {
          const second = secondOf(played, who, moment);
          assertNear(distanceOf(played.frame(who, "tip", second, "left").position, played.frame(`desk of ${who}`, "grip", second, "left").position), 0, `${who} holds grip at ${moment}`);
        }
        assertNear(distanceOf(played.frame(who, "tip", secondOf(played, who, "end"), "left").position, placed(who, home)), 0, `${who} returns home`);
      },
    });
  });
});
