import type { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieRigidTransform,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieStaging,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";

/**
 * Compile a staging, assert what every one must show, and print its real-time ratio.
 *
 * - The compiler finds nothing that is not as declared.
 * - Every body has the same state to the last bit in forward, reverse and shuffled order. The
 *   seconds are every picture, the end and every declared moment.
 * - The ratio is printed and not asserted, because wall time on a shared runner is noisy.
 *
 * @param label What it shows, for the messages.
 */
export function sdkPlay(
  label: string,
  compiler: AutoMovieCompiler,
  staging: IAutoMovieStaging,
): sdkPlay.IPlayed {
  const started: number = performance.now();
  const compiled = compiler.staging.compile({ staging });
  if (!compiled.success)
    assert.fail(`${label}: ${JSON.stringify(compiled.errors)}`);
  const { motion } = compiled.value;
  const reader = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  if (!reader.success)
    assert.fail(`${label}: ${JSON.stringify(reader.errors)}`);
  const prepared: number = performance.now() - started;
  const { start, end } = motion.interval;
  assert.equal(start, 0, label);
  assert.ok(end > 0, label);

  const times: Set<number> = new Set([end]);
  for (let i: number = 0; i / RATE < end; ++i) times.add(i / RATE);
  for (const { second } of motion.instants)
    if (second !== null && second >= 0 && second <= end) times.add(second);
  const seconds: readonly number[] = [...times].sort((a, b) => a - b);
  // A fixed permutation: each index swaps with one a multiplicative step away.
  const shuffled: number[] = [...seconds];
  for (let i: number = shuffled.length - 1; i > 0; --i) {
    const j: number = (i * 7919) % (i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
  }

  const read = (
    order: readonly number[],
  ): ReadonlyMap<number, IAutoMovieStagedSample> =>
    new Map(order.map((second) => [second, reader.value.read({ second })]));
  const before: number = performance.now();
  const forward: ReadonlyMap<number, IAutoMovieStagedSample> = read(seconds);
  const sampled: number = performance.now() - before;
  const others = [read([...seconds].reverse()), read(shuffled)];
  assert.deepEqual(
    seconds.filter((second) =>
      others.some((other) => !same(forward.get(second)!, other.get(second)!)),
    ),
    [],
    `${label}: reverse and shuffled reads return the forward states`,
  );
  console.log(
    `${label}: prepare ${prepared.toFixed(0)} ms, ${seconds.length} readings of ${motion.bodies.length} bodies ${sampled.toFixed(0)} ms, staging ${end.toFixed(2)} s, real-time ratio ${((prepared + sampled) / 1000 / end).toFixed(3)}`,
  );

  return {
    motion,
    read: (second, side) =>
      reader.value.read(side === undefined ? { second } : { second, side }),
    second: (id) => {
      const found = motion.instants.find(
        ({ statement }) => statement.path.join("/") === id,
      );
      assert.ok(typeof found?.second === "number", `${label}: ${id} never came`);
      return found.second;
    },
    place: (body, part, second) => {
      const index: number = motion.bodies.findIndex(({ id }) => id === body);
      const rig = motion.bodies[index]?.rig;
      assert.ok(rig, `${label}: there is no ${body}`);
      const site = rig.rig.sites?.find(({ id }) => id === part)?.on;
      assert.ok(site?.type !== "loose", `${part} is on a loose part`);
      const link: number = part === null
        ? 0
        : rig.links.findIndex(({ id }) => id === (site?.id ?? part));
      const state = reader.value.read({ second }).bodies[index]!;
      assert.ok(
        link >= 0 && state.type === "present",
        `${label}: ${body} has no ${part} at ${second} s`,
      );
      const [x, y, z, qx, qy, qz, qw] = state.frames.subarray(
        link * 7,
        link * 7 + 7,
      );
      const frame: IAutoMovieRigidTransform = {
        position: { x: x!, y: y!, z: z! },
        rotation: { x: qx!, y: qy!, z: qz!, w: qw! },
      };
      return site === undefined
        ? frame
        : AutoMovieGeometryRigidTransform.prepareCompose(frame)(site.frame);
    },
  };
}
/** What is read of a staging. */
export declare namespace sdkPlay {
  /** A staging that plays. */
  export interface IPlayed {
    readonly motion: IAutoMovieStagedMotion;

    /** Every body at a second. Without a side, as it goes on from there. */
    read(second: number, side?: AutoMovieCompilerSide): IAutoMovieStagedSample;

    /** The second of a declared moment, such as `walks/land1`. */
    second(id: string): number;

    /** The frame of a site or a link of a body in the world. `null` names its root. */
    place(
      body: string,
      part: string | null,
      second: number,
    ): IAutoMovieRigidTransform;
  }
}

/** Pictures per second at which a staging is read. */
const RATE: number = 30;

/** Whether both samples hold the same numbers to the last bit. */
function same(a: IAutoMovieStagedSample, b: IAutoMovieStagedSample): boolean {
  return a.bodies.length === b.bodies.length && a.bodies.every((
    one,
    index,
  ): boolean => {
    const other = b.bodies[index]!;
    if (one.type !== "present" || other.type !== "present")
      return one.type === other.type;
    const pairs: readonly (readonly [ArrayLike<number>, ArrayLike<number>])[] = [
      [one.frames, other.frames], [one.values, other.values],
      ...one.loose.map((
        points,
        part,
      ): readonly [ArrayLike<number>, ArrayLike<number>] => [points, other.loose[part]!]),
    ];
    return pairs.every(([left, right]): boolean =>
      left.length === right.length && Array.from(left).every((value, at) => Object.is(value, right[at])));
  });
}
