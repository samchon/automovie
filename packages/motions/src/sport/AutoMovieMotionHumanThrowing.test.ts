import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionPropLaunch,
  IAutoMovieProficiency,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanThrowing,
} from "../index";

import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { testAffordance } from "../internal/test/motions/testAffordance";

const RADIUS: number = 0.085;

function ball(side: "left" | "right"): IAutoMovieMotionHumanProp {
  return {
    subject: "ball",
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    points: {},
    held: { subject: "a", side, site: "grip" },
    affordances: [
      testAffordance("grip", "handle", { x: 0, y: 0, z: 0 }, undefined, {
        grip: "power",
        aperture: 2 * RADIUS,
      }),
    ],
    shapes: [
      {
        id: "ball",
        kind: "sphere",
        material: "rubber",
        transform: {
          position: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        radius: RADIUS,
      },
    ],
    body: { mass: 0.29, centerOfMass: null, restitution: 0.6 },
  };
}

interface IThrown {
  /** Seconds from the throw's start to its release. */
  release: number;
  /** The release angle above the horizontal, degrees. */
  elevation: number;
  /** The launch's place, world metres. */
  point: IAutoMovieMotionPropLaunch["point"];
}

function perform(
  body: IAutoMovieMotionHumanBody,
  seed: string,
  level: IAutoMovieProficiency.Level,
  dominant: "left" | "right" = "right",
): IThrown {
  const performance: IAutoMovieMotionHumanPerformance.IView =
    new AutoMovieMotionHumanPerformance({
      seed,
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level },
          dominance: { hand: dominant },
        },
      ],
      props: [ball(dominant)],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "throwObject",
        template: AutoMovieMotionHumanThrowing.throwBall,
        params: {
          style: "overarm",
          ball: "ball",
          target: { x: 0, y: body.measure.chestHeight, z: 5 },
        },
      }).node,
    });
  const segment: IAutoMovieMotionHumanSegment = performance
    .segments("a")
    .find((s: IAutoMovieMotionHumanSegment): boolean => s.name === "throwObject")!;
  const launch: IAutoMovieMotionPropLaunch = segment.motion.launches![0]!;
  const { x, y, z } = launch.velocity;
  return {
    release: segment.motion.events.find((e) => e.name === "release")!.time,
    elevation: (Math.atan2(y, Math.hypot(x, z)) * 180) / Math.PI,
    point: launch.point,
  };
}

function spread(values: readonly number[]): number {
  const mean: number = values.reduce((a, b) => a + b, 0) / values.length;
  return Math.sqrt(
    values.reduce((a, b) => a + (b - mean) * (b - mean), 0) / values.length,
  );
}

const SEEDS: readonly string[] = ["s1", "s2", "s3", "s4", "s5", "s6"];

/*
 * The catcher's two-palm reception of the thrown ball, at the second the ball
 * crosses the target's plane, read from the throw's launch.
 */
function reception(
  context: IAutoMovieMotionHumanActionContext<{ target: IAutoMovieVector3 }>,
): IAutoMovieMotionHumanPrepared {
  const source: IAutoMovieMotionHumanPlacedAction = context.action("delivery");
  const launch: IAutoMovieMotionPropLaunch = source.motion.launches[0]!;
  const dx: number = context.params.target.x - launch.point.x;
  const dz: number = context.params.target.z - launch.point.z;
  const { x, z } = launch.velocity;
  return AutoMovieMotionHumanThrowing.catchObject({
    ...context,
    params: {
      partner: "delivery",
      ball: "ball",
      intercept: (dx * x + dz * z) / (x * x + z * z),
    },
  });
}

/*
 * The catcher's give, seconds from contact to secured, at a skill and seed.
 */
function give(
  body: IAutoMovieMotionHumanBody,
  seed: string,
  level: IAutoMovieProficiency.Level,
): number {
  const target: IAutoMovieVector3 = { x: 0, y: body.measure.chestHeight, z: 4 };
  const performance: IAutoMovieMotionHumanPerformance.IView =
    new AutoMovieMotionHumanPerformance({
      seed,
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
        {
          subject: "b",
          body,
          at: { x: 0, y: 0, z: 4.6 },
          yaw: 180,
          proficiency: { type: "level", level },
        },
      ],
      props: [ball("right")],
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({
          name: "throwObject",
          anchor: "delivery",
          template: AutoMovieMotionHumanThrowing.throwBall,
          params: { style: "toss", ball: "ball", target },
        })
        .with(
          AutoMovieMotionHumanChain.subject("b").play({
            name: "catchObject",
            template: reception,
            params: { target },
            catching: { prop: "ball", hands: ["left", "right"] },
          }),
        ).node,
    });
  const caught: IAutoMovieMotionHumanSegment = performance
    .segments("b")
    .find((s: IAutoMovieMotionHumanSegment): boolean => s.name === "catchObject")!;
  const at = (name: string): number =>
    caught.motion.events.find((e) => e.name === name)!.time;
  return at("secured") - at("contact");
}

describe("AutoMovieMotionHumanThrowing", () => {
  test("a styled throw replays its seed and varies by another", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const first: IThrown = perform(body, "s1", "trained");
    assert.deepEqual(perform(body, "s1", "trained"), first, "one seed replays");
    const second: IThrown = perform(body, "s2", "trained");
    assert.ok(
      Math.abs(second.elevation - first.elevation) > 0.1 ||
        Math.abs(second.release - first.release) > 1e-3,
      `another seed throws otherwise: ${JSON.stringify([first, second])}`,
    );
  });

  test("a novice's release angle and time spread wider than an elite's", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const novice: IThrown[] = SEEDS.map((seed) => perform(body, seed, "novice"));
    const elite: IThrown[] = SEEDS.map((seed) => perform(body, seed, "elite"));
    for (const [name, read] of [
      ["elevation", (t: IThrown): number => t.elevation],
      ["release", (t: IThrown): number => t.release],
    ] as const) {
      const wide: number = spread(novice.map(read));
      const narrow: number = spread(elite.map(read));
      assert.ok(wide > narrow, `${name}: novice ${wide} against elite ${narrow}`);
    }
    assert.ok(
      spread(novice.map((t) => t.release)) > 0 &&
        novice.every((t) => t.release > 0),
    );
  });

  test("a catch's give replays its seed, varies by another, and spreads wider for a novice", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const first: number = give(body, "s1", "trained");
    assert.equal(give(body, "s1", "trained"), first, "one seed replays");
    assert.notEqual(give(body, "s2", "trained"), first, "another seed gives otherwise");
    const novice: number = spread(SEEDS.map((seed) => give(body, seed, "novice")));
    const elite: number = spread(SEEDS.map((seed) => give(body, seed, "elite")));
    assert.ok(novice > elite, `give time: novice ${novice} against elite ${elite}`);
  });

  test("an unnamed throwing hand is the performer's dominant hand", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const left: IThrown = perform(body, "s1", "trained", "left");
    const right: IThrown = perform(body, "s1", "trained", "right");
    assert.ok(
      left.point.x > right.point.x,
      `the left hand releases on the body's left (+X): ${left.point.x} against ${right.point.x}`,
    );
    assert.ok(AutoMovieEngineVector3.length(left.point) > 0);
  });
});
