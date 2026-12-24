import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryGravity,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieMotionHumanOperand, IAutoMovieMotionHumanPhases, IAutoMovieMotionPerformance, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { actingAt, actingEvent, actingOrder } from "../../../../executable/cases/feature/actingCase";
import { satDown } from "../../../../executable/cases/internal/satDown";
import { here } from "../../../../internal/test/here";
import { humanBasePlay } from "../../../../internal/test/motions/humanBasePlay";
import { motionSession, readPerformance } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";
import { unlikeHumans } from "../../../../internal/test/motions/unlikeHumans";
import { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanFlight as Flight } from "./AutoMovieMotionHumanFlight";

const session = motionSession.file();
const location = here();
const G: number = AutoMovieGeometryGravity.STANDARD;
const SITE = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;
const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;
const HIPS = { type: "joint", bone: "hips" } as const;

function world(position: IAutoMovieVector3) {
  return { type: "world", transform: { position, rotation: IDENTITY } } as const;
}

type Prepared = ReturnType<ReturnType<typeof motionSession>["motion"]["author"]["prepare"]>;

/** Prepare one flight that carries the whole body, from a height over the floor. */
function flown(
  body: unlikeHumans.IBody,
  flight: IAutoMovieMotionHumanOperand<string>,
  height = 0,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<string>[] = [
    { name: "air", length: { type: "operation", operation: flight }, fixed: true },
  ],
): Prepared {
  const performance: IAutoMovieMotionPerformance = {
    type: "performance", id: "flight", location,
    performers: [unlikeHumans.performer(body)(location, "a", [humanBasePlay(flight, phases)], {
      position: { x: 0, y: height, z: 0 }, rotation: IDENTITY,
    })],
  };
  return session().motion.author.prepare(performance);
}

/** The height of the root over the film, read some times a second. */
function heights(prepared: Prepared, rate = 100): readonly number[] {
  if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
  const { start, end } = prepared.value.interval;
  const count = Math.floor((end - start) * rate);
  return Array.from({ length: count + 1 }, (_, i) =>
    readPerformance(prepared.value, Math.min(end, start + i / rate)).performers[0]!.root.position.y);
}

/** The tops of a course: higher than the reading before and not lower than the one after. */
function tops(course: readonly number[]): readonly number[] {
  return course.filter((y, i) => i > 0 && i + 1 < course.length && y > course[i - 1]! + 1e-6 && y >= course[i + 1]!);
}

describe("flights in the film", () => {
  test("a jump leaves, tops out at the stated height and lands standing, on any body", () => {
    const jump = (body: string, apex: number): string[] => {
      const launch = { type: "course", start: "support", apex } as const;
      const arc = Flight.arc<string>({ start: "flight", end: "land", launch, landing: "feet" });
      return playHumanOperand.feature({
        name: `flight-jump-${body}-${apex * 100}`, location, performers: [{ subject: "a", body }],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          id: "act", location,
          ...humanBasePlay(Flight.takeoff<string>({ start: "start", time: "flight", feet: "both", launch }), [
            { name: "push", length: 0.4, fixed: true, event: false },
            { name: "flight", length: { type: "operation", operation: arc }, fixed: true },
            { name: "land", length: 0.5, fixed: true },
          ], [arc, Flight.land<string>({ time: "land", end: "end", feet: "both" })]),
        }),
        promises: [
          actingOrder("takeoff", "apex", "land"),
          { type: "travel", measure: "height", point: { type: "root" }, from: actingEvent("takeoff"), to: actingEvent("apex"), minimum: apex - SITE, maximum: apex + SITE },
          { type: "contact", part: "leftFoot", open: false, during: actingAt("apex") },
          { type: "end", base: "standing" },
        ],
      }, session);
    };
    for (const body of ["m-average", "f-small"]) {
      assert.deepEqual(jump(body, 0.2), [], body);
      assert.deepEqual(jump(body, 0.35), [], body);
      assert.notDeepEqual(jump(body, -0.1), [], body);
    }
  });

  test("a landing sinks no further than its stated knees and stands on the feet it names, on any body", () => {
    for (const [person, body] of unlikeHumans.BODIES) {
      const landed = (props: Pick<Parameters<typeof Flight.land<string>>[0], "feet" | "depth">): Prepared => {
        const arc = Flight.arc<string>({ start: "start", end: "land", launch: { x: 0, y: 2, z: 0 }, landing: "feet" });
        const performance: IAutoMovieMotionPerformance = {
          type: "performance", id: "landing", location,
          performers: [unlikeHumans.performer(body)(location, "a", [humanBasePlay(arc, [
            { name: "air", length: { type: "operation", operation: arc }, fixed: true },
            { name: "land", length: 0.8, fixed: true },
          ], [Flight.land<string>({ time: "land", end: "end", ...props })])])],
        };
        return session().motion.author.prepare(performance);
      };
      const sunk = (depth: number): number => {
        const course = heights(landed({ feet: "both", depth }));
        assert.ok(Math.abs(course.at(-1)! - course[0]!) <= SITE, person);
        return course[0]! - Math.min(...course);
      };
      const [shallow, deep] = [sunk(25), sunk(90)];
      assert.ok(shallow > 0.005 && deep > shallow + 0.02, `${person}: ${shallow} m and ${deep} m`);
      const one = landed({ feet: "right" });
      if (!one.success) assert.fail(`${person}: ${JSON.stringify(one.errors)}`);
      const touching = one.value.contacts.filter(({ start }) => start >= 4 / G - 1e-6).map(({ part }) => part);
      assert.deepEqual([...new Set(touching)], ["rightFoot"], person);
      assert.ok(!landed({ feet: "both", depth: 170 }).success, person);
    }
  });

  test("a fall lasts as long as gravity, its first speed and the air make it, on any body", () => {
    const height = 6;
    for (const [person, body] of unlikeHumans.BODIES) {
      const fallen = (props: Pick<Parameters<typeof Flight.fall<string>>[0], "drag" | "velocity" | "line">, from = height) =>
        flown(body, Flight.fall<string>({ start: "start", end: "end", ...props }), from);
      const seconds = (prepared: Prepared): number => {
        if (!prepared.success) assert.fail(`${person}: ${JSON.stringify(prepared.errors)}`);
        return prepared.value.interval.end - prepared.value.interval.start;
      };
      const free = fallen({});
      assert.ok(Math.abs(seconds(free) - Math.sqrt((2 * height) / G)) < 1e-6, person);
      const course = heights(free);
      for (const i of [30, 80]) assert.ok(Math.abs(course[0]! - course[i]! - (G * (i / 100) ** 2) / 2) < 1e-4, person);
      assert.deepEqual(heights(fallen({})), course, person);
      const speed = 3;
      const thrown = (Math.sqrt(speed ** 2 + 2 * G * height) - speed) / G;
      assert.ok(Math.abs(seconds(fallen({ velocity: { x: 0, y: -speed, z: 0 } })) - thrown) < 1e-6, person);
      assert.ok(seconds(fallen({ drag: 0.7 })) > seconds(free) + 1e-3, person);
      assert.ok(!fallen({ drag: -1 }).success, person);
      assert.ok(!fallen({}, 0).success, person);
    }
  });

  test("a flight turns over and about by whole turns and comes down where it left, on any body", () => {
    const up = { x: 0, y: 1, z: 0 } as const;
    const ahead = { x: 0, y: 0, z: 1 } as const;
    const tuck = { both: { hip: 120, knee: 120 } } as const;
    for (const [person, body] of unlikeHumans.BODIES) {
      const turned = (turns: Parameters<typeof Flight.rotate<string>>[0]["turns"], shape: Parameters<typeof Flight.rotate<string>>[0]["shape"], apex = 0.8) =>
        flown(body, Flight.rotate<string>({
          start: "start", end: "end", launch: { type: "course", start: "support", apex }, landing: "feet", turns, shape,
        }));
      for (const [name, turns, shape, axis, upset] of [
        ["one, tucked", { somersaults: 1 }, tuck, up, 1 / 2],
        ["one, straight", { somersaults: 1 }, "straight", up, 1 / 2],
        ["two, straight", { somersaults: 2 }, "straight", up, 1 / 4],
        ["one about", { somersaults: 0, twists: 1 }, "straight", ahead, 1 / 2],
      ] as const) {
        const prepared = turned(turns, shape);
        if (!prepared.success) assert.fail(`${name}, ${person}: ${JSON.stringify(prepared.errors)}`);
        const { end } = prepared.value.interval;
        const root = (share: number) => readPerformance(prepared.value, end * share).performers[0]!.root;
        const along = (share: number): number => AutoMovieGeometryVector3.dot(AutoMovieGeometryQuaternion.rotateVector(root(share).rotation, axis), axis);
        assert.ok(along(upset) < -0.9, `${name}, ${person}: ${along(upset)}`);
        assert.ok(along(0) > 0.999 && along(1) > 0.999, `${name}, ${person}`);
        assert.ok(AutoMovieGeometryVector3.distance(root(0).position, root(1).position) <= SITE, `${name}, ${person}`);
        assert.equal(along(upset), along(upset));
      }
      // Half a turn does not come down on its feet, and no flight opens under the floor.
      assert.ok(!turned({ somersaults: 0.5 }, "straight").success, person);
      assert.ok(!turned({ somersaults: 1 }, tuck, -0.1).success, person);
    }
  });

  test("a line pulls after its slack, stops the body at the stated height and lets it down", () => {
    const [height, slack, stop, hold] = [10, 3, 2, 1] as const;
    for (const [person, body] of unlikeHumans.BODIES) {
      const caught = (deceleration: number) => flown(body, Flight.fall<string>({
        start: "start", end: "end", line: { slack, stop, hold, deceleration },
      }), height);
      const course = heights(caught(20));
      const free = Math.floor(Math.sqrt((2 * slack) / G) * 100);
      assert.ok(Math.abs(course[0]! - course[free]! - (G * (free / 100) ** 2) / 2) < 1e-3, person);
      const still = course.filter((y) => Math.abs(y - stop) < 0.01).length;
      assert.ok(still >= hold * 100 - 2, `${person}: ${still} readings at the stop`);
      assert.ok(Math.abs(course.at(-1)!) < 0.05, person);
      // Three metres of slack need more than a metre per second squared to stop in the rest.
      assert.ok(!caught(1).success, person);
    }
  });

  test("a bed throws the body up once for each count, higher until the stated top", () => {
    for (const [person, body] of unlikeHumans.BODIES) {
      const bounce = (count: number) => Flight.bounce<string>({
        bed: world({ x: 0, y: 0, z: 0 }), keep: 0.5, push: 0.6, apex: 1, count, stiffness: { linear: 20000, cubic: 0 }, start: "start", end: "end",
      });
      const course = heights(flown(body, bounce(3)));
      const flights = tops(course).map((y) => y - course[0]!).filter((y) => y > 0.1);
      assert.equal(flights.length, 3, `${person}: ${flights}`);
      // The first push rises by itself; half of that is kept beside the second, and the third stops at the top.
      for (const [i, height] of [0.6, 0.9, 1].entries()) assert.ok(Math.abs(flights[i]! - height) < 0.01, `${person}: ${flights}`);
      assert.ok(!flown(body, bounce(0)).success, person);
    }
  });

  test("a fall on a cord is free until the cord is taut, then slows and comes back up", () => {
    for (const [person, body] of unlikeHumans.BODIES) {
      const tether = (length: number) => Flight.tether<string>({
        anchor: world({ x: 0, y: 40, z: 0 }), length, stiffness: 400, damping: 0.1, start: "start", end: "end",
      });
      const course = heights(flown(body, tether(5), 40));
      const drop = course.map((y) => course[0]! - y);
      for (const i of [30, 60]) assert.ok(Math.abs(drop[i]! - (G * (i / 100) ** 2) / 2) < 1e-3, `${person}: ${drop[i]} m`);
      const lowest = drop.indexOf(Math.max(...drop));
      assert.ok(drop[lowest]! > 5 && lowest < drop.length - 1 && drop.at(-1)! < drop[lowest]! - 0.5, person);
      assert.ok(!flown(body, tether(0), 40).success, person);
    }
  });

  test("a body thrown up by a stated speed comes down on its feet when gravity says", () => {
    const speed = 2;
    for (const [person, body] of unlikeHumans.BODIES) {
      const thrown = (seconds: number) => flown(body, Flight.impact<string>({
        launch: { type: "velocity", velocity: { x: 0, y: speed, z: 0 } }, land: "feet", start: "flight", time: "land", end: "end",
      }), 0, [{ name: "flight", length: seconds, fixed: true }, { name: "land", length: 0.8, fixed: true }]);
      const prepared = thrown((2 * speed) / G);
      const course = heights(prepared);
      assert.ok(Math.abs(Math.max(...course) - course[0]! - speed ** 2 / (2 * G)) < 1e-3, person);
      assert.ok(prepared.success && prepared.value.actions[0]?.exitBase === "standing", person);
      assert.ok((["leftFoot", "rightFoot"] as const).every((part) => prepared.value.contacts.some((c) => c.part === part && c.start >= speed / G)), person);
      assert.ok(!thrown(0.1).success, person);
    }
  });

  test("a leap from a seat takes the push along and lands standing before it", () => {
    for (const body of ["m-average", "f-small"]) {
      const leapt = (name: string, push: IAutoMovieVector3): string[] => playHumanOperand.feature({
        name: `flight-leap-${name}-${body}`, location, performers: [{ subject: "a", body }],
        fitted: (measure) => {
          const { chain, props } = satDown(measure);
          const leap = Flight.leap<string>({ start: "leave", time: "touch", end: "end", seat: { type: "site", entity: "chair", site: "seat" }, push });
          return {
            props,
            composition: chain.play({
              id: "act", location,
              ...humanBasePlay(leap, [
                { name: "leave", length: { type: "operation", operation: leap, end: "touchdown" }, fixed: true },
                { name: "touch", length: 1, fixed: true },
              ]),
            }),
          };
        },
        promises: [
          { type: "travel", point: HIPS, from: actingEvent("leave"), to: actingEvent("end"), along: { x: 0, y: 0, z: 1 }, minimum: 0.3 },
          { type: "contact", part: "seat", open: false, during: actingAt("touch") },
          { type: "end", base: "standing" },
        ],
      }, session);
      assert.deepEqual(leapt("ahead", { x: 0, y: 1.8, z: 1.4 }), [], body);
      // The back of the chair stands in the way.
      assert.notDeepEqual(leapt("into-the-back", { x: 0, y: 0.2, z: -2 }), [], body);
    }
  });
});
