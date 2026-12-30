import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { REACHER_HEIGHT } from "../../../internal/test/staging/REACHER_HEIGHT";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertJoined } from "../../../internal/test/staging/assertJoined";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { assertRootBearing } from "../../../internal/test/staging/assertRootBearing";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { onPart } from "../../../internal/statement/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { playActs } from "../../../internal/test/staging/playActs";
import { velocityAt } from "../../../internal/test/staging/velocityAt";
import { worldAt } from "../../../internal/test/staging/worldAt";
import { AutoMovieMotionJuggling } from "./AutoMovieMotionJuggling";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";

useStageCompiler();

const STILL = { x: 0, y: 0, z: 0, w: 1 };
const OPEN: IAutoMovieDirections = { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } };
const ballTop = { type: "offset" as const, from: onPart("ball", "top"), by: { position: { x: 0, y: 0.02, z: 0 }, rotation: STILL } };

// Both bars of an arm rise and fall by 40 degrees, so its tip is as high as the joint that lifts it.
const place = (x: number): IAutoMovieVector3 => ({ x, y: REACHER_HEIGHT, z: AutoMovieGeometryMath.cos((40 * Math.PI) / 180) });
const holds = (arm: string) => ({ a: onPart(arm, "tip"), b: ballTop, hold: OPEN, lead: 1 });
const catches = (arm: string) => ({ ...holds(arm), begin: { over: 0 } });
const stays = (arm: string, x: number) => ({ end: onPart(arm, "tip"), target: worldAt(place(x)), share: 0, until: 1, sets: null });

describe("Things that are thrown and caught", (): void => {
  test("a thing flies from end to end and back in every pass, as high as its time in the air asks for", (): void => {
    const play = (cut?: number) => playActs({
      seconds: 3.3,
      bodies: [
        placeReacher({ id: "one", length: 0.5, at: { x: 0.3, y: 0, z: 0 } }), placeReacher({ id: "other", length: 0.5, at: { x: -0.3, y: 0, z: 0 } }),
        placeBox({ id: "ball", half: { x: 0.03, y: 0.03, z: 0.03 }, mass: 0.1, at: { ...place(0.3), y: REACHER_HEIGHT - 0.05 } }),
      ],
      statements: [AutoMovieMotionJuggling.juggle({
        id: "juggles", from: STAGE_START, ...(cut === undefined ? {} : { until: { ...STAGE_START, offset: cut } }), prepares: 0.4, lasts: 0.3, stance: UNSTATED, before: [holds("one")], after: [catches("one")],
        pattern: {
          places: [stays("one", 0.3), stays("other", -0.3)], period: { least: 1.2, most: 1.2 }, count: 2,
          touches: [{ ...catches("one"), from: 0, to: 0.25, sets: null }, { ...catches("other"), from: 0.5, to: 0.75, sets: null }],
        },
      })],
    });
    const played = play();
    for (const [name, second] of [["thrown", 0.4], ["caught", 2.8], ["end", 3.1]] as const) assertNear(played.second(`juggles/${name}`), second, name);
    const ball = (second: number): IAutoMovieVector3 => played.frame("ball", "top", second).position;
    const heldAt = (x: number): IAutoMovieVector3 => ({ ...place(x), y: REACHER_HEIGHT - 0.02 });
    const ballIndex = played.motion.bodies.findIndex(({ id }) => id === "ball");
    const approach = (expected: number): string => {
      const start = played.motion.relations.find(({ interval }) => Math.abs(interval.start - expected) < 0.001)?.interval.start ?? expected;
      const samples = [start - 0.15, start - 0.001, start].flatMap((second) =>
        (["left", "right"] as const).map((side) => {
          const sample = played.reader.read({ second, side, rates: true });
          const body = sample.bodies[ballIndex];
          return [second, side, played.pose("ball", sample)("top").position.x, body?.type === "present" ? body.velocities?.[0] : null, Array.from(sample.relations)];
        }),
      );
      return `approach [s, side, m, m/s, contacts] ${JSON.stringify(samples)}`;
    };
    for (const second of [0, 0.2, 2.9, 3.05]) assertNear(distanceOf(ball(second), heldAt(0.3)), 0, `it is held at ${second}`);
    // Weight alone: a flight of 0.3 s between equal heights rises by g t² / 8.
    const rise: number = (9.81 * (0.3 * 0.3)) / 8;
    for (const begin of [0.4, 1.6]) {
      for (const [later, x] of [[0.1, 0.3], [0.3, 0.3], [0.6, -0.3], [0.8, -0.3]] as const) assertNear(distanceOf(ball(begin + later), heldAt(x)), 0, `it is held at ${begin + later}`);
      for (const later of [0.45, 1.05]) assertNear(distanceOf(ball(begin + later), { ...place(0), y: REACHER_HEIGHT - 0.02 + rise }), 0, () => `it flies at ${begin + later} by ${JSON.stringify(ball(begin + later))}, ${approach(begin + later + 0.15)}`, 0.003);
    }
    // Each release and catch belongs to a particular tip and to the top of this ball.
    const contactAt = (arm: string, expected: number): number => {
      const matching = played.motion.relations.flatMap(({ a, b, interval }, index) => {
        if (a.type !== "fixed" || b.type !== "fixed" || b.body !== ballIndex) return [];
        const holder = played.motion.bodies[a.body];
        if (holder?.id !== arm || Math.abs(interval.start - expected) >= 0.001) return [];
        assert.equal(holder.rig.sites[a.site]?.id, "tip");
        assert.equal(played.motion.bodies[ballIndex]!.rig.sites[b.site]?.id, "top");
        assertNear(interval.end, expected + 0.3, `${arm} releases`);
        return [index];
      });
      assert.equal(matching.length, 1, `${arm} takes the ball at ${expected}`);
      return matching[0]!;
    };
    const catchTimes = [1, 1.6, 2.2, 2.8];
    for (const [index, expected] of catchTimes.entries()) {
      const x = index % 2 === 0 ? -0.3 : 0.3;
      const release = contactAt(index % 2 === 0 ? "one" : "other", expected - 0.6);
      const contact = contactAt(index % 2 === 0 ? "other" : "one", expected);
      const { end } = played.motion.relations[release]!.interval;
      const { start } = played.motion.relations[contact]!.interval;
      for (const side of ["left", "right"] as const) {
        const departure = played.reader.read({ second: end, side, rates: true });
        assert.equal(departure.relations.includes(release), side === "left");
        assertNear(distanceOf(played.pose("ball", departure)("top").position, heldAt(-x)), 0, `release at ${end} from the ${side}`);
        const thrown = departure.bodies[ballIndex];
        assert.ok(thrown?.type === "present" && thrown.velocities);
        // Equal heights require a vertical launch speed of g times half the flight time.
        assertNear(thrown.velocities[0]!, side === "left" ? 0 : Math.sign(x) * 2, `release x at ${end} from the ${side}`);
        assertNear(thrown.velocities[1]!, side === "left" ? 0 : 9.81 * 0.15, `release y at ${end} from the ${side}`);
        assertNear(thrown.velocities[2]!, 0, `release z at ${end} from the ${side}`);
        const sample = played.reader.read({ second: start, side, rates: true });
        assert.equal(sample.relations.includes(contact), side === "right");
        const top = played.pose("ball", sample)("top").position;
        assertNear(distanceOf(top, heldAt(x)), 0, `catch at ${start} from the ${side}`);
        const body = sample.bodies[ballIndex];
        assert.ok(body?.type === "present" && body.velocities);
        assertNear(body.velocities[1]!, side === "left" ? -9.81 * 0.15 : 0, `catch y at ${start} from the ${side}`);
        assertNear(body.velocities[2]!, 0, `catch z at ${start} from the ${side}`);
        // The ball crosses 0.6 m in 0.3 s without horizontal force. The instant catch stops it.
        assertNear(body.velocities[0]!, side === "left" ? Math.sign(x) * 2 : 0, () => `horizontal speed at ${start} from the ${side}, ${approach(start)}`);
      }
    }
    assertJoined(played, "ball", [null, "top"], ["juggles/thrown", "juggles/caught", "juggles/end"]);

    // Cancel during the second pass, after a throw but before the other hand takes the ball.
    const at = 2.1;
    const cut = play(at);
    assertNear(cut.second("juggles/caught"), 2.8, "the planned catch remains addressable");
    assertNear(cut.second("juggles/end"), 3.1, "the planned end remains addressable");
    const index = cut.motion.bodies.findIndex(({ id }) => id === "ball");
    assert.ok(cut.motion.relations.every(({ interval }) => interval.end <= at));
    const left = cut.frame("ball", null, at, "left").position;
    const incoming = velocityAt(cut, "ball", null, at, "left");
    assert.ok(distanceOf(incoming, { x: 0, y: 0, z: 0 }) > 0.1, "the cut occurs in flight");
    for (const side of ["left", "right"] as const) {
      const sample = cut.reader.read({ second: at, side, rates: true });
      const ball = sample.bodies[index];
      assert.ok(ball?.type === "present" && ball.velocities);
      assertNear(distanceOf(cut.pose("ball", sample)(null).position, left), 0, "ball at cut " + side);
      assertNear(distanceOf(velocityAt(cut, "ball", null, at, side), incoming), 0, "continuous flight " + side);
      for (const [axis, name] of (["x", "y", "z"] as const).entries())
        assertNear(ball.velocities[axis]!, incoming[name], "ball velocity " + side + " " + name);
    }
    assertNear(velocityAt(cut, "ball", null, 2.3, "right").y, incoming.y - 9.81 * 0.2, "the cancelled catch gives no impulse");
  });

  test("one end takes two things together and lets only one run out its speed", (): void => {
    const pair = [{ id: "stop", x: -0.06, over: 0 }, { id: "ease", x: 0.06, over: 0.1 }] as const;
    const joins = pair.map(({ id, x, over }) => ({
      a: { type: "offset" as const, from: onPart("one", "tip"), by: { position: { x, y: 0, z: 0 }, rotation: STILL } },
      b: { ...ballTop, from: onPart(id, "top") }, hold: OPEN, lead: 1, begin: { over },
    }));
    const played = playActs({
      seconds: 1.6,
      bodies: [
        placeReacher({ id: "one", length: 0.5, at: { x: 0, y: 0, z: 0 } }),
        ...pair.map(({ id, x }) => placeBox({ id, half: { x: 0.03, y: 0.03, z: 0.03 }, mass: 0.1, at: { ...place(x), y: REACHER_HEIGHT - 0.05 } })),
      ],
      statements: [AutoMovieMotionJuggling.juggle({
        id: "pair", from: STAGE_START, prepares: 0.4, lasts: 0.3, stance: UNSTATED,
        before: joins.map(({ begin: _, ...hold }) => hold), after: joins,
        pattern: {
          places: [stays("one", 0)], period: { least: 0.8, most: 0.8 }, count: 1,
          touches: joins.map((join) => ({ ...join, from: 0, to: 0.5, sets: null })),
        },
      })],
    });
    const caught = played.second("pair/caught");
    assertNear(caught, 1.2, "both catches follow a 0.4 s flight");
    for (const { id, x, over } of pair) {
      const index = played.motion.bodies.findIndex((body) => body.id === id);
      const vertical = (second: number, side: "left" | "right"): number => {
        const body = played.reader.read({ second, side, rates: true }).bodies[index];
        assert.ok(body?.type === "present" && body.velocities);
        return body.velocities[1]!;
      };
      const incoming = -9.81 * 0.2;
      assertNear(vertical(caught, "left"), incoming, `${id} arrives`);
      assertNear(vertical(caught, "right"), over === 0 ? 0 : incoming, `${id} starts its hold`);
      assertNear(vertical(caught + over, "right"), 0, `${id} settles`);
      assertNear(distanceOf(played.frame(id, "top", caught + over).position, { ...place(x), y: REACHER_HEIGHT - 0.02 }), 0, `${id} is held`);
      assertJoined(played, id, [null, "top"], ["pair/caught", "pair/end"]);
    }
  });

  test("covers after: [], lasts: null, stated stance, and ends of two bodies", (): void => {
    const played = playActs({
      seconds: 3,
      bodies: [
        placeReacher({ id: "one", length: 0.5, at: { x: 0.3, y: 0, z: 0 } }),
        placeReacher({ id: "other", length: 0.5, at: { x: -0.3, y: 0, z: 0 } }),
        placeBox({ id: "ball", half: { x: 0.03, y: 0.03, z: 0.03 }, mass: 0.1, at: { ...place(0.3), y: REACHER_HEIGHT - 0.05 } }),
      ],
      statements: [AutoMovieMotionJuggling.juggle({
        id: "juggles", from: STAGE_START, prepares: 0.3, lasts: null,
        stance: { ...UNSTATED, bearings: [{ type: "stays", end: onPart("one"), on: worldAt({ x: 0.3, y: 0, z: 0 }) }] },
        before: [holds("one")], after: [],
        pattern: {
          places: [stays("one", 0.3), stays("other", -0.3)], period: { least: 1.2, most: 1.2 }, count: 2,
          touches: [{ ...catches("one"), from: 0, to: 0.25, sets: null }, { ...catches("other"), from: 0.5, to: 0.75, sets: null }],
        },
      })],
    });
    assertRootBearing(played, "juggles", "one", 0.3);
    assertNear(played.second("juggles/thrown"), 0.3, "thrown");
    assertNear(played.second("juggles/caught"), 2.7, "caught");
    // Both distinct bodies catch and hold the ball during the pattern; after `caught`, `after: []` leaves the ball free.
    assertNear(distanceOf(played.frame("one", "tip", 0.4).position, played.frame("ball", "top", 0.4).position), 0.02, "first body holds");
    assertNear(distanceOf(played.frame("other", "tip", 1).position, played.frame("ball", "top", 1).position), 0.02, "second body catches");
    assert.ok(played.frame("ball", "top", 2.95).position.y < REACHER_HEIGHT - 0.1, "after: [] lets ball fall after caught");
  });
});
