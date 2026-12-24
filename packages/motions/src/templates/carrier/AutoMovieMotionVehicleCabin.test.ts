import type { IAutoMovieRig, IAutoMovieStagingBody, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { UNSTATED } from "../../internal/statement/UNSTATED";
import { STAGE_LOCATION as location } from "../../internal/test/staging/STAGE_LOCATION";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { distanceOf } from "../../internal/test/staging/distanceOf";
import { onPart } from "../../internal/test/staging/onPart";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { playActs } from "../../internal/test/staging/playActs";
import { turnedBy } from "../../internal/test/staging/turnedBy";
import { worldAt } from "../../internal/test/staging/worldAt";
import { AutoMovieMotionVehicleCabin } from "./AutoMovieMotionVehicleCabin";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const STILL = turnedBy("y", 0);
const OPEN = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } as const;

/** A desk that never moves, with a bar that slides along Z and has a grip on each side, and a lever that slides beside it. */
const DESK: IAutoMovieRig = {
  type: "rig", id: "desk", location,
  links: [{ id: "frame", mass: null, solids: [] }, ...["bar", "lever"].map((id) => ({ id, solids: [], mass: { mass: 0.5, centre: ORIGIN, moments: { x: 0.001, y: 0.001, z: 0.001 }, products: ORIGIN } }))],
  joints: [["bar", 0], ["lever", 0.8]].map(([id, x]) => ({
    id: `${id}Slide`, parent: "frame", child: String(id), frame: { position: { x: Number(x), y: 0, z: 0 }, rotation: STILL },
    motion: { type: "axes" as const, axes: [{ id: "along", motion: "slide" as const, direction: { x: 0, y: 0, z: 1 }, range: { least: 0, most: 0.4 }, rest: 0 }] },
  })),
  sites: [["leftGrip", "bar", 0], ["rightGrip", "bar", 0.4], ["knob", "lever", 0]].map(([id, link, x]) => ({
    id: String(id), surface: { type: "point" as const }, on: { type: "link" as const, id: String(link), frame: { position: { x: Number(x), y: 0, z: 0 }, rotation: STILL } },
  })),
};
const desk: IAutoMovieStagingBody = {
  id: "desk", location, rig: DESK, fixed: true,
  start: { in: { type: "world" }, place: { position: { x: 0, y: 0.9, z: 0.45 }, rotation: STILL }, values: [{ of: "barSlide", value: 0 }, { of: "leverSlide", value: 0 }] },
};
const beat = (name: string, arrives: number) => ({ name, arrives, sets: null, turns: null, root: null, named: [], joints: [], free: [] });
const eased = { type: "eased" } as const;

describe("Work at controls", (): void => {
  test("a control moves on while one end hands it to the next, and a second one waits for its turn", (): void => {
    const home: IAutoMovieVector3 = { x: 0, y: 0.8, z: 0.5 };
    const grip = (body: string, site: string, from: string, to: string, sets: string) => ({ a: onPart("desk", site), b: onPart(body, "tip"), hold: OPEN, lead: 1, from, to, sets });
    const played = playActs({
      seconds: 3,
      bodies: [desk, placeReacher({ id: "left", length: 0.5, at: ORIGIN }), placeReacher({ id: "right", length: 0.5, at: { x: 0.4, y: 0, z: 0 } })],
      statements: [AutoMovieMotionVehicleCabin.operate({
        id: "works", location, from: STAGE_START, bearings: [], aims: [],
        goes: {
          balanced: [], beats: [beat("held", 0.6), beat("changed", 0.6), beat("turned", 0.6), beat("reached", 0.6), beat("shifted", 0.4)],
          contacts: [
            grip("left", "leftGrip", "held", "changed", "begin"), grip("right", "rightGrip", "changed", "turned", "begin"),
            grip("right", "knob", "reached", "shifted", "turned"),
          ],
        },
        drives: [
          { coordinate: { body: "desk", of: "barSlide" }, pace: eased, values: [{ beat: "held", value: 0 }, { beat: "changed", value: 0.1 }, { beat: "turned", value: 0.25 }, { beat: "shifted", value: 0.25 }] },
          { coordinate: { body: "desk", of: "leverSlide" }, pace: eased, values: [{ beat: "begin", value: 0 }, { beat: "reached", value: 0 }, { beat: "shifted", value: 0.15 }] },
        ],
        returns: [{ end: onPart("left", "tip"), target: worldAt(home), arrives: 0.2, stance: UNSTATED }],
      })],
    });
    const seconds = { "way/goes/held": 0.6, "way/goes/changed": 1.2, "way/goes/turned": 1.8, "way/goes/reached": 2.4, "way/goes/shifted": 2.8, worked: 2.8, end: 3 };
    for (const [name, second] of Object.entries(seconds)) assertNear(played.second(`works/${name}`), second, name);
    for (const [second, value] of [[0.6, 0], [1.2, 0.1], [1.8, 0.25], [2.4, 0.25], [2.8, 0.25]] as const) assertNear(played.value("desk", "barSlide", second), value, `bar at ${second}`);
    for (const [second, value] of [[0.3, 0], [1.5, 0], [2.4, 0], [2.8, 0.15]] as const) assertNear(played.value("desk", "leverSlide", second), value, `lever at ${second}`);
    const holds = (body: string, site: string, all: readonly number[]): void => {
      for (const second of all) assertNear(distanceOf(played.frame(body, "tip", second, "left").position, played.frame("desk", site, second, "left").position), 0, `${body} has ${site} at ${second}`);
    };
    holds("left", "leftGrip", [0.6, 0.8, 1, 1.2]);
    holds("right", "rightGrip", [1.2, 1.4, 1.6, 1.8]);
    holds("right", "knob", [2.4, 2.6, 2.8]);
    assertNear(distanceOf(played.frame("left", "tip", 3).position, home), 0, "the first end is back");
  });
});
