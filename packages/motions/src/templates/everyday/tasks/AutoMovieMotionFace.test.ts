import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieRig, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { assertRootBearing } from "../../../internal/test/staging/assertRootBearing";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { playActs } from "../../../internal/test/staging/playActs";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionFace } from "./AutoMovieMotionFace";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const SLIDES: IAutoMovieDirections = { ...OPEN, x: { type: "open" }, z: { type: "open" } };
const table = placeBox({ id: "table", half: { x: 0.5, y: 0.3, z: 0.2 }, mass: null, at: { x: 0, y: 0.3, z: 0.65 } });
/** A place on the table, metres beside its middle. */
const onTable = (x: number) => ({ type: "offset" as const, from: onPart("table", "top"), by: { position: { x, y: 0, z: 0 }, rotation: LEVEL } });
const arm = (id: string, x: number) => placeReacher({ id, length: 0.5, at: { x, y: 0, z: 0 } });
/** A way of 0.1 m along the table. */
const along = (from: number) => ({
  points: [{ place: { x: from, y: 0, z: 0 } }, { place: { x: from + 0.1, y: 0, z: 0 } }], attitude: { type: "free" as const }, pace: { type: "eased" as const },
});

describe("Things that are brought before a face and worked there", (): void => {
  test("a thing is brought, looked at, held by a second end, worked in turn and taken back", (): void => {
    const [place, back]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [{ x: -0.3, y: 0.95, z: 0.5 }, { x: -0.4, y: 0.8, z: 0.4 }];
    const played = playActs({
      seconds: 4.5, gravity: 0,
      bodies: [arm("shows", -0.3), placeReacher({ id: "helps", length: 0.5, at: { x: -0.3, y: 0, z: 1.1 }, facing: 180 }), placeReacher({ id: "eye", length: 0.2, at: { x: -1.2, y: 0, z: 0.2 } }), arm("works", 0.3), table],
      statements: [AutoMovieMotionFace.present({
        id: "reads", from: STAGE_START, arrives: 1, lasts: 0.4, stance: UNSTATED,
        shows: { type: "placed", end: onPart("shows", "tip"), target: worldAt(place) },
        helps: [{ a: onPart("shows", "tip"), b: onPart("helps", "tip"), hold: OPEN }],
        aims: [{ frame: onPart("eye", "tip"), axis: { x: 0, y: 1, z: 0 }, toward: onPart("shows", "tip"), within: 2, arrives: 0.8 }],
        works: [
          { type: "presses", waits: 0.2, presses: { end: onPart("works", "tip"), sites: [{ on: onTable(0.1), when: 0.5, lasts: 0.1 }], hold: OPEN, force: null, clear: 0.02 } },
          { type: "slides", waits: 0.1, slides: { a: onPart("table", "top"), b: onPart("works", "tip"), hold: SLIDES, way: along(0.2), arrives: 0.4, lasts: 0.4 } },
        ],
        returns: [{ end: onPart("shows", "tip"), target: worldAt(back), arrives: 0.5, stance: UNSTATED }],
      })],
    });
    // Shown at 1, the press from 1.7 to 1.8, the slide from 2.3 to 2.7, and 0.4 s of a last look.
    for (const [name, second] of [["shown", 1], ["leaves", 3.1], ["end", 3.6]] as const) assertNear(played.second(`reads/${name}`), second, name);
    for (const id of ["shows", "helps", "eye", "works"])
      assertActJoins(played, id, ["tip"], ["reads/shown", "reads/way/works0/end", "reads/way/starts1", "reads/way/works1/end", "reads/leaves", "reads/end"]);
    for (const second of [1, 1.8, 2.5, 3.1]) {
      assertNear(distanceOf(played.frame("shows", "tip", second, "left").position, place), 0, `place at ${second}`);
      assertNear(distanceOf(played.frame("helps", "tip", second, "left").position, place), 0, `second end at ${second}`);
    }
    for (const second of [0.8, 1.5, 3.1]) {
      const { position, rotation: { x, y, z, w } } = played.frame("eye", "tip", second, "left");
      const { position: target } = played.frame("shows", "tip", second, "left");
      const axis = [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)] as const;
      const way = [target.x - position.x, target.y - position.y, target.z - position.z] as const;
      const angle: number = (AutoMovieGeometryMath.acos((axis[0] * way[0] + axis[1] * way[1] + axis[2] * way[2]) / AutoMovieGeometryMath.hypot(...way)) * 180) / Math.PI;
      assert.ok(angle <= 2.5, `${angle} degrees at ${second}`);
    }
    for (const [second, x] of [[1.7, 0.1], [2.3, 0.2], [2.7, 0.3]] as const) {
      assertNear(distanceOf(played.frame("works", "tip", second).position, { x, y: 0.6, z: 0.65 }), 0, `work at ${second}`);
    }
    assertNear(distanceOf(played.frame("shows", "tip", 3.6).position, back), 0, "back");
  });

  test("a thing is laid on a site and stays there until it leaves", (): void => {
    const played = playActs({
      seconds: 2, bodies: [arm("arm", 0), table],
      statements: [AutoMovieMotionFace.present({
        id: "views", from: STAGE_START, arrives: 1, lasts: 0.6, stance: UNSTATED, helps: [], aims: [], works: [], returns: [],
        shows: { type: "laid", touch: { a: onTable(0.1), b: onPart("arm", "tip"), hold: OPEN } },
      })],
    });
    for (const [name, second] of [["shown", 1], ["leaves", 1.6], ["end", 1.6]] as const) assertNear(played.second(`views/${name}`), second, name);
    for (const second of [1, 1.3, 1.6]) assertNear(distanceOf(played.frame("arm", "tip", second, "left").position, { x: 0.1, y: 0.6, z: 0.65 }), 0, `touch at ${second}`);
  });

  test("a head is drawn along its strip, carried to its place, shaken there and taken back", (): void => {
    const [lit, back, holds]: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] = [{ x: 0, y: 0.95, z: 0.5 }, { x: 0.1, y: 0.8, z: 0.4 }, { x: 0.5, y: 0.8, z: 0.5 }];
    const played = playActs({
      seconds: 4, bodies: [arm("arm", 0), arm("other", 0.6), table],
      statements: [AutoMovieMotionFace.strikeMatch({
        id: "strikes", from: STAGE_START, arrives: 1, takes: 0.3, burns: 0.5, stance: UNSTATED,
        strikes: { a: onPart("table", "top"), b: onPart("arm", "tip"), hold: SLIDES, way: along(-0.1) },
        holds: [{ end: onPart("other", "tip"), target: worldAt(holds), stance: UNSTATED }],
        carries: { end: onPart("arm", "tip"), target: worldAt(lit), arrives: 0.7, stance: UNSTATED },
        shakes: {
          on: [{ type: "frame", frame: onPart("arm", "tip"), in: { type: "world" }, move: { x: 1, y: 0, z: 0 } }], ramp: 0.1, lasts: 0.4,
          law: { type: "wave", period: 0.2, sines: [{ amplitude: 0.02, phase: 0 }] },
        },
        returns: [{ end: onPart("arm", "tip"), target: worldAt(back), arrives: 0.6, stance: UNSTATED }],
      })],
    });
    for (const [name, second] of [["contact", 1], ["struck", 1.3], ["lit", 2], ["leaves", 2.5], ["out", 2.9], ["end", 3.5]] as const) {
      assertNear(played.second(`strikes/${name}`), second, name);
    }
    for (const [second, x] of [[1, -0.1], [1.3, 0]] as const) assertNear(distanceOf(played.frame("arm", "tip", second, "left").position, { x, y: 0.6, z: 0.65 }), 0, `strip at ${second}`);
    assertActJoins(played, "arm", ["tip"], ["strikes/contact", "strikes/struck", "strikes/lit", "strikes/leaves", "strikes/out", "strikes/end"]);
    for (const second of [1.05, 1.15, 1.25]) assertNear(played.frame("arm", "tip", second).position.y, 0.6, `it touches at ${second}`);
    for (const second of [1, 1.3]) assertNear(distanceOf(played.frame("other", "tip", second, "left").position, holds), 0, `the other end at ${second}`);
    for (const second of [2, 2.5]) assertNear(distanceOf(played.frame("arm", "tip", second, "left").position, lit), 0, `flame at ${second}`);
    // Two quarters of a wave apart the shake turns.
    assertNear(played.frame("arm", "tip", 2.65).position.x - played.frame("arm", "tip", 2.75).position.x, -0.04, "shake", 0.01);
    assertNear(distanceOf(played.frame("arm", "tip", 3.5).position, back), 0, "back");
  });

  test("present covers drives, repeats works, and stated stance", (): void => {
    const dialRig: IAutoMovieRig = {
      type: "rig", id: "dial",
      links: [{ id: "case", mass: null, solids: [] }, { id: "wheel", mass: { mass: 0.1, centre: ORIGIN, moments: { x: 1e-4, y: 1e-4, z: 1e-4 }, products: ORIGIN }, solids: [] }],
      joints: [{
        id: "knob", parent: "case", child: "wheel", frame: { position: ORIGIN, rotation: LEVEL },
        motion: { type: "axes", axes: [{ id: "slide", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: 0, most: 0.2 }, rest: 0 }] },
      }],
      sites: [{ id: "pin", surface: { type: "point" }, on: { type: "link", id: "wheel", frame: { position: ORIGIN, rotation: LEVEL } } }],
    };
    const place: IAutoMovieVector3 = { x: -0.3, y: 0.9, z: 0.5 };
    const played = playActs({
      seconds: 4, gravity: 0,
      bodies: [
        arm("shows", -0.3),
        arm("works", 0.3),
        table,
        { id: "dial", rig: dialRig, fixed: true, start: { in: { type: "world" }, place: { position: { x: 0.2, y: 0.7, z: 0.6 }, rotation: LEVEL } } },
      ],
      statements: [AutoMovieMotionFace.present({
        id: "operates", from: STAGE_START, arrives: 0.5, lasts: 0.3,
        stance: { ...UNSTATED, bearings: [{ type: "stays", end: onPart("shows"), on: worldAt({ x: -0.3, y: 0, z: 0 }) }] },
        shows: { type: "placed", end: onPart("shows", "tip"), target: worldAt(place) },
        helps: [], aims: [], returns: [],
        works: [
          {
            type: "drives", waits: 0.1,
            drives: {
              a: onPart("works", "tip"), b: onPart("dial", "pin"), hold: OPEN, arrives: 0.4, lasts: 0.1,
              coordinate: { body: "dial", of: "knob" }, values: [{ value: 0.12, when: 0.4 }], pace: { type: "eased" },
            },
          },
          {
            type: "repeats", waits: 0.1,
            repeats: {
              period: { least: 0.6, most: 0.6 }, count: 2,
              places: [{ end: onPart("works", "tip"), target: worldAt({ x: 0.3, y: 0.85, z: 0.55 }), share: 0.5, sets: null }],
              touches: [],
            },
          },
        ],
      })],
    });
    assertRootBearing(played, "operates", "shows", -0.3);
    assertNear(played.second("operates/shown"), 0.5, "shown");
    assertNear(played.value("dial", "knob", 1.4), 0.12, "drives work moved slider", 0.005);
    assertNear(distanceOf(played.frame("works", "tip", 1.9).position, { x: 0.3, y: 0.85, z: 0.55 }), 0, "repeats work pass 0");
    assertNear(distanceOf(played.frame("works", "tip", 2.5).position, { x: 0.3, y: 0.85, z: 0.55 }), 0, "repeats work pass 1");
  });

  test("strikeMatch covers shakes: null and stated stance", (): void => {
    const lit: IAutoMovieVector3 = { x: 0, y: 0.9, z: 0.5 };
    const played = playActs({
      seconds: 3, bodies: [arm("arm", 0), table],
      statements: [AutoMovieMotionFace.strikeMatch({
        id: "strikes", from: STAGE_START, arrives: 0.6, takes: 0.3, burns: 0.5,
        stance: { ...UNSTATED, bearings: [{ type: "stays", end: onPart("arm"), on: worldAt(ORIGIN) }] },
        strikes: { a: onPart("table", "top"), b: onPart("arm", "tip"), hold: SLIDES, way: along(-0.1) },
        holds: [],
        carries: { end: onPart("arm", "tip"), target: worldAt(lit), arrives: 0.5, stance: UNSTATED },
        shakes: null, returns: [],
      })],
    });
    assertRootBearing(played, "strikes", "arm", 0);
    assertNear(played.second("strikes/leaves"), 1.9, "leaves");
    assertNear(played.second("strikes/out"), 1.9, "shakes: null adds zero shake duration");
    assertNear(played.second("strikes/end"), 1.9, "end equals out without returns");
  });
});
