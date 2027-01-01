import { AutoMovieGeometryRandom } from "@automovie/geometry";
import type { IAutoMovieRig, IAutoMovieStagingBody } from "@automovie/interface";
import { describe, expect, test } from "vitest";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { readActs } from "../../../internal/test/staging/readActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionHeldTool } from "./AutoMovieMotionHeldTool";

useStageCompiler();

const OPEN = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } } as const;
const PAIR = ["named", "beside"] as const;

const TOOL: IAutoMovieRig = {
  type: "rig", id: "tool",
  links: [{ id: "rail", mass: null, solids: [] }, ...["handle", "lever"].map((id) => ({ id, solids: [], mass: { mass: 0.3, centre: ORIGIN, moments: { x: 0.001, y: 0.001, z: 0.001 }, products: ORIGIN } }))],
  joints: [
    {
      id: "goes", parent: "rail", child: "handle", frame: { position: ORIGIN, rotation: LEVEL },
      motion: { type: "axes", axes: [{ id: "along", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: -0.5, most: 0.5 }, rest: 0 }] },
    },
    {
      id: "trigger", parent: "handle", child: "lever", frame: { position: ORIGIN, rotation: LEVEL },
      motion: { type: "axes", axes: [{ id: "about", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: { least: 0, most: 40 }, rest: 0 }] },
    },
  ],
  sites: [
    { id: "body", surface: { type: "point" }, on: { type: "link", id: "handle", frame: { position: ORIGIN, rotation: LEVEL } } },
    { id: "pad", surface: { type: "point" }, on: { type: "link", id: "lever", frame: { position: { x: 0, y: 0, z: 0.1 }, rotation: LEVEL } } },
  ],
};

const tool = (who: checkVaried.Who): IAutoMovieStagingBody => ({
  id: `tool-${who}`, rig: { ...TOOL, id: `tool-${who}` }, fixed: true,
  start: { in: { type: "world" }, place: { position: checkVaried.placed(who, { x: -0.1, y: 0.8, z: 0.5 }), rotation: LEVEL }, values: [{ of: "goes", value: 0 }, { of: "trigger", value: 0 }] },
});

describe("Held tool under a manner", (): void => {
  test("write varies its stroke and lift times under a manner while keeping the tip on the surface", (): void => {
    const lifted = { x: 0.1, y: 0.8, z: 0.5 };
    checkVaried({
      seconds: 2.4,
      props: PAIR.map((who) => placeBox({ id: `table-${who}`, half: { x: 0.4, y: 0.3, z: 0.2 }, mass: null, at: checkVaried.placed(who, { x: 0, y: 0.3, z: 0.65 }) })),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.5, at: ORIGIN })),
      cut: ["vertex0", "vertex1", "tip"],
      act: (who, { first, second, lifts }, stop) => [AutoMovieMotionHeldTool.write({
        ...stop, id: checkVaried.actOf(who), from: STAGE_START, tip: onPart(who, "tip"), surface: onPart(`table-${who}`, "top"), hold: OPEN, stance: UNSTATED,
        first: { x: -0.1, z: 0, when: first },
        further: [{ x: 0.1, z: 0, when: second }],
        lifts: { end: onPart(who, "tip"), target: worldAt(checkVaried.placed(who, lifted)), arrives: lifts, stance: UNSTATED },
      })],
      numbers: {
        first: checkVaried.span(0.6, "begin", "vertex0"),
        second: checkVaried.span(0.5, "vertex0", "vertex1"),
        lifts: checkVaried.span(0.4, "strokeEnd", "end"),
      },
      holds: (played, who) => {
        const joins = ["vertex0", "vertex1", "end"].map((beat) => checkVaried.actOf(who) + "/" + beat);
        assertActJoins(played, who, ["tip"], joins);
        const v0: number = checkVaried.secondOf(played, who, "vertex0");
        const v1: number = checkVaried.secondOf(played, who, "vertex1");
        const end: number = checkVaried.secondOf(played, who, "end");
        assertNear(distanceOf(played.frame(who, "tip", v0, "left").position, checkVaried.placed(who, { x: -0.1, y: 0.6, z: 0.65 })), 0, `${who} vertex0`);
        assertNear(distanceOf(played.frame(who, "tip", v1, "left").position, checkVaried.placed(who, { x: 0.1, y: 0.6, z: 0.65 })), 0, `${who} vertex1`);
        assertNear(played.frame(who, "tip", (v0 + v1) / 2).position.y, 0.6, `${who} stays on surface`);
        assertNear(distanceOf(played.frame(who, "tip", end).position, checkVaried.placed(who, lifted)), 0, `${who} lifts`);
      },
    });
  });

  test("workHeld varies its squeeze travel and timing under a manner while keeping contact with the pad", (): void => {
    const requested = new Map<number, number>();
    checkVaried({
      seconds: 3.2,
      props: PAIR.map(tool),
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.5, at: ORIGIN })),
      cut: ["squeeze", "worked", "tip"],
      drawDetails: (seed, bodies, statements, readings) => {
        // The two drive keys share one occurrence in the enclosing HeldTool way.
        const key = AutoMovieGeometryRandom.deriveSeed(String(seed), "named acts", "way", "@number/worked", "worked");
        const raw = 26 + 8 * (2 * AutoMovieGeometryRandom.createRandom(key).float(0) - 1);
        const path = "named acts/way/works/way/drives";
        const drive = readActs(bodies, statements).statements.find(({ address }) => address.path.join("/") === path)?.statement;
        const resolved = drive?.type === "keys" ? drive.keys.map(({ values }) => values[0]?.value) : undefined;
        const degrees = { seed, path, raw, resolved, played: readings.worked };
        requested.set(seed, raw);
        // Distinguish a draw pair whose half-degree reading bands overlap
        // from travel lost between the drive and the trigger.
        if (seed === 19) {
          const first = requested.get(7);
          if (first === undefined) throw new Error("Missing first squeeze request");
          expect.soft(Math.abs(raw - first), JSON.stringify({ first, ...degrees })).toBeGreaterThan(1);
        }
        expect.soft(resolved, JSON.stringify(degrees)).toEqual([raw, raw, 0]);
        expect.soft(Math.abs(readings.worked - raw), JSON.stringify(degrees)).toBeLessThanOrEqual(0.5);
        return degrees;
      },
      act: (who, { meets, squeezes, worked, dwell, releases }, stop) => [AutoMovieMotionHeldTool.workHeld({
        ...stop, id: checkVaried.actOf(who), from: STAGE_START,
        position: { end: onPart(`tool-${who}`, "body"), target: worldAt(checkVaried.placed(who, { x: 0.1, y: 0.8, z: 0.5 })), arrives: 0.6, stance: UNSTATED },
        by: { a: onPart(who, "tip"), b: onPart(`tool-${who}`, "pad"), hold: OPEN, lead: 0 },
        coordinate: { body: `tool-${who}`, of: "trigger" },
        worked, released: 0, pace: { type: "eased" }, meets, squeezes, dwell, releases, stance: UNSTATED,
      })],
      numbers: {
        meets: checkVaried.span(0.5, "placed", "squeeze"),
        squeezes: checkVaried.span(0.3, "squeeze", "worked"),
        worked: { mean: 26, spread: 8, error: 0.5, read: (played, who) => played.value(`tool-${who}`, "trigger", checkVaried.secondOf(played, who, "worked")) },
        dwell: checkVaried.span(0.3, "worked", "release"),
        releases: checkVaried.span(0.4, "release", "end"),
      },
      holds: (played, who) => {
        const joins = ["placed", "squeeze", "worked", "release", "end"].map((beat) => checkVaried.actOf(who) + "/" + beat);
        assertActJoins(played, who, ["tip"], joins);
        assertActJoins(played, `tool-${who}`, ["body", "pad"], joins);
        const squeeze: number = checkVaried.secondOf(played, who, "squeeze");
        const worked: number = checkVaried.secondOf(played, who, "worked");
        const release: number = checkVaried.secondOf(played, who, "release");
        const end: number = checkVaried.secondOf(played, who, "end");
        assertNear(played.value(`tool-${who}`, "trigger", squeeze), 0, `${who} before squeeze`, 0.5);
        assertNear(played.value(`tool-${who}`, "trigger", release), played.value(`tool-${who}`, "trigger", worked), `${who} held at release`, 0.5);
        assertNear(played.value(`tool-${who}`, "trigger", end), 0, `${who} released at end`, 0.5);
        for (const second of [squeeze, worked, release, end]) {
          assertNear(played.value(`tool-${who}`, "goes", second), 0.2, `${who} tool stays at ${second}`);
          assertNear(distanceOf(played.frame(who, "tip", second, "left").position, played.frame(`tool-${who}`, "pad", second, "left").position), 0, `${who} pad contact at ${second}`);
        }
      },
    });
  });
});
