import {
  AutoMovieEnginePhysicalPlayback,
  AutoMovieEnginePhysicalRotationVector,
  AutoMovieEnginePhysicsCache,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMoviePhysicalPlayback,
  IAutoMoviePhysicalSegmentState,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * Between cached frames a segment follows the cubic its stored velocities give
 * (`AutoMovieEnginePhysicsCache.at`, `AutoMovieEnginePhysicalPlayback.at`): its
 * path bends where the motion bends, not only at frames, and it falls back to
 * the chord only where the velocities cannot describe the interval.
 *
 * Fixture: a 10 Hz cache over 0.5 s of one body, `ball`, whose root falls under
 * gravity from a launch while it turns by two constant, non-commuting
 * rotations, `exp(w1 t) exp(w2 t) q0`, every frame storing the exact pose and
 * velocities; a second body, `prop`, holds one record throughout.
 *
 * Scenarios:
 *
 * 1. At mid-interval the position equals the parabola and its velocity the
 *    parabola's (the chord misses by `g h^2 / 8`), and the rotation's error is
 *    under a twentieth of the shortest arc's.
 * 2. A contact episode of the root over an interval, or an impulse at an
 *    interval's start, reads that interval as the chord: linear position and
 *    shortest arc.
 * 3. The held prop reads its stored bits between frames.
 * 4. The playback archive stores the held prop's record once and reads every seek
 *    as the cache does, bit for bit.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the cubic, contact and impulse fallbacks, held record, and archive seek behavior.
 * @evidence contracts/development/testing.md#behavioral-verification Supplies two synthetic segment histories to the cache, reads them at non-frame times, then encodes and decodes the same histories through physical playback.
 * @evidence contracts/development/testing.md#independent-expectations The analytic parabola and composed spin give a pose and velocity reference, and the endpoint midpoint gives the fallback reference. The held record preserves signed zero, and its six-frame run occupies one archive record. The producer cache supplies the replay reference.
 */
export async function test_engine_physics_cache_cubic_interpolation(): Promise<void> {
  const rate: number = 10;
  const duration: number = 0.5;
  const cache: AutoMovieEnginePhysicsCache = new AutoMovieEnginePhysicsCache(
    `sha256:${"b".repeat(64)}`,
    rate,
    duration,
  );
  const held: IAutoMoviePhysicalSegmentState = {
    position: { x: 2, y: 0.25, z: -1 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      30,
    ),
    velocity: { x: 0, y: 0, z: -0 },
    angularVelocity: { x: 0, y: 0, z: 0 },
  };
  for (let frame: number = 0; frame <= duration * rate; frame++)
    cache.frames.push({
      time: frame / rate,
      bodies: {
        ball: { root: truth(frame / rate) },
        prop: { root: structuredClone(held) },
      },
    });
  for (const body of ["ball", "prop"])
    cache.ownership.push({ body, bone: "root", time: 0, kind: "dynamic" });

  // 1.
  const t: number = 0.15;
  const cubic: IAutoMoviePhysicalSegmentState = cache.at(t).bodies.ball!.root!;
  const exact: IAutoMoviePhysicalSegmentState = truth(t);
  const chord: IAutoMoviePhysicalSegmentState = midpoint(truth(0.1), truth(0.2));
  TestValidator.predicate(
    "the position and velocity follow the parabola",
    distance(cubic.position, exact.position) < 1e-12 &&
      distance(cubic.velocity, exact.velocity) < 1e-12 &&
      Math.abs(distance(chord.position, exact.position) - (9.81 * 0.01) / 8) <
        1e-12,
  );
  TestValidator.predicate(
    "the rotation follows the composed spin far closer than the arc",
    angle(cubic.rotation, exact.rotation) <
      angle(chord.rotation, exact.rotation) / 20,
  );

  // 2.
  cache.contacts.push(receipt(0.2, 0.3));
  cache.impulses.push({ body: "ball", time: 0.3 });
  for (const [label, seconds, from] of [
    ["a contact episode", 0.25, 0.2],
    ["an impulse at the interval's start", 0.35, 0.3],
  ] as const) {
    const read: IAutoMoviePhysicalSegmentState =
      cache.at(seconds).bodies.ball!.root!;
    const expected: IAutoMoviePhysicalSegmentState = midpoint(
      cache.frames[Math.round(from * rate)]!.bodies.ball!.root!,
      cache.frames[Math.round(from * rate) + 1]!.bodies.ball!.root!,
    );
    TestValidator.predicate(
      `${label} reads the chord`,
      distance(read.position, expected.position) < 1e-12 &&
        angle(read.rotation, expected.rotation) < 1e-12,
    );
  }

  // 3.
  const prop: IAutoMoviePhysicalSegmentState =
    cache.at(0.37).bodies.prop!.root!;
  TestValidator.predicate(
    "a held record reads its own bits",
    Object.is(prop.velocity.z, -0) &&
      JSON.stringify(prop) === JSON.stringify(held),
  );

  // 4.
  const budget: AutoMovieEnginePhysicalPlayback.IDecodeBudget = {
    maximumBytes: 1 << 16,
    maximumFrames: duration * rate + 1,
    maximumSegments: 2,
  };
  const bytes: Uint8Array = await AutoMovieEnginePhysicalPlayback.encode(
    cache,
    budget.maximumBytes,
  );
  const playback: IAutoMoviePhysicalPlayback =
    await AutoMovieEnginePhysicalPlayback.decode(bytes, cache.identity, budget);
  const seeks: number[] = [0.5, 0.15, 0, 0.25, 0.37, 0.35, 0.1];
  TestValidator.equals(
    "the archive holds the prop once and reads as the cache",
    {
      records: (
        await AutoMovieEnginePhysicalPlayback.decodeResult(
          bytes,
          cache.identity,
          budget,
        )
      ).header.held,
      seeks: seeks.map((s: number): string => JSON.stringify(playback.at(s))),
    },
    {
      records: [{ segment: 1, from: 0, to: 5 }],
      seeks: seeks.map((s: number): string => JSON.stringify(cache.at(s))),
    },
  );
}

/** Gravity, metres per second squared. */
const G: IAutoMovieVector3 = { x: 0, y: -9.81, z: 0 };

/** The ball's two constant spins, radians per second, world frame. */
const W1: IAutoMovieVector3 = { x: 0, y: 0, z: 9 };
const W2: IAutoMovieVector3 = { x: 7, y: 2, z: 0 };

/** The ball's exact state at film seconds. */
function truth(t: number): IAutoMoviePhysicalSegmentState {
  const first: IAutoMovieQuaternion = AutoMovieEnginePhysicalRotationVector.exp(
    AutoMovieEngineVector3.scale(W1, t),
  );
  const second: IAutoMovieQuaternion =
    AutoMovieEnginePhysicalRotationVector.exp(
      AutoMovieEngineVector3.scale(W2, t),
    );
  return {
    position: {
      x: 0.4 * t,
      y: 1 + 3 * t + 0.5 * G.y * t * t,
      z: -0.2 * t,
    },
    rotation: AutoMovieEngineQuaternion.multiply(
      first,
      AutoMovieEngineQuaternion.multiply(second, Q0),
    ),
    velocity: { x: 0.4, y: 3 + G.y * t, z: -0.2 },
    // d/dt [exp(w1 t) exp(w2 t)] q0 has world angular velocity
    // w1 + R(exp(w1 t)) w2.
    angularVelocity: AutoMovieEngineVector3.add(
      W1,
      AutoMovieEngineQuaternion.rotateVector(first, W2),
    ),
  };
}

/** The ball's starting attitude. */
const Q0: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({
  x: 1,
  y: 0,
  z: 0,
})(20);

/** The midpoint of the chord: linear position and shortest-arc rotation. */
function midpoint(
  a: IAutoMoviePhysicalSegmentState,
  b: IAutoMoviePhysicalSegmentState,
): IAutoMoviePhysicalSegmentState {
  return {
    position: AutoMovieEngineVector3.add(
      a.position,
      AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(b.position, a.position),
        0.5,
      ),
    ),
    rotation: AutoMovieEngineQuaternion.prepareSlerp(a.rotation, b.rotation)(
      0.5,
    ),
    velocity: a.velocity,
    angularVelocity: a.angularVelocity,
  };
}

/** A solver receipt of the ball's root on the floor over film seconds. */
function receipt(
  start: number,
  end: number,
): AutoMovieEnginePhysicsCache["contacts"][number] {
  return {
    id: "contact:ball-floor",
    source: "solver",
    start,
    end,
    a: { body: "ball", bone: "root", shape: "surface", material: "solid" },
    b: { body: "floor", bone: "floor", shape: "floor", material: "floor" },
    point: { x: 0, y: 0, z: 0 },
    normal: { x: 0, y: 1, z: 0 },
    impulse: 0,
    separation: 0,
    compression: 0,
    samples: [],
  };
}

/** The distance between two points. */
function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return AutoMovieEngineVector3.length(AutoMovieEngineVector3.subtract(a, b));
}

/** The angle between two rotations, radians. */
function angle(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
  return AutoMovieEngineQuaternion.angle(a, b);
}
