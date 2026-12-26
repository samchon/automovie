import type { IAutoMovieDirections, IAutoMovieFrameReference, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { at } from "../../../internal/statement/at";
import { facing } from "../../../internal/statement/facing";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { drawActs } from "../../../internal/test/staging/drawActs";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionCollaboration } from "./AutoMovieMotionCollaboration";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";

useStageCompiler();

const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const MEETS: IAutoMovieVector3 = { x: 0, y: 0.95, z: 0.6 };
const tip = (id: string) => onPart(id, "tip");
const both = [placeReacher({ id: "one", length: 0.5, at: { x: 0, y: 0, z: 0 } }), placeReacher({ id: "two", length: 0.5, at: { x: 0, y: 0, z: 1.2 }, facing: 180 })];

function playRelay(props: Parameters<typeof drawActs>[0]) {
  const { played, errors } = drawActs(props);
  const chosen = played.motion.instants.filter(({ statement }) =>
    ["offered", "leaves", "placed0", "placed1", "end"].includes(statement.path.at(-1)!));
  const seconds = [...new Set(chosen.flatMap(({ second }) =>
    second === null || second < 0 || second > played.motion.interval.end ? [] : [second]))];
  const trace = [...new Set([...seconds, 0.8, 1.3, 1.6, 1.8, 2.2, 2.5, 3.1])].map((at) => [at, ...played.motion.bodies.flatMap(({ id }) => {
    if (id === "source" || id === "goal" || id === "finger") return [];
    const part = ["one", "two", "three"].includes(id) ? "tip" : "middle";
    const sides = (["left", "right"] as const).map((side) => played.frame(id, part, at, side).position);
    const top = part === "middle" ? [played.frame(id, "top", at).position] : [];
    return [[id, ...sides, ...top]];
  })]);
  const detail: string = JSON.stringify({
    errors: errors.map(({ reason }) => reason),
    instants: chosen.map(({ statement, second }) => [statement.path.join("/"), second]),
    trace,
    spans: played.motion.bodies.filter(({ id }) => ["bucket", "first", "second"].includes(id))
      .map(({ id, placements }) => [id, ...placements.map(({ interval, place }) => [interval, [...played.motion.curves[place]!.times]])]),
  });
  assert.deepEqual(errors, [], detail);
  return { played, detail };
}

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
    const { played, detail } = playRelay({
      seconds: 4.6, bodies: [...both, table("source", 0.42), table("goal", 0.78), cube("first", -0.12), cube("second", 0.12)],
      statements: [AutoMovieMotionCollaboration.bucketBrigadePass({ id: "line", from: STAGE_START, bearings: [], balanced: [], items: [item("first", -0.12), item("second", 0.12)] })],
    });
    const seconds: readonly (readonly [string, number])[] = [
      ["way/item0Step1/offered", 1.6], ["way/item0Step1/leaves", 1.8], ["placed0", 2.5],
      // The first arm takes the second thing once it has given the first one away.
      ["way/item1Step0/begin", 1.8], ["way/item1Step1/begin", 2.8], ["way/item1Step1/offered", 3.4], ["placed1", 4.3], ["end", 4.4],
    ];
    for (const [name, second] of seconds) assertNear(played.second(`line/${name}`), second, `${name}, ${detail}`);
    for (const [id, x, shift] of [["first", -0.12, 0], ["second", 0.12, 1.8]] as const) {
      assertNear(distanceOf(played.frame(id, "middle", shift + 0.5).position, { x, y: 0.64, z: 0.42 }), 0, `${id} lies at its source`);
      for (const second of [0.8, 1.3, 1.8]) assertNear(distanceOf(played.frame(id, "top", shift + second, "left").position, played.frame("one", "tip", shift + second, "left").position), 0, `${id} with the first arm at ${shift + second}, ${detail}`);
      for (const second of [1.6, 2.2, 2.6]) {
        const { position } = played.frame("two", "tip", shift + second, "left");
        assertNear(distanceOf(played.frame(id, "middle", shift + second, "left").position, position), 0.04, `${id} with the second arm at ${shift + second}, ${detail}`);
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
    const { played, detail } = playRelay({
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
    assertNear(distanceOf(played.frame("bucket", "middle", 4.3).position, { x: 0, y: 0.64, z: 1.75 }), 0, `bucket passed across 2 changes to goal, ${detail}`);
    assertNear(distanceOf(played.frame("one", "tip", 2.2).position, back1), 0, `first holder returned, ${detail}`);
    assertNear(distanceOf(played.frame("three", "tip", played.second("relay/end")).position, back3), 0, `last holder returned, ${detail}`);
  });
});

test("A queued item rests on its source until its own turn, also with the bodies in reverse order", (): void => {
  const observe = (count: 1 | 2, support: boolean, reversed: boolean) => {
    const boxAt = (index: number) => reversed ? ["brass", "copper"][index]! : ["oak", "ash"][index]!;
    const x = (index: number) => (index === 0 ? -1 : 1) * (reversed ? -0.12 : 0.12);
    const top = (surface: string, index: number): IAutoMovieFrameReference => ({
      type: "offset", from: onPart(surface, "top"),
      by: { position: { x: x(index), y: 0, z: 0 }, rotation: turnedBy("y", 0) },
    });
    const item = (index: number): AutoMovieMotionCollaboration.IBucketBrigade.IItem => {
      const id = boxAt(index);
      return {
        lifts: {
          support: { a: top("bench", index), b: onPart(id, "bottom"), clear: 0.03 },
          grip: { a: tip("one"), b: onPart(id, "top"), hold: OPEN }, arrives: 0.8, loads: 0.2,
          closes: null, carry: null, stays: 0, pose: UNSTATED,
        },
        passes: [{
          offers: { end: onPart(id, "middle"), target: worldAt(MEETS), arrives: 0.6, stance: UNSTATED },
          dwell: 0.2, receives: UNSTATED, returns: [],
          takes: {
            grip: {
              a: tip("two"), hold: OPEN,
              b: { type: "offset", from: onPart(id, "middle"), by: { position: { x: 0, y: 0, z: 0.04 }, rotation: turnedBy("x", 90) } },
            },
            closes: null, opens: null,
          },
        }],
        stacks: {
          place: { a: top("shelf", index), b: onPart(id, "bottom"), clear: 0.03 }, arrives: 0.7,
          releases: 0.1, opens: null, returns: null, stays: null, pose: UNSTATED,
        },
      };
    };
    const bodies = [
      ...both,
      ...["bench", "shelf"].map((id, index) => placeBox({
        id, half: { x: 0.25, y: 0.3, z: 0.08 }, mass: null, at: { x: 0, y: 0.3, z: index === 0 ? 0.42 : 0.78 },
      })),
      ...Array.from({ length: count }, (_, index) => placeBox({
        id: boxAt(index), half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.3, at: { x: x(index), y: 0.64, z: 0.42 },
      })),
    ];
    const { played, errors } = drawActs({
      seconds: 4.6, bodies: reversed ? bodies.reverse() : bodies,
      statements: [
        AutoMovieMotionCollaboration.bucketBrigadePass({
          id: "queue", from: STAGE_START, bearings: [], balanced: [], items: count === 1 ? [item(0)] : [item(0), item(1)],
        }),
        ...(support ? [AutoMovieMotionContact.hold({
          id: "waiting", from: STAGE_START, a: top("bench", 1), b: facing(onPart(boxAt(1), "bottom")),
          lasts: at("queue/way/item1Step0/begin"), stance: UNSTATED,
        })] : []),
      ],
    });
    const id = boxAt(count - 1);
    const begin = played.second("queue/way/item" + (count - 1) + "Step0/begin");
    const samples = [0, begin / 2, begin, begin + 0.5].map((second) => ({
      second, height: played.frame(id, "middle", second).position.y,
    }));
    const relations = played.motion.relations.filter(({ interval }) => interval.start < begin)
      .map(({ statement, interval }) => [statement.path.join("/"), interval.start, interval.end]);
    return { count, support, reversed, begin, samples, relations, errors: errors.map(({ reason }) => reason) };
  };
  const rows = [
    observe(1, false, false),
    observe(2, false, false), observe(2, true, false),
    observe(2, false, true), observe(2, true, true),
  ];
  const detail: string = JSON.stringify(rows);
  for (const { count, samples, begin } of rows) {
    assertNear(begin, count === 1 ? 0 : 1.8, detail);
    for (const { height } of samples) assertNear(height, 0.64, detail);
  }
  for (const { errors } of rows) assert.deepEqual(errors, [], detail);
});
