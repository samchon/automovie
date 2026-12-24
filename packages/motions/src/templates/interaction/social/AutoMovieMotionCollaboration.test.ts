import type { IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieVector3 } from "@automovie/interface";
import { describe, test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { STAGE_LOCATION as location } from "../../../internal/test/staging/STAGE_LOCATION";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { onPart } from "../../../internal/test/staging/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { playActs } from "../../../internal/test/staging/playActs";
import { turnedBy } from "../../../internal/test/staging/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionCollaboration } from "./AutoMovieMotionCollaboration";

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const MEETS: IAutoMovieVector3 = { x: 0, y: 0.95, z: 0.6 };
const tip = (id: string) => onPart(id, "tip");
const both = [placeReacher({ id: "one", length: 0.5, at: { x: 0, y: 0, z: 0 } }), placeReacher({ id: "two", length: 0.5, at: { x: 0, y: 0, z: 1.2 }, facing: 180 })];

describe("Work and protection of several bodies", (): void => {
  test("things go down a line, and each change waits for whoever is still busy", (): void => {
    // The second arm takes a thing at its side that points along +Z, so nothing is in its way at the goal.
    const side = (id: string): IAutoMovieFrameReference => ({ type: "offset", from: onPart(id, "middle"), by: { position: { x: 0, y: 0, z: 0.04 }, rotation: turnedBy("x", 90) } });
    const on = (table: string, x: number): IAutoMovieFrameReference => ({ type: "offset", from: onPart(table, "top"), by: { position: { x, y: 0, z: 0 }, rotation: turnedBy("y", 0) } });
    const item = (id: string, x: number): AutoMovieMotionCollaboration.IBucketBrigade.IItem => ({
      lifts: { support: { a: on("source", x), b: onPart(id, "bottom"), clear: 0.03 }, grip: { a: tip("one"), b: onPart(id, "top"), hold: OPEN, lead: 1 }, arrives: 0.8, loads: 0.2, closes: null, carry: null, stays: 0, pose: UNSTATED },
      passes: [{
        offers: { end: onPart(id, "middle"), target: worldAt(MEETS), arrives: 0.6, stance: UNSTATED }, dwell: 0.2, receives: UNSTATED, returns: [],
        takes: { grip: { a: tip("two"), b: side(id), hold: OPEN, lead: 1 }, closes: null, opens: null },
      }],
      stacks: { place: { a: on("goal", x), b: onPart(id, "bottom"), clear: 0.03 }, arrives: 0.7, releases: 0.1, opens: null, returns: null, stays: null, pose: UNSTATED },
    });
    const cube = (id: string, x: number) => placeBox({ id, half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: { x, y: 0.64, z: 0.42 } });
    const table = (id: string, z: number) => placeBox({ id, half: { x: 0.25, y: 0.3, z: 0.08 }, mass: null, at: { x: 0, y: 0.3, z } });
    const played = playActs({
      seconds: 4.6, bodies: [...both, table("source", 0.42), table("goal", 0.78), cube("first", -0.12), cube("second", 0.12)],
      statements: [AutoMovieMotionCollaboration.bucketBrigadePass({ id: "line", location, from: STAGE_START, bearings: [], balanced: [], items: [item("first", -0.12), item("second", 0.12)] })],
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

  test("a thing that two hold goes to and fro and ends where the author says", (): void => {
    const places: readonly IAutoMovieVector3[] = [{ ...MEETS, z: 0.5 }, { ...MEETS, z: 0.7 }];
    const heave = (index: number) => ({ end: onPart("rope", "middle"), target: worldAt(places[index] ?? MEETS), arrives: 0.5, stance: UNSTATED });
    // Each holds the side that points to it, 0.02 m from the middle.
    const holds = (id: string, z: number) => ({
      grip: { a: tip(id), b: { type: "offset" as const, from: onPart("rope", "middle"), by: { position: { x: 0, y: 0, z }, rotation: turnedBy("x", z < 0 ? -90 : 90) } }, hold: OPEN, lead: 0 }, closes: null,
    });
    const played = playActs({
      seconds: 2.5, gravity: 0, bodies: [...both, placeBox({ id: "rope", half: { x: 0.1, y: 0.02, z: 0.02 }, mass: 0.5, at: MEETS })],
      statements: [AutoMovieMotionCollaboration.tugOfWar({ id: "pulls", location, from: STAGE_START, holds: [holds("one", -0.02), holds("two", 0.02)], arrives: 1, loads: 0.1, stance: UNSTATED, heaves: [heave(0), heave(1)], steps: [], returns: [] })],
    });
    for (const [name, second] of [["contact", 1], ["closed", 1.1], ["leaves", 2.1], ["end", 2.1]] as const) assertNear(played.second(`pulls/${name}`), second, name);
    places.forEach((place, index): void => assertNear(distanceOf(played.frame("rope", "middle", 1.6 + 0.5 * index, "left").position, place), 0, `heave ${index}`));
    for (const id of ["one", "two"]) for (const second of [1, 1.4, 1.6, 2.1]) assertNear(distanceOf(played.frame(id, "tip", second, "left").position, played.frame("rope", "middle", second, "left").position), 0.02, `${id} at ${second}`);
  });

  test("the holds come after the last step and last their time", (): void => {
    const table = placeBox({ id: "table", half: { x: 0.2, y: 0.3, z: 0.1 }, mass: null, at: { x: 1, y: 0.3, z: 0.65 } });
    const played = playActs({
      seconds: 3.4, bodies: [...both, table, placeReacher({ id: "goes", length: 0.5, at: { x: 1, y: 0, z: 0 } })],
      statements: [AutoMovieMotionCollaboration.blockAndShieldPartner({
        id: "shields", location, from: STAGE_START, arrives: 0.4, loads: 0.1, lasts: 0.5, stance: UNSTATED, looks: [],
        steps: [{
          ends: [{ id: "tip", phase: 0, limb: null, hangs: true, contacts: [{ a: onPart("table", "top"), b: tip("goes"), hold: OPEN, from: 0.4, to: 0.6, begin: { over: 0, clear: 0.03 }, end: { over: 0, clear: 0.03 } }] }],
          period: { least: 1, most: 1 }, count: 2, shift: null, beside: [], carrier: null, balanced: [],
        }],
        holds: [{ grip: { a: tip("one"), b: tip("two"), hold: OPEN }, closes: null }], returns: [{ end: tip("one"), target: worldAt({ x: 0.1, y: 0.8, z: 0.45 }), arrives: 0.3, stance: UNSTATED }],
      })],
    });
    for (const [name, second] of [["ready", 2], ["contact", 2.4], ["closed", 2.5], ["leaves", 3], ["end", 3.3]] as const) assertNear(played.second(`shields/${name}`), second, name);
    for (const second of [2.4, 2.7, 3]) assertNear(distanceOf(played.frame("one", "tip", second, "left").position, played.frame("two", "tip", second, "left").position), 0, `held at ${second}`);
    assertNear(distanceOf(played.frame("one", "tip", 3.3).position, { x: 0.1, y: 0.8, z: 0.45 }), 0, "back");
  });
});
