import { AutoMovieArchetypeInsect } from "@automovie/archetypes";
import type { IAutoMovieMotionEntityPlan, IAutoMovieMotionMovementEntity } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { here } from "../../../internal/test/here";
import { AutoMovieMotionInvertebrate } from "./AutoMovieMotionInvertebrate";
import { type IMovementModel, movementModel, playMovement, playMovementRig } from "../../../internal/test/motions/entity/playMovement";
import { strideFootfalls } from "../../../internal/test/motions/entity/strideFootfalls";

const location = here();

/**
 * The stock honey bee hovers: its two wing hinges sweep back and forth together,
 * mirrored, within the asked peak-to-peak stroke.
 */
for (const [amplitude, frequency] of [[70, 4], [40, 9]] as const)
  test(`a hover stroke sweeps the stock bee's mirrored wings within ${amplitude} degrees at ${frequency} Hz`, (): void => {
    const bee = movementModel(AutoMovieArchetypeInsect.create({ location }, 1));
    hovers(playMovementRig(hover(bee, amplitude, frequency), bee), amplitude, frequency);
  });

test("a wing stroke past the joint is refused", (): void => {
  const bee = movementModel(AutoMovieArchetypeInsect.create({ location }, 1));
  assert.equal(playMovement(hover(bee, 400, 4), bee).success, false);
});

/** The stock bee on one place in the air, its wings stroking to and fro. */
function hover(bee: IMovementModel, amplitude: number, frequency: number): IAutoMovieMotionMovementEntity {
  return {
    ...AutoMovieMotionInvertebrate.insectWings({
      mode: "hover",
      shoulders: { left: "leftWing", right: "rightWing" },
      mass: 0.0001,
      span: 0.025,
      area: 0.00012,
      amplitude,
      frequency,
    }),
    model: bee.reference,
    course: {
      type: "placement",
      placement: {
        position: { x: 0, y: 1, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
  };
}

function hovers(plan: IAutoMovieMotionEntityPlan, amplitude: number, frequency: number): void {
  // One beat, sampled finely enough to reach both ends of the stroke.
  const left: number[] = [];
  for (let i: number = 0; i <= 64; ++i) {
    const time: number = i / (64 * frequency);
    const { travels } = plan.pose(time);
    const angle: number = travels.leftWing ?? Number.NaN;
    assert.ok(
      Math.abs(angle - (travels.rightWing ?? Number.NaN)) <= 1e-9,
      `the wings are not mirrored at ${time} s`,
    );
    left.push(angle);
  }
  const swept: number = Math.max(...left) - Math.min(...left);
  assert.ok(swept > amplitude / 2, `the wings sweep only ${swept} degrees`);
  assert.ok(
    swept <= amplitude + 1e-9,
    `the wings sweep ${swept} degrees, past ${amplitude}`,
  );
  for (const time of [0.01, 0.03, 0.05])
    assert.ok(Math.abs((plan.pose(time).travels.leftWing ?? Number.NaN) - plan.pose(time + 1 / frequency).travels.leftWing!) <= 1e-6, "the beat does not repeat");
}

/** The left and the right foot of one body pair. */
function pair(name: string) {
  return { left: `${name}Left`, right: `${name}Right` };
}

/** An insect tripod stride alternates two sets of three feet half a stride apart. */
test("insectTripod lands the outer feet of one side with the middle one of the other, half a stride before the rest", (): void => {
  for (const frequency of [2, 8])
    assert.deepEqual(
      strideFootfalls(AutoMovieMotionInvertebrate.insectTripod({
        start: 0, end: 2, frequency, pairs: [pair("front"), pair("middle"), pair("hind")],
      })),
      {
        period: 1 / frequency,
        feet: {
          frontLeft: [0, 0.5], middleRight: [0, 0.5], hindLeft: [0, 0.5],
          frontRight: [0.5, 0.5], middleLeft: [0.5, 0.5], hindRight: [0.5, 0.5],
        },
      },
    );
  // One foot cannot stand for two.
  assert.equal(playMovement(AutoMovieMotionInvertebrate.insectTripod({
    start: 0, end: 2, frequency: 2, pairs: [pair("front"), pair("front"), pair("hind")],
  })).success, false);
});

/** A spider tetrapod stride lands the alternate four feet half a stride apart. */
test("spiderTetrapod lands every other foot around the body half a stride before the rest", (): void => {
  for (const frequency of [1.5, 4])
    assert.deepEqual(
      strideFootfalls(AutoMovieMotionInvertebrate.spiderTetrapod({
        start: 0, end: 2, frequency, pairs: [pair("first"), pair("second"), pair("third"), pair("fourth")],
      })),
      {
        period: Math.round(1e9 / frequency) / 1e9,
        feet: {
          firstRight: [0, 0.5], secondLeft: [0, 0.5], thirdRight: [0, 0.5], fourthLeft: [0, 0.5],
          firstLeft: [0.5, 0.5], secondRight: [0.5, 0.5], thirdLeft: [0.5, 0.5], fourthRight: [0.5, 0.5],
        },
      },
    );
  assert.equal(playMovement(AutoMovieMotionInvertebrate.spiderTetrapod({
    start: 0, end: 2, frequency: -1, pairs: [pair("first"), pair("second"), pair("third"), pair("fourth")],
  })).success, false);
});

/** Bodies with other numbers of legs take turns between two sets of feet as well. */
test("alternating lands neighbours and partners half a stride apart for any number of pairs", (): void => {
  for (const [count, frequency] of [[1, 2], [2, 5], [5, 2.5]] as const) {
    const pairs = Array.from({ length: count }, (_, i) => pair(`p${i}`));
    const { feet, period } = strideFootfalls(AutoMovieMotionInvertebrate.alternating({ start: 0, end: 2, frequency, pairs }));
    assert.equal(period, 1 / frequency);
    assert.equal(Object.keys(feet).length, 2 * count);
    for (let i: number = 0; i < count; ++i)
      for (const [side, own] of [["Left", 0], ["Right", 1]] as const) {
        const [lands, bears] = feet[`p${i}${side}`]!;
        const next = feet[`p${i + 1}${side}`];
        assert.equal(bears, 0.5);
        assert.ok(Math.abs(Math.abs(lands - feet[`p${i}${own === 0 ? "Right" : "Left"}`]![0]) - 0.5) <= 1e-9, `pair ${i}`);
        if (next !== undefined) assert.ok(Math.abs(Math.abs(lands - next[0]) - 0.5) <= 1e-9, `${side} ${i} and ${i + 1}`);
      }
  }
  assert.equal(playMovement(AutoMovieMotionInvertebrate.alternating({ start: 0, end: 2, frequency: 2, pairs: [pair("one"), pair("one")] })).success, false);
});

/** A myriapod follows its head along the path with a travelling leg wave. */
test("myriapodTravel draws every segment after its head at its own distance, its legs in a wave", (): void => {
  const crawled = (count: number, length: number, gap: number, rate: number = 2): AutoMovieMotionInvertebrate.IMyriapodTravel => ({
    path: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 9 }], join: "straight" },
    run: { from: 4, to: 9, start: 0, rate, acceleration: 1, jerk: 1 },
    segments: Array.from({ length: count }, (_, i) => ({
      id: `body-${i + 1}`, length, gap, pairs: [{ left: `left${i + 1}`, right: `right${i + 1}` }],
    })),
    stride: { start: 0, end: 2.5, frequency: 4, duty: 0.6, lag: 0.2 },
  });
  for (const [count, length, gap] of [[2, 0.4, 0], [4, 0.25, 0.05]] as const) {
    const movement = AutoMovieMotionInvertebrate.myriapodTravel(crawled(count, length, gap));
    const moved = playMovement(movement);
    if (!moved.success) assert.fail(JSON.stringify(moved.errors));
    // The one body names its segments, each placed by its leading point.
    const [body] = moved.value.bodies;
    const segment = (i: number, time: number): number => body!.frame("link", `body-${i + 1}`, time)!.position.z;
    assert.ok(segment(0, 2) - segment(0, 0) > 0.5, "the head does not go on");
    for (const time of [0, 1, 2])
      for (let i: number = 1; i < count; ++i) {
        const behind: number = segment(i - 1, time) - segment(i, time);
        assert.ok(Math.abs(behind - length - gap) <= 1e-6, `segment ${i + 1} is ${behind} m behind at ${time} s`);
      }
    // The hindmost left foot lands first, and each pair ahead a lag later.
    const { feet, period } = strideFootfalls(movement);
    assert.equal(period, 0.25);
    for (let i: number = 0; i < count; ++i) {
      const wave: number = (count - 1 - i) * 0.2;
      assert.ok(Math.abs(feet[`left${i + 1}`]![0] - wave) <= 1e-6 && Math.abs(feet[`right${i + 1}`]![0] - (wave + 0.5) % 1) <= 1e-6, `pair ${i + 1}`);
    }
  }
  assert.equal(playMovement(AutoMovieMotionInvertebrate.myriapodTravel(crawled(2, -0.4, 0))).success, false);
});

/** A worm undulates laterally in XZ along its authored body-wave chain. */
test("wormUndulation winds the chain to one side and half a period later to the other", (): void => {
  const worm = (length: number, frequency: number) => AutoMovieMotionInvertebrate.wormUndulation({
    links: [length, length, length], wavelength: 3 * length, frequency, winding: 30,
  });
  const widest = ([0.2, 0.4] as const).map((length) => {
    const moved = playMovement(worm(length, 1));
    if (!moved.success) assert.fail(JSON.stringify(moved.errors));
    const { bodies } = moved.value;
    assert.equal(bodies.length, 3);
    const x = (time: number): number => bodies[2]!.pose(time).root.position.x;
    for (const time of [0.1, 0.3, 0.45]) {
      assert.ok(Math.abs(x(time) + x(time + 0.5)) <= 1e-6, `${time} s is not mirrored`);
      assert.ok(Math.abs(bodies[2]!.pose(time).root.position.y - bodies[2]!.pose(0).root.position.y) <= 1e-9, "it leaves the ground");
    }
    return Math.max(...Array.from({ length: 41 }, (_, i) => Math.abs(x(i / 40))));
  });
  // A worm twice as long winds twice as wide.
  assert.ok(widest[0]! > 0.01 && Math.abs(widest[1]! / widest[0]! - 2) <= 1e-6, `${widest}`);
  assert.equal(playMovement(worm(-0.2, 1)).success, false);
});
