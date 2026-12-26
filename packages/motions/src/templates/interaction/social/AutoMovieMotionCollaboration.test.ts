import type { IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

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
import { AutoMovieMotionCollaboration } from "./AutoMovieMotionCollaboration";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const MEETS: IAutoMovieVector3 = { x: 0, y: 0.95, z: 0.6 };
const tip = (id: string) => onPart(id, "tip");
const both = [placeReacher({ id: "one", length: 0.5, at: { x: 0, y: 0, z: 0 } }), placeReacher({ id: "two", length: 0.5, at: { x: 0, y: 0, z: 1.2 }, facing: 180 })];

describe("Work of several bodies", (): void => {
  test("things go down a line, and each change waits for whoever is still busy", (): void => {
    // The second arm takes a thing at its side that points along +Z, so nothing is in its way at the goal.
    const side = (id: string): IAutoMovieFrameReference => ({ type: "offset", from: onPart(id, "middle"), by: { position: { x: 0, y: 0, z: 0.04 }, rotation: turnedBy("x", 90) } });
    const on = (table: string, x: number): IAutoMovieFrameReference => ({ type: "offset", from: onPart(table, "top"), by: { position: { x, y: 0, z: 0 }, rotation: turnedBy("y", 0) } });
    const item = (id: string, x: number): AutoMovieMotionCollaboration.IBucketBrigade.IItem => ({
      lifts: { support: { a: on("source", x), b: onPart(id, "bottom"), clear: 0.03 }, grip: { a: tip("one"), b: onPart(id, "top"), hold: OPEN }, arrives: 0.8, loads: 0.2, closes: null, carry: null, stays: 0, pose: UNSTATED },
      passes: [{
        offers: { end: onPart(id, "middle"), target: worldAt(MEETS), arrives: 0.6, stance: UNSTATED }, dwell: 0.2, receives: UNSTATED, returns: [],
        takes: { grip: { a: tip("two"), b: side(id), hold: OPEN }, closes: null, opens: null },
      }],
      stacks: { place: { a: on("goal", x), b: onPart(id, "bottom"), clear: 0.03 }, arrives: 0.7, releases: 0.1, opens: null, returns: null, stays: null, pose: UNSTATED },
    });
    const cube = (id: string, x: number) => placeBox({ id, half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: { x, y: 0.64, z: 0.42 } });
    const table = (id: string, z: number) => placeBox({ id, half: { x: 0.25, y: 0.3, z: 0.08 }, mass: null, at: { x: 0, y: 0.3, z } });
    const played = playActs({
      seconds: 4.6, bodies: [...both, table("source", 0.42), table("goal", 0.78), cube("first", -0.12), cube("second", 0.12)],
      statements: [AutoMovieMotionCollaboration.bucketBrigadePass({ id: "line", from: STAGE_START, bearings: [], balanced: [], items: [item("first", -0.12), item("second", 0.12)] })],
    });
    const seconds: readonly (readonly [string, number])[] = [
      ["way/item0Step1/offered", 1.6], ["way/item0Step1/leaves", 1.8], ["placed0", 2.5],
      // The first arm takes the second thing once it has given the first one away.
      ["way/item1Step0/begin", 1.8], ["way/item1Step1/begin", 2.8], ["way/item1Step1/offered", 3.4], ["placed1", 4.3], ["end", 4.4],
    ];
    for (const [name, second] of seconds) assertNear(played.second(`line/${name}`), second, name);
    for (const [id, x, shift] of [["first", -0.12, 0], ["second", 0.12, 1.8]] as const) {
      assertNear(distanceOf(played.frame(id, "middle", shift + 0.5).position, { x, y: 0.64, z: 0.42 }), 0, `${id} lies at its source`);
      for (const second of [0.8, 1.3, 1.8]) assertNear(distanceOf(played.frame(id, "top", shift + second, "left").position, played.frame("one", "tip", shift + second, "left").position), 0, `${id} with the first arm at ${shift + second}`);
      for (const second of [1.6, 2.2, 2.6]) {
        const { position } = played.frame("two", "tip", shift + second, "left");
        assertNear(distanceOf(played.frame(id, "middle", shift + second, "left").position, position), 0.04, `${id} with the second arm at ${shift + second}`);
        for (const face of ["top", "bottom"]) assertNear(distanceOf(played.frame(id, face, shift + second, "left").position, position), 0.04 * Math.SQRT2, `${face} of ${id} at ${shift + second}`);
      }
      assertNear(distanceOf(played.frame(id, "middle", 4.6).position, { x, y: 0.64, z: 0.78 }), 0, `${id} lies at its goal`);
    }
  });

  test("covers a two-change relay line, bearings/balanced stance, carry, returns, and closing members", (): void => {
    const side = (id: string, z: number): IAutoMovieFrameReference => ({ type: "offset", from: onPart(id, "middle"), by: { position: { x: 0, y: 0, z }, rotation: turnedBy("x", z > 0 ? 90 : -90) } });
    const on = (table: string, x: number): IAutoMovieFrameReference => ({ type: "offset", from: onPart(table, "top"), by: { position: { x, y: 0, z: 0 }, rotation: turnedBy("y", 0) } });
    const meet1: IAutoMovieVector3 = { x: 0, y: 0.9, z: 0.6 };
    const meet2: IAutoMovieVector3 = { x: 0, y: 0.9, z: 1.6 };
    const back1: IAutoMovieVector3 = { x: 0, y: 0.85, z: 0.4 };
    const back3: IAutoMovieVector3 = { x: 0, y: 0.85, z: 1.8 };
    const table = (id: string, z: number) => placeBox({ id, half: { x: 0.25, y: 0.3, z: 0.08 }, mass: null, at: { x: 0, y: 0.3, z } });
    const cube = placeBox({ id: "bucket", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: { x: 0, y: 0.64, z: 0.42 } });
    const finger = placeReacher({ id: "finger", length: 0.4, at: { x: 0.6, y: 0.04, z: 0.42 }, facing: -90, values: { lift: 40, bend: -50 } });
    const played = playActs({
      seconds: 4.5,
      bodies: [
        placeReacher({ id: "one", length: 0.5, at: { x: 0, y: 0, z: 0 } }),
        placeReacher({ id: "two", length: 0.5, at: { x: 0, y: 0, z: 1.1 }, facing: 180 }),
        placeReacher({ id: "three", length: 0.5, at: { x: 0, y: 0, z: 2.1 }, facing: 180 }),
        table("source", 0.42), table("goal", 1.75), cube, finger,
      ],
      statements: [AutoMovieMotionCollaboration.bucketBrigadePass({
        id: "relay", from: STAGE_START,
        bearings: [{ type: "stays", end: onPart("one"), on: worldAt({ x: 0, y: 0, z: 0 }) }],
        balanced: [],
        items: [{
          lifts: {
            support: { a: on("source", 0), b: onPart("bucket", "bottom"), clear: 0.03 },
            grip: { a: tip("one"), b: onPart("bucket", "top"), hold: OPEN }, arrives: 0.6, loads: 0.15,
            closes: {
              on: { bodies: ["bucket"] }, depth: 0, opens: [{ coordinate: { body: "finger", of: "bend" }, value: -50 }],
              members: [{ solid: { body: "finger", part: "far" }, by: [{ body: "finger", of: "bend" }], later: 0, spread: 0.5 }],
              parts: null,
            },
            carry: { end: onPart("bucket", "middle"), target: worldAt({ x: 0, y: 0.85, z: 0.5 }), arrives: 0.4, stance: UNSTATED },
            stays: 0, pose: UNSTATED,
          },
          passes: [
            {
              offers: { end: onPart("bucket", "middle"), target: worldAt(meet1), arrives: 0.4, stance: UNSTATED }, dwell: 0.15, receives: UNSTATED,
              returns: [{ end: tip("one"), target: worldAt(back1), arrives: 0.4, stance: UNSTATED }],
              takes: { grip: { a: tip("two"), b: side("bucket", 0.04), hold: OPEN }, closes: null, opens: null },
            },
            {
              offers: { end: onPart("bucket", "middle"), target: worldAt(meet2), arrives: 0.5, stance: UNSTATED }, dwell: 0.15, receives: UNSTATED,
              returns: [],
              takes: { grip: { a: tip("three"), b: side("bucket", -0.04), hold: OPEN }, closes: null, opens: null },
            },
          ],
          stacks: {
            place: { a: on("goal", 0), b: onPart("bucket", "bottom"), clear: 0.03 }, arrives: 0.5, releases: 0.1, opens: null,
            returns: { end: tip("three"), target: worldAt(back3), arrives: 0.4, stance: UNSTATED }, stays: null, pose: UNSTATED,
          },
        }],
      })],
    });
    assertNear(distanceOf(played.frame("bucket", "middle", 4.3).position, { x: 0, y: 0.64, z: 1.75 }), 0, "bucket passed across 2 changes to goal");
    assertNear(distanceOf(played.frame("one", "tip", 2.2).position, back1), 0, "first holder returned");
    assertNear(distanceOf(played.frame("three", "tip", played.second("relay/end")).position, back3), 0, "last holder returned");
  });
});
