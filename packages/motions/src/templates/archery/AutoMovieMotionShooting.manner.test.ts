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
import { placeBox } from "../../internal/test/staging/placeBox";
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

  test("a manner draws when a shot breaks and launches, and the bolt leaves at its speed all the same", (): void => {
    const rest: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    checkVaried({
      seconds: 1.8, gravity: 0,
      props: PAIR.map((who) => placeBox({ id: `bolt of ${who}`, half: { x: 0.01, y: 0.01, z: 0.01 }, mass: 0.05, at: placed(who, { x: 0, y: 1, z: -0.4 }) })),
      body: (who) => ({
        id: who, rig: { ...WEAPON, id: who }, fixed: true,
        start: { in: { type: "world" }, place: { position: placed(who, rest), rotation: LEVEL }, values: [{ of: "drawn", value: -0.4 }] },
      }),
      numbers: { breaks: span(0.5, "begin", "break"), lock: span(0.08, "break", "launch") },
      act: (who, { breaks, lock }) => [AutoMovieMotionShooting.shoot({
        id: actOf(who), from: STAGE_START, breaks, lock, keeps: [], trigger: null, kicks: [], recovers: [], stance: UNSTATED,
        drives: [{ coordinate: { body: who, of: "drawn" }, value: 0 }],
        shots: [{
          grip: { a: onPart(who, "nock"), b: onPart(`bolt of ${who}`, "middle"), lead: 1 }, thing: onPart(`bolt of ${who}`, "middle"),
          leaves: { type: "speed", in: { type: "world" }, velocity: { linear: { x: 0, y: 0, z: 10 } }, speedTolerance: 0.1 },
        }],
        springs: [{ bends: [{ coordinate: { body: who, of: "drawn" }, value: 0 }], arrives: 0.1 }],
      })],
      holds: (played, who) => {
        const launch = secondOf(played, who, "launch");
        assertNear(distanceOf(played.frame(`bolt of ${who}`, "middle", launch).position, placed(who, rest)), 0, `${who} bolt leaves at rest`);
        assertNear(played.frame(`bolt of ${who}`, "middle", launch + 0.3).position.z, 10 * 0.3, `${who} bolt flies at 10 m/s`, 0.035);
      },
    });
  });
});
