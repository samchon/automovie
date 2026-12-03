import {
  AutoMovieEngineResolve,
  AutoMovieEngineSequence,
} from "@automovie/engine";
import type {
  IAutoMovieChannel,
  IAutoMovieClip,
  IAutoMovieCopyDriver,
  IAutoMovieDrivenDriver,
  IAutoMovieDriver,
  IAutoMovieNode,
  IAutoMovieQuaternion,
  IAutoMovieSampledChannel,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { qclose } from "../../internal/predicates";
import { throwsError } from "../../internal/throwsError";

/** Rounding of one blend. */
const ROUNDING: number = 1e-12;

/** A group node at a place. */
function node(id: string, x: number, y: number, z: number): IAutoMovieNode {
  return {
    id,
    name: null,
    parent: null,
    kind: "group",
    transform: {
      translation: { x, y, z },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    mesh: null,
    camera: null,
    light: null,
    skin: null,
  };
}

/** The nodes: a at the origin, b at (2, 4, 6), c at the origin. */
function nodes(): Map<string, IAutoMovieNode> {
  return new Map(
    [node("a", 0, 0, 0), node("b", 2, 4, 6), node("c", 0, 0, 0)].map(
      (entry: IAutoMovieNode): [string, IAutoMovieNode] => [entry.id, entry],
    ),
  );
}

/** A copy of the translation of `source` onto `owner`. */
function copy(
  owner: string,
  source: string,
  influence: number,
): IAutoMovieCopyDriver {
  return {
    type: "copy",
    owner,
    source,
    translation: true,
    rotation: false,
    scale: false,
    influence,
  };
}

/** A scalar pointer channel. */
function scalar(pointer: string): IAutoMovieChannel {
  return { kind: "pointer", pointer, valueType: "scalar" };
}

/** A sample holding a scalar on a pointer. */
function sample(
  pointer: string,
  value: number,
): Map<string, IAutoMovieSampledChannel> {
  return new Map([
    [`ptr:${pointer}`, { channel: scalar(pointer), value: [value] }],
  ]);
}

/** A driven driver from /in to /out. */
function driven(
  change: Partial<IAutoMovieDrivenDriver>,
): IAutoMovieDrivenDriver {
  return {
    type: "driven",
    output: scalar("/out"),
    source: scalar("/in"),
    ...change,
  };
}

/** The value written to /out after one driver. */
function out(source: number, change: Partial<IAutoMovieDrivenDriver>): number {
  const sampled: Map<string, IAutoMovieSampledChannel> = sample("/in", source);
  AutoMovieEngineResolve.resolveDrivers([driven(change)], sampled, nodes());
  return sampled.get("ptr:/out")!.value[0]!;
}

/**
 * `resolveDrivers` applies the value drivers (copy and driven) to a sample in
 * dependency order and hands back the drivers it does not apply.
 *
 * Scenarios:
 *
 * 1. A copy of the translation of b (2, 4, 6) onto a at influence 0.5 writes (1,
 *    2, 3) to a's translation; at influence 1 a chain given in reverse, c <- a
 *    then a <- b, ends with c at (2, 4, 6).
 * 2. A driven remap of 0..10 onto 0..100 writes 50 from 5; unclamped, 20 gives
 *    200, and clamped, 100. A curve (0 -> 0, 1 -> 10) writes 5 from 0.5.
 * 3. An IK driver is returned untouched.
 * 4. An influence of 2, a copy from a node that is not given, and a driven output
 *    on a translation are refused.
 * 5. Clip sampling and a half-influence copy resolve the shortest arc to an
 *    opposite-sign quarter-turn quaternion.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names copy influence, dependency order, linear and curved remaps, deferred IK, and three invalid inputs.
 * @evidence contracts/development/testing.md#behavioral-verification Calls `resolveDrivers` on small typed sample maps for copy, remap, curve and deferred IK, then checks mutated channel values, the returned IK identity, and errors for malformed inputs.
 * @evidence contracts/development/testing.md#independent-expectations Half of source translation (2, 4, 6) gives (1, 2, 3). The dependency chain carries the full source to c. Scaling 0–10 into 0–100 gives 50 from 5 and 200 from 20, capped at 100 when requested. The curve's midpoint gives 5.
 */
export function test_engine_resolve_resolve_drivers(): void {
  const turn: IAutoMovieChannel = { kind: "node", node: "b", path: "rotation" };
  const quarter: number = -Math.SQRT1_2;
  const clip: IAutoMovieClip = {
    id: "signed-turn",
    name: null,
    duration: 1,
    loop: "none",
    tracks: [
      {
        channel: turn,
        times: [0, 1],
        values: [0, 0, 0, 1, 0, 0, quarter, quarter],
        interpolation: "linear",
      },
    ],
  };
  const { keys, sample: sampleClip } =
    AutoMovieEngineSequence.prepareSampleClip(clip);
  const mid: number[] = sampleClip(0.5)[keys.indexOf("node:b:rotation")]!.value;
  const sampled: Map<string, IAutoMovieSampledChannel> = new Map([
    ["node:b:rotation", { channel: turn, value: [0, 0, quarter, quarter] }],
  ]);
  AutoMovieEngineResolve.resolveDrivers(
    [{ ...copy("a", "b", 0.5), translation: false, rotation: true }],
    sampled,
    nodes(),
  );
  const copied: number[] = sampled.get("node:a:rotation")!.value;
  const eighth: IAutoMovieQuaternion = {
    x: 0,
    y: 0,
    z: Math.sin(Math.PI / 8),
    w: Math.cos(Math.PI / 8),
  };
  TestValidator.predicate(
    "clip sampling and the copy driver take the same shortest quarter-turn arc",
    [mid, copied].every((value: number[]): boolean =>
      qclose(
        { x: value[0]!, y: value[1]!, z: value[2]!, w: value[3]! },
        eighth,
        ROUNDING,
      ),
    ),
  );

  const half: Map<string, IAutoMovieSampledChannel> = new Map();
  AutoMovieEngineResolve.resolveDrivers([copy("a", "b", 0.5)], half, nodes());
  TestValidator.equals(
    "a half copy",
    half
      .get("node:a:translation")!
      .value.map(
        (entry: number): number => Math.round(entry / ROUNDING) * ROUNDING,
      ),
    [1, 2, 3],
  );
  const chain: Map<string, IAutoMovieSampledChannel> = new Map();
  AutoMovieEngineResolve.resolveDrivers(
    [copy("c", "a", 1), copy("a", "b", 1)],
    chain,
    nodes(),
  );
  TestValidator.equals(
    "a chain in dependency order",
    chain.get("node:c:translation")!.value,
    [2, 4, 6],
  );
  TestValidator.equals(
    "remaps",
    [
      out(5, { inRange: { from: 0, to: 10 }, outRange: { from: 0, to: 100 } }),
      out(20, { inRange: { from: 0, to: 10 }, outRange: { from: 0, to: 100 } }),
      out(20, {
        inRange: { from: 0, to: 10 },
        outRange: { from: 0, to: 100 },
        clamp: true,
      }),
      out(0.5, {
        curve: {
          points: [
            { source: 0, output: 0 },
            { source: 1, output: 10 },
          ],
        },
      }),
    ],
    [50, 200, 100, 5],
  );
  const ik: IAutoMovieDriver = {
    type: "ik",
    chain: ["a", "b"],
    goal: "c",
    pole: null,
    solver: "ccd",
    iterations: null,
    influence: 1,
  };
  TestValidator.predicate(
    "the deferred driver",
    AutoMovieEngineResolve.resolveDrivers([ik], new Map(), nodes())[0] === ik,
  );
  TestValidator.predicate(
    "refusals",
    throwsError(
      (): unknown =>
        AutoMovieEngineResolve.resolveDrivers(
          [copy("a", "b", 2)],
          new Map(),
          nodes(),
        ),
      "influence must be between 0 and 1",
    ) &&
      throwsError(
        (): unknown =>
          AutoMovieEngineResolve.resolveDrivers(
            [copy("a", "missing", 1)],
            new Map(),
            nodes(),
          ),
        'node "missing" was not provided',
      ) &&
      throwsError(
        (): unknown =>
          AutoMovieEngineResolve.resolveDrivers(
            [
              driven({
                output: { kind: "node", node: "a", path: "translation" },
                inRange: { from: 0, to: 1 },
                outRange: { from: 0, to: 1 },
              }),
            ],
            sample("/in", 0),
            nodes(),
          ),
        "must be a scalar channel",
      ),
  );
}
