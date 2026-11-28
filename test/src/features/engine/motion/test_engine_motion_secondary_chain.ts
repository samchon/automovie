import {
  AutoMovieEngineMotionSecondary,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieSecondaryChain,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * `AutoMovieEngineMotionSecondary.prepare` gives a dangling chain the exact
 * response of a damped harmonic oscillator to its anchor's acceleration, read
 * as a pure function of time.
 *
 * Scenarios:
 *
 * 1. An anchor on the cubic path `x = c t³` drives a hanging segment with the
 *    linear drive `-6 c t`, which the knots reproduce exactly. The tip matches
 *    the oscillator's textbook solution, worked here independently, at a fine
 *    1/240 s and a coarse 0.37 s knot step alike, so the knot spacing adds no
 *    integration error.
 * 2. Reads at 24 and 60 frames per second agree exactly at their shared seconds,
 *    and a shuffled, repeated read order returns the same poses as a sequential
 *    one.
 * 3. A still anchor holds a horizontal segment, under extra gravity `g`, at its
 *    settled sag `g / ω²` from the first second on. An anchor that starts
 *    accelerating at the first second starts the tip on its carriage, at rest,
 *    rather than already lagging, and once its interval ends mid-acceleration
 *    the tip settles on the carriage where the anchor stopped, within 1 µm
 *    after 11 s at `ζω = π`. An anchor that moves and stops lets the tip settle
 *    within 1 µm of its carriage 6.5 s after the drive ends, where the decay
 *    envelope `e^(-ζω t)` has fallen below 2e-9.
 * 4. An empty interval, a nonpositive frequency, a negative damping ratio and a
 *    zero-length segment are refused.
 */
export function test_engine_motion_secondary_chain(): void {
  // 1. The cubic path's exact response, at two knot steps.
  const c: number = 0.2;
  const length: number = 0.5;
  const frequency: number = 1.5;
  const damping: number = 0.3;
  const omega: number = 2 * Math.PI * frequency;
  for (const step of [1 / 240, 0.37]) {
    const chain: IAutoMovieSecondaryChain.IPrepared = prepared({
      root: { x: 0, y: 0, z: 0 },
      joints: [joint({ x: 0, y: -length, z: 0 }, frequency, damping)],
      anchor: (seconds: number): IAutoMovieTransform =>
        frame({ x: c * seconds ** 3, y: 0, z: 0 }, 0),
      from: 0,
      to: 2,
      step,
    });
    for (const seconds of [0.25, 0.8, 1.3, 1.99]) {
      const lag: number = cubicResponse(c, omega, damping, seconds);
      const norm: number = Math.hypot(lag, length);
      TestValidator.predicate(
        `cubic drive at ${seconds} s with a ${step} s knot step`,
        vclose(
          chain.sample(seconds).segments[0]!.tip,
          {
            x: c * seconds ** 3 + (length * lag) / norm,
            y: (-length * length) / norm,
            z: 0,
          },
          1e-9,
        ),
      );
    }
  }

  // 2. Read rate and order.
  const swinging: IAutoMovieSecondaryChain.IProps = {
    root: { x: 0, y: 0, z: 0 },
    joints: [
      joint({ x: 0, y: -0.2, z: 0 }, 2, 0.4),
      joint({ x: 0.05, y: -0.4, z: 0 }, 1.5, 0.3),
      joint({ x: 0.1, y: -0.6, z: 0.02 }, 1.2, 0.2),
    ],
    anchor: (seconds: number): IAutoMovieTransform =>
      frame(
        {
          x: 0.3 * Math.sin(2 * Math.PI * 0.8 * seconds),
          y: 0.05 * Math.cos(5 * seconds),
          z: 0,
        },
        20 * Math.sin(seconds),
      ),
    from: 0,
    to: 3,
  };
  const chain: IAutoMovieSecondaryChain.IPrepared = prepared(swinging);
  const slow: Map<number, IAutoMovieSecondaryChain.IPose> = new Map();
  for (let frameIndex: number = 0; frameIndex <= 72; ++frameIndex)
    slow.set(frameIndex / 24, chain.sample(frameIndex / 24));
  const fast: IAutoMovieSecondaryChain.IPrepared = prepared(swinging);
  for (let frameIndex: number = 0; frameIndex <= 180; frameIndex += 1) {
    const seconds: number = frameIndex / 60;
    const shared: IAutoMovieSecondaryChain.IPose | undefined =
      slow.get(seconds);
    const read: IAutoMovieSecondaryChain.IPose = fast.sample(seconds);
    if (shared !== undefined)
      TestValidator.predicate(
        `24 and 60 fps agree at ${seconds} s`,
        same(read, shared),
      );
  }
  const order: number[] = [2.9, 0.1, 1.7, 0.1, 3.4, 0.55, 2.9, -0.2];
  const shuffled: IAutoMovieSecondaryChain.IPrepared = prepared(swinging);
  for (const seconds of order)
    TestValidator.predicate(
      `a shuffled read at ${seconds} s matches a fresh one`,
      same(shuffled.sample(seconds), prepared(swinging).sample(seconds)),
    );

  // 3. Settled sag and rest convergence.
  const gravity: number = 9.81;
  const sagOmega: number = 2 * Math.PI * 2;
  const sag: number = gravity / (sagOmega * sagOmega);
  const held: IAutoMovieSecondaryChain.IPrepared = prepared({
    root: { x: 0, y: 1, z: 0 },
    joints: [{ ...joint({ x: 0.4, y: 1, z: 0 }, 2, 0.5), gravity }],
    anchor: (): IAutoMovieTransform => frame({ x: 0, y: 0, z: 0 }, 0),
    from: 0,
    to: 1,
  });
  for (const seconds of [-1, 0, 0.5, 4])
    TestValidator.predicate(
      `a still anchor holds the settled sag at ${seconds} s`,
      vclose(
        held.sample(seconds).segments[0]!.tip,
        {
          x: (0.4 * 0.4) / Math.hypot(0.4, sag),
          y: 1 - (0.4 * sag) / Math.hypot(0.4, sag),
          z: 0,
        },
        1e-12,
      ),
    );
  const stopping: IAutoMovieSecondaryChain.IPrepared = prepared({
    root: { x: 0, y: 0, z: 0 },
    joints: [joint({ x: 0, y: -0.5, z: 0 }, 1, 0.5)],
    anchor: (seconds: number): IAutoMovieTransform => {
      const u: number = Math.min(1, Math.max(0, seconds));
      return frame({ x: u ** 3 * (10 - 15 * u + 6 * u * u), y: 0, z: 0 }, 0);
    },
    from: 0,
    to: 1.5,
  });
  const launched: IAutoMovieSecondaryChain.IPrepared = prepared({
    root: { x: 0, y: 0, z: 0 },
    joints: [joint({ x: 0, y: -0.5, z: 0 }, 1, 0.5)],
    anchor: (seconds: number): IAutoMovieTransform =>
      frame({ x: 2 * Math.min(1, Math.max(0, seconds)) ** 2, y: 0, z: 0 }, 0),
    from: 0,
    to: 1,
  });
  TestValidator.predicate(
    "a chain whose drive ends mid-acceleration settles after it",
    vclose(launched.sample(12).segments[0]!.tip, { x: 2, y: -0.5, z: 0 }, 1e-6),
  );
  TestValidator.predicate(
    "a standing start begins on its carriage",
    vclose(launched.sample(0).segments[0]!.tip, { x: 0, y: -0.5, z: 0 }, 1e-12),
  );
  TestValidator.predicate(
    "the chain moves while the anchor accelerates",
    !vclose(
      stopping.sample(0.3).segments[0]!.tip,
      { x: 0.3 ** 3 * (10 - 4.5 + 0.54), y: -0.5, z: 0 },
      1e-3,
    ),
  );
  TestValidator.predicate(
    "the chain settles on its carriage after the anchor stops",
    vclose(stopping.sample(8).segments[0]!.tip, { x: 1, y: -0.5, z: 0 }, 1e-6),
  );

  // 4. Refusals.
  const base: IAutoMovieSecondaryChain.IProps = {
    root: { x: 0, y: 0, z: 0 },
    joints: [joint({ x: 0, y: -0.5, z: 0 }, 1, 0.5)],
    anchor: (): IAutoMovieTransform => frame({ x: 0, y: 0, z: 0 }, 0),
    from: 0,
    to: 1,
  };
  const refusals: readonly IRefusal[] = [
    { title: "an empty interval", props: { ...base, to: 0 } },
    {
      title: "a zero frequency",
      props: { ...base, joints: [joint({ x: 0, y: -0.5, z: 0 }, 0, 0.5)] },
    },
    {
      title: "a negative damping ratio",
      props: { ...base, joints: [joint({ x: 0, y: -0.5, z: 0 }, 1, -0.1)] },
    },
    {
      title: "a zero-length segment",
      props: { ...base, joints: [joint({ x: 0, y: 0, z: 0 }, 1, 0.5)] },
    },
  ];
  for (const refusal of refusals)
    TestValidator.predicate(
      `${refusal.title} is refused`,
      !AutoMovieEngineMotionSecondary.prepare(refusal.props).success,
    );
}

/*
 * A chain the preparation must refuse, and what it breaks.
 */
interface IRefusal {
  title: string;
  props: IAutoMovieSecondaryChain.IProps;
}

/*
 * The textbook displacement of `e'' + 2ζω e' + ω² e = -6 c t` from rest at
 * zero: the particular `(12 ζ c / ω³) - 6 c t / ω²` plus the free decay that
 * cancels it at the start.
 */
function cubicResponse(
  c: number,
  omega: number,
  zeta: number,
  seconds: number,
): number {
  const particular0: number = (12 * zeta * c) / omega ** 3;
  const particularRate: number = (-6 * c) / omega ** 2;
  const damped: number = omega * Math.sqrt(1 - zeta * zeta);
  const x0: number = -particular0;
  const v0: number = -particularRate;
  return (
    particular0 +
    particularRate * seconds +
    Math.exp(-zeta * omega * seconds) *
      (x0 * Math.cos(damped * seconds) +
        ((v0 + zeta * omega * x0) / damped) * Math.sin(damped * seconds))
  );
}

/*
 * A prepared chain, failing the test on a refusal.
 */
function prepared(
  props: IAutoMovieSecondaryChain.IProps,
): IAutoMovieSecondaryChain.IPrepared {
  const result:
    | IAutoMovieSecondaryChain.ISuccess
    | IAutoMovieSecondaryChain.IFailure =
    AutoMovieEngineMotionSecondary.prepare(props);
  if (!result.success) throw new Error(result.reason);
  return result.value;
}

/*
 * A joint without extra gravity or collision radius.
 */
function joint(
  tip: IAutoMovieVector3,
  frequency: number,
  damping: number,
): IAutoMovieSecondaryChain.IJoint {
  return { tip, frequency, damping, gravity: 0, radius: 0 };
}

/*
 * A unit-scale frame turned about world `Z` by degrees.
 */
function frame(
  translation: IAutoMovieVector3,
  degrees: number,
): IAutoMovieTransform {
  return {
    translation,
    rotation: AutoMovieEngineQuaternion.fromAxisAngle(
      { x: 0, y: 0, z: 1 },
      degrees,
    ),
    scale: { x: 1, y: 1, z: 1 },
  };
}

/*
 * Two poses with bit-identical segment ends and swings.
 */
function same(
  a: IAutoMovieSecondaryChain.IPose,
  b: IAutoMovieSecondaryChain.IPose,
): boolean {
  return a.segments.every(
    (segment: IAutoMovieSecondaryChain.ISegment, index: number): boolean => {
      const other: IAutoMovieSecondaryChain.ISegment = b.segments[index]!;
      return (
        vclose(segment.base, other.base, 0) &&
        vclose(segment.tip, other.tip, 0) &&
        nclose(segment.swing.x, other.swing.x, 0) &&
        nclose(segment.swing.y, other.swing.y, 0) &&
        nclose(segment.swing.z, other.swing.z, 0) &&
        nclose(segment.swing.w, other.swing.w, 0)
      );
    },
  );
}
