import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieStagingBody, IAutoMovieStagingNumber, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { LEVEL } from "../../internal/statement/LEVEL";
import { UNSTATED } from "../../internal/statement/UNSTATED";
import { at } from "../../internal/statement/at";
import { onPart } from "../../internal/statement/onPart";
import type { IPlayedActs } from "../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { checkManner } from "../../internal/test/staging/checkManner";
import { checkVaried } from "../../internal/test/staging/checkVaried";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { placeBox } from "../../internal/test/staging/placeBox";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { placeWalker } from "../../internal/test/staging/placeWalker";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { walkerHips } from "../../internal/test/staging/walkerHips";
import { worldAt } from "../../internal/test/staging/worldAt";
import { AutoMovieMotionContact } from "../contact/AutoMovieMotionContact";
import { AutoMovieMotionPassage } from "./AutoMovieMotionPassage";

useStageCompiler();

const PAIR = ["named", "beside"] as const;
const SECOND = 0.001001;
const HEIGHT = 0.52;
const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };

/** Metres along +X between the one that the manner names and the one beside it. */
const xOf = (who: string): number => (who === "beside" ? 3 : 0);
const arm = (id: checkManner.Who): IAutoMovieStagingBody => placeReacher({ id, length: 0.5, at: { x: xOf(id), y: 0, z: 0 } });
const walker = (id: checkManner.Who): IAutoMovieStagingBody => placeWalker({ id, legs: 4, height: HEIGHT, speed: 0, x: xOf(id) });
const GROUND: IAutoMovieStagingBody = placeBox({ id: "ground", half: { x: 8, y: 0.5, z: 5 }, mass: null, at: { x: 0, y: -0.5, z: 0 } });
const TABLES: readonly IAutoMovieStagingBody[] = PAIR.map((who) =>
  placeBox({ id: `table of ${who}`, half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: { x: xOf(who), y: 0.3, z: 0.65 } }));

/** The feet of a walker, each with the place on the ground under its hip and so far ahead of it. */
function feetOf(who: string, legs: number = 4, ahead: number = 0): readonly { readonly a: IAutoMovieFrameReference; readonly b: IAutoMovieFrameReference; readonly place: IAutoMovieVector3 }[] {
  return walkerHips(legs).map((hip, leg) => {
    const place: IAutoMovieVector3 = { x: xOf(who) + hip.x, y: 0, z: hip.z + ahead };
    return { a: { type: "offset", from: onPart("ground", "top"), by: { position: place, rotation: LEVEL } }, b: onPart(who, `foot${leg}`), place };
  });
}

const joinsOf = (who: string, ahead: number = 0) => feetOf(who, 4, ahead).map(({ a, b }) => ({ a, b }));

function standsAt(played: Required<IPlayedActs>, who: checkManner.Who, second: number, ahead: number, what: string): void {
  feetOf(who, 4, ahead).forEach(({ place }, leg): void =>
    assertNear(distanceOf(played.frame(who, `foot${leg}`, second).position, place), 0, `foot ${leg} of ${who} ${what}`));
}

const crouched = (who: string, z: number) => ({ frame: onPart(who), in: { type: "world" as const }, place: { x: xOf(who), y: 0.42, z }, facing: 0, spread: { distance: 0.01, angle: 1 } });

describe("AutoMovieMotionPassage under a manner", (): void => {
  test("a manner sets both the length and the lift of one course and leaves its neighbour alone", () => {
    checkVaried({
      seconds: 2, gravity: 0, body: arm,
      numbers: {
        arrives: checkVaried.span(0.8, "begin", "high"),
        lift: {
          mean: 65, spread: 10, error: 0.5,
          read: (played, who) => played.value(who, "lift", checkVaried.secondOf(played, who, "high")),
        },
      },
      act: (who, { arrives, lift }) => [AutoMovieMotionPassage.course({
        id: checkVaried.actOf(who), from: STAGE_START, balanced: [], contacts: [],
        beats: [
          { ...UNSTATED, name: "high", arrives, sets: "begin", turns: null, bends: [{ coordinate: { body: who, of: "lift" }, value: lift }] },
          { ...UNSTATED, name: "home", arrives: 0.6, sets: "high", turns: null, bends: [{ coordinate: { body: who, of: "lift" }, value: 40 }] },
        ],
      })],
      holds: (played, who) => {
        const home = checkVaried.secondOf(played, who, "home");
        assertNear(home - checkVaried.secondOf(played, who, "high"), 0.6, "return duration");
        assertNear(played.value(who, "lift", home), 40, "lift returns home", 0.5);
      },
    });
  });

  test("a manner draws how fast an end steps, and its places move on as stated", (): void => {
    checkManner({
      seconds: 2.6, props: TABLES, body: arm, drawn: { period: { mean: 1.1, spread: 0.15, error: SECOND } },
      act: (who, { period }) => [AutoMovieMotionPassage.steps({
        id: `${who} taps`, from: STAGE_START, period: { least: period, most: period }, count: 2, balanced: [], beside: [], carrier: null,
        shift: { in: onPart(`table of ${who}`, "top"), by: { position: { x: 0.15, y: 0, z: 0 }, rotation: LEVEL } },
        ends: [{
          id: "tip", phase: 0, limb: null, hangs: true,
          contacts: [{ a: onPart(`table of ${who}`, "top"), b: onPart(who, "tip"), from: 0.6, to: 0.8, hold: OPEN, begin: { over: 0, clear: 0.03 }, end: { over: 0, clear: 0.03 } }],
        }],
      })],
      read: (played, who) => ({ period: played.second(`${who} taps/end`) / 2 }),
      holds: (played, who) => {
        const period = played.second(`${who} taps/end`) / 2;
        for (const pass of [0, 1])
          assertNear(distanceOf(played.frame(who, "tip", (pass + 0.7) * period).position, { x: xOf(who) + 0.15 * pass, y: 0.6, z: 0.65 }), 0, `tip of ${who} in pass ${pass}`);
      },
    });
  });

  test("each repeated balance follows the middle half of its own varied period", () => {
    const { actOf, secondOf, span } = checkVaried;
    checkVaried({
      seconds: 2.5,
      body: (id) => placeBox({ id, mass: 1, half: { x: 0.05, y: 0.05, z: 0.05 }, at: { x: xOf(id), y: 0.05, z: 0 } }),
      numbers: { period: { ...span(1, "begin", "end", 2), per: "body" } },
      act: (who, { period }) => {
        const sole = { a: worldAt({ x: xOf(who), y: 0, z: 0 }), b: onPart(who, "bottom") };
        return [
          AutoMovieMotionPassage.repeat({
            id: actOf(who), from: STAGE_START, period: { least: period, most: period }, count: 2,
            parts: [{
              id: "sole", phase: 0, joints: [], positions: [],
              contacts: [{ ...sole, from: 0, to: 1, sets: null }],
              balanced: [{ bodies: [who], from: 1, to: 3, of: 4 }],
            }],
          }),
          AutoMovieMotionContact.bear({
            id: who + " rests", from: at(actOf(who) + "/end"), ends: [sole], lasts: null, balanced: [who], pose: UNSTATED,
          }),
        ];
      },
      holds: (played, who) => {
        const period = secondOf(played, who, "end") / 2;
        const answers = played.report.statements.filter(({ statement: { path } }) =>
          path[0] === actOf(who) && path.at(-1) === "soleBalance0").flatMap(({ answers }) => answers);
        for (const pass of [0, 1]) {
          let through = (pass + 0.25) * period;
          for (const { interval, outcome } of answers) {
            if (interval.start < pass * period || interval.start >= (pass + 1) * period) continue;
            assert.equal(outcome.type, "met");
            assertNear(interval.start, through, who + " contiguous balance");
            through = interval.end;
          }
          assertNear(through, (pass + 0.75) * period, who + " balance ends");
          assertNear(played.frame(who, "bottom", (pass + 0.5) * period).position.y, 0, who + " planted");
        }
      },
    });
  });

  test("a manner draws how far and how fast a body goes through its positions", (): void => {
    const bend = (who: string, name: string, share: number, value: IAutoMovieStagingNumber) =>
      ({ name, share, root: null, named: [], bends: [{ coordinate: { body: who, of: "lift" }, value }] });
    checkManner({
      seconds: 2.6, body: arm, drawn: { period: { mean: 1.1, spread: 0.15, error: SECOND }, high: { mean: 70, spread: 12, error: 0.501 } },
      act: (who, { period, high }) => [AutoMovieMotionPassage.repeat({
        id: `${who} nods`, from: STAGE_START, period: { least: period, most: period }, count: 2,
        parts: [{ id: "arm", phase: 0, contacts: [], joints: [], positions: [bend(who, "high", 0.5, high), bend(who, "back", 1, 40)] }],
      })],
      read: (played, who) => {
        const period = played.second(`${who} nods/end`) / 2;
        return { period, high: played.value(who, "lift", 0.5 * period) };
      },
      holds: (played, who) => {
        const period = played.second(`${who} nods/end`) / 2;
        for (const pass of [1, 2]) assertNear(played.value(who, "lift", pass * period), 40, `${who} is back after pass ${pass}`, 0.501);
      },
    });
  });

  test("a manner draws the crouch and the flight of the jump that it names, and it lands at its places", (): void => {
    checkManner({
      seconds: 2, props: [GROUND], body: walker,
      drawn: { crouches: { mean: 0.45, spread: 0.08, error: SECOND }, flies: { mean: 0.32, spread: 0.05, error: SECOND } },
      act: (who, { crouches, flies }) => [AutoMovieMotionPassage.jump({
        id: `${who} jumps`, from: STAGE_START, leaves: joinsOf(who), lands: joinsOf(who, 0.15), crouches, pushes: 0.25, flies, lasts: null, turns: null,
        low: { ...UNSTATED, root: crouched(who, 0) }, air: { ...UNSTATED, share: 0.5 },
      })],
      read: (played, who) => ({ crouches: played.second(`${who} jumps/low`), flies: played.second(`${who} jumps/land`) - played.second(`${who} jumps/leave`) }),
      holds: (played, who) => {
        const [low, leave, land] = ["low", "leave", "land"].map((name) => played.second(`${who} jumps/${name}`)) as [number, number, number];
        standsAt(played, who, low, 0, "stands in the crouch");
        standsAt(played, who, land, 0.15, "lands");
        const [first, middle, last] = [leave, (leave + land) / 2, land].map((second) => played.frame(who, null, second, "left").position.y) as [number, number, number];
        assertNear(middle, (first + last) / 2 + (9.81 * ((land - leave) * (land - leave))) / 8, `height of the flight of ${who}`);
      },
    });
  });

  test("a manner draws how far and how fast a body turns on its feet", (): void => {
    const yawOf = (played: Required<IPlayedActs>, who: string, second: number): number => {
      const { y, w } = played.frame(who, null, second, "left").rotation;
      return (2 * AutoMovieGeometryMath.atan2(y, w) * 180) / Math.PI;
    };
    checkManner({
      seconds: 1.4, props: [GROUND], body: walker,
      drawn: { facing: { mean: 9, spread: 4, error: 0.501 }, arrives: { mean: 1, spread: 0.2, error: SECOND } },
      act: (who, { facing, arrives }) => {
        const [first, ...others] = joinsOf(who);
        return [
          AutoMovieMotionPassage.turn({
            id: `${who} turns`, from: STAGE_START, arrives, balanced: [who], pivots: joinsOf(who),
            faces: { frame: onPart(who), in: { type: "world" }, facing, spread: { distance: 0.01, angle: 0.5 } },
          }),
          AutoMovieMotionContact.bear({
            id: `${who} stands`, from: { type: "instant", id: `${who} turns/end` }, ends: [first!, ...others], lasts: null, balanced: [who], pose: UNSTATED,
          }),
        ];
      },
      read: (played, who) => {
        const arrives = played.second(`${who} turns/arrival`);
        return { facing: yawOf(played, who, arrives), arrives };
      },
      holds: (played, who) => {
        assertNear(yawOf(played, who, 0), 0, `${who} begins ahead`, 0.501);
        standsAt(played, who, played.second(`${who} turns/arrival`), 0, "turns where it stands");
      },
    });
  });

  test("a manner draws how long a ride lasts, and the rider stays on its seat", (): void => {
    checkManner({
      seconds: 2, drawn: { lasts: { mean: 1.5, spread: 0.3, error: SECOND } },
      props: PAIR.map((who) => placeBox({ id: `cart of ${who}`, half: { x: 0.3, y: 0.1, z: 0.4 }, mass: null, at: { x: xOf(who), y: 0.1, z: 0 } })),
      body: (id) => placeBox({ id, half: { x: 0.1, y: 0.2, z: 0.1 }, mass: 5, at: { x: xOf(id), y: 0.4, z: 0 } }),
      act: (who, { lasts }) => [AutoMovieMotionPassage.ride({
        id: `${who} rides`, from: STAGE_START, seats: [{ a: onPart(`cart of ${who}`, "top"), b: onPart(who, "bottom") }], lasts, balanced: [], pose: UNSTATED,
        carrier: {
          pace: { type: "eased" },
          course: { type: "points", frame: onPart(`cart of ${who}`), in: { type: "world" }, points: [{ place: { x: xOf(who), y: 0.1, z: 0.8 } }], attitude: { type: "along", axis: { x: 0, y: 0, z: 1 }, upright: { x: 0, y: 1, z: 0 } } },
        },
      })],
      read: (played, who) => ({ lasts: played.second(`${who} rides/end`) }),
      holds: (played, who) => {
        const end = played.second(`${who} rides/end`);
        assertNear(played.frame(`cart of ${who}`, null, end, "left").position.z, 0.8, `the cart of ${who} arrives`);
        for (const second of [0, end / 2, end]) {
          const { x, y, z } = played.frame(`cart of ${who}`, null, second, "left").position;
          assertNear(distanceOf(played.frame(who, null, second, "left").position, { x, y: y + 0.3, z }), 0, `${who} on its cart at ${second}`);
        }
      },
    });
  });
});
