import type { IAutoMovieRig, IAutoMovieStagingBody } from "@automovie/interface";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { playActs } from "../../../internal/test/staging/playActs";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionHeldTool } from "./AutoMovieMotionHeldTool";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";

useStageCompiler();

const STILL = turnedBy("y", 0);
const OPEN = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } as const;
const tip = onPart("arm", "tip");
const arm: IAutoMovieStagingBody = placeReacher({ id: "arm", length: 0.5, at: ORIGIN });
const table: IAutoMovieStagingBody = placeBox({ id: "table", half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: { x: 0, y: 0.3, z: 0.65 } });

/** A handle that goes with a sledge along X and carries a lever of 0.1 m. */
const TOOL: IAutoMovieRig = {
  type: "rig", id: "tool",
  links: [{ id: "rail", mass: null, solids: [] }, ...["handle", "lever"].map((id) => ({ id, solids: [], mass: { mass: 0.3, centre: ORIGIN, moments: { x: 0.001, y: 0.001, z: 0.001 }, products: ORIGIN } }))],
  joints: [
    {
      id: "goes", parent: "rail", child: "handle", frame: { position: ORIGIN, rotation: STILL },
      motion: { type: "axes", axes: [{ id: "along", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: -0.5, most: 0.5 }, rest: 0 }] },
    },
    {
      id: "trigger", parent: "handle", child: "lever", frame: { position: ORIGIN, rotation: STILL },
      motion: { type: "axes", axes: [{ id: "about", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: 0, most: 40 }, rest: 0 }] },
    },
  ],
  sites: [
    { id: "body", surface: { type: "point" }, on: { type: "link", id: "handle", frame: { position: ORIGIN, rotation: STILL } } },
    { id: "pad", surface: { type: "point" }, on: { type: "link", id: "lever", frame: { position: { x: 0, y: 0, z: 0.1 }, rotation: STILL } } },
  ],
};

describe("Work with a tool that is held", (): void => {
  test("the tip passes each point of the mark at its second and stays on the surface until it is lifted", (): void => {
    const lifted = { x: 0.1, y: 0.8, z: 0.5 };
    const played = playActs({
      seconds: 3, bodies: [arm, table],
      statements: [AutoMovieMotionHeldTool.write({
        id: "writes", from: STAGE_START, tip, surface: onPart("table", "top"), hold: OPEN, stance: UNSTATED,
        first: { x: -0.1, z: 0, when: 0.8 }, further: [{ x: 0.1, z: 0, when: 0.6, corner: true }, { x: 0.1, z: -0.1, when: 0.4 }],
        lifts: { end: tip, target: worldAt(lifted), arrives: 0.5, stance: UNSTATED },
      })],
    });
    for (const [name, second, x, z] of [["vertex0", 0.8, -0.1, 0.65], ["vertex1", 1.4, 0.1, 0.65], ["vertex2", 1.8, 0.1, 0.55]] as const) {
      assertNear(played.second(`writes/${name}`), second, name);
      assertNear(distanceOf(played.frame("arm", "tip", second, "left").position, { x, y: 0.6, z }), 0, `place of ${name}`);
    }
    for (const second of [0.9, 1.1, 1.3, 1.6, 1.75]) assertNear(played.frame("arm", "tip", second).position.y, 0.6, `it touches at ${second}`);
    assertNear(played.second("writes/end"), 2.3, "end");
    assertNear(distanceOf(played.frame("arm", "tip", 2.3).position, lifted), 0, "it is lifted");
  });

  test("a tool is brought to its place, worked, held so and let go", (): void => {
    const played = playActs({
      seconds: 3.5,
      bodies: [arm, {
        id: "tool", rig: TOOL, fixed: true,
        start: { in: { type: "world" }, place: { position: { x: -0.1, y: 0.8, z: 0.5 }, rotation: STILL }, values: [{ of: "goes", value: 0 }, { of: "trigger", value: 0 }] },
      }],
      statements: [AutoMovieMotionHeldTool.workHeld({
        id: "works", from: STAGE_START, position: { end: onPart("tool", "body"), target: worldAt({ x: 0.1, y: 0.8, z: 0.5 }), arrives: 0.8, stance: UNSTATED },
        by: { a: tip, b: onPart("tool", "pad"), hold: OPEN, lead: 0 }, coordinate: { body: "tool", of: "trigger" },
        worked: 30, released: 0, pace: { type: "eased" }, meets: 0.6, squeezes: 0.3, dwell: 0.4, releases: 0.5, stance: UNSTATED,
      })],
    });
    for (const [name, second] of [["placed", 0.8], ["squeeze", 1.4], ["worked", 1.7], ["release", 2.1], ["end", 2.6]] as const) assertNear(played.second(`works/${name}`), second, name);
    for (const [second, value] of [[1.4, 0], [1.7, 30], [1.9, 30], [2.1, 30], [2.6, 0]] as const) assertNear(played.value("tool", "trigger", second), value, `joint at ${second}`, 0.5);
    for (const second of [0.8, 1.4, 1.9, 2.6]) assertNear(played.value("tool", "goes", second), 0.2, `the tool stays at ${second}`);
    for (const second of [1.4, 1.6, 1.9, 2.3, 2.6]) assertNear(distanceOf(played.frame("arm", "tip", second, "left").position, played.frame("tool", "pad", second, "left").position), 0, `the member is there at ${second}`);
  });

  test("write covers lifts: null and held turns", (): void => {
    const held = { turnX: { type: "open" as const }, turnY: { type: "held" as const, value: 0 }, turnZ: { type: "open" as const } };
    const played = playActs({
      seconds: 2, bodies: [arm, table],
      statements: [AutoMovieMotionHeldTool.write({
        id: "draws", from: STAGE_START, tip, surface: onPart("table", "top"), hold: held, stance: UNSTATED,
        first: { x: 0, z: 0, when: 0.6 }, further: [{ x: 0, z: -0.08, when: 0.6 }], lifts: null,
      })],
    });
    assertNear(played.second("draws/vertex1"), 1.2, "vertex1");
    assertNear(played.second("draws/end"), 1.2, "lifts: null ends at last vertex");
    assertNear(played.value("arm", "turn", 1.2), 0, "held turnY kept at 0", 0.6);
    assertNear(distanceOf(played.frame("arm", "tip", 1.2, "left").position, { x: 0, y: 0.6, z: 0.57 }), 0, "ended on surface");
  });

  test("workHeld covers position: null and stated stance", (): void => {
    const played = playActs({
      seconds: 2.5,
      bodies: [arm, {
        id: "tool", rig: TOOL, fixed: true,
        start: { in: { type: "world" }, place: { position: { x: 0, y: 0.8, z: 0.5 }, rotation: STILL }, values: [{ of: "goes", value: 0 }, { of: "trigger", value: 0 }] },
      }],
      statements: [AutoMovieMotionHeldTool.workHeld({
        id: "works", from: STAGE_START, position: null,
        by: { a: tip, b: onPart("tool", "pad"), hold: OPEN, lead: 0 }, coordinate: { body: "tool", of: "trigger" },
        worked: 25, released: 0, pace: { type: "eased" }, meets: 0.5, squeezes: 0.3, dwell: 0.3, releases: 0.4,
        stance: { ...UNSTATED, bearings: [{ type: "stays", end: onPart("arm"), on: worldAt(ORIGIN) }] },
      })],
    });
    assertNear(played.second("works/worked"), 0.8, "worked");
    assertNear(played.second("works/end"), 1.5, "end");
    assertNear(played.value("tool", "trigger", 0.9), 25, "trigger worked without position", 0.5);
  });
});
