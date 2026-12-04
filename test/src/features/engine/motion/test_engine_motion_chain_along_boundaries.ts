import {
  AutoMovieEngineMotionChain,
  AutoMovieEngineMotionPath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { throwsError } from "../../internal/throwsError";
import { vclose } from "../../internal/vclose";

/**
 * Lay contiguous links at the limits of open and closed paths.
 *
 * Scenarios:
 *
 * 1. Unequal links on a straight path keep their arc spacing through both
 *    open endpoints and inherit the path's cant.
 * 2. A square admits two half-lap links and refuses one full-lap link.
 * 3. A path that doubles back admits in preparation and refuses the timed
 *    read where the endpoints coincide.
 * 4. Reads outside the open range and nonfinite twist or head values refuse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the spacing, cant, full-lap and sample refusal cases.
 * @evidence contracts/development/testing.md#behavioral-verification Prepare and read the chain on straight and square public path producers with authored head and twist callbacks.
 * @evidence contracts/development/testing.md#independent-expectations Subtract cumulative lengths on the line, use opposite square corners for half-lap offsets, and use Cartesian chord directions and a 30-degree roll for the frames.
 */
export function test_engine_motion_chain_along_boundaries(): void {
  const along: typeof AutoMovieEngineMotionChain.alongCurve =
    AutoMovieEngineMotionChain.alongCurve;
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const cantedUp: IAutoMovieVector3 = { x: -0.5, y: Math.sqrt(3) / 2, z: 0 };
  const line = AutoMovieEngineMotionPath.prepare({
    points: [origin, { x: 0, y: 0, z: 5 }],
    join: "straight",
    tilt: [30, 30],
  });
  if (!line.success) throw new Error(line.fix);
  const links = [
    { link: "head", length: 1.25 },
    { link: "body", length: 0.5 },
    { link: "tail", length: 0.25, gap: 100 },
  ];
  const chain = along({
    links,
    path: line.value,
    head: (t: number): number => t,
  });
  if (!chain.success) throw new Error(chain.fix);
  TestValidator.predicate("the trailing gap has no successor", () =>
    nclose(chain.value.length, 2, 1e-12),
  );
  for (const head of [2, 3.25, line.value.length]) {
    const frames: IAutoMovieRigidTransform[] = chain.value.at(head);
    const stations: readonly number[] = [head, head - 1.25, head - 1.75];
    TestValidator.predicate(
      `each link keeps its station and cant at head ${head}`,
      () =>
        frames.length === stations.length &&
        frames.every(
          ({ position, rotation }, index): boolean =>
            AutoMovieEngineVector3.distance(position, {
              x: 0,
              y: 0,
              z: stations[index]!,
            }) <= 1e-3 &&
            vclose(
              AutoMovieEngineQuaternion.rotateVector(rotation, up),
              cantedUp,
              1e-12,
            ),
        ),
    );
    TestValidator.predicate(
      `adjacent link origins keep their spans at head ${head}`,
      () =>
        nclose(frames[0]!.position.z - frames[1]!.position.z, 1.25, 1e-12) &&
        nclose(frames[1]!.position.z - frames[2]!.position.z, 0.5, 1e-12),
    );
  }
  TestValidator.predicate("head past the open upper endpoint", () =>
    throwsError(
      () => chain.value.at(line.value.length + 0.001),
      "head distance",
    ),
  );
  TestValidator.predicate("nonfinite head", () =>
    throwsError(() => chain.value.at(Infinity), "head distance"),
  );
  const rolled = along({
    links,
    path: line.value,
    head: (): number => 2,
    twist: (): number => Infinity,
  });
  if (!rolled.success) throw new Error(rolled.fix);
  TestValidator.predicate("nonfinite twist fails at its path station", () =>
    throwsError(() => rolled.value.at(0), "path twist at 2 metres"),
  );

  const square = AutoMovieEngineMotionPath.prepare({
    points: [
      origin,
      { x: 0, y: 0, z: 2 },
      { x: 2, y: 0, z: 2 },
      { x: 2, y: 0, z: 0 },
    ],
    join: "straight",
    closed: true,
  });
  if (!square.success) throw new Error(square.fix);
  const lap: number = square.value.length;
  const full = along({
    links: [{ link: "whole", length: lap }],
    path: square.value,
    head: (): number => 0,
  });
  TestValidator.predicate(
    "one link cannot make a chord across a full lap",
    () =>
      !full.success && full.type === "closed" && full.axis === "links[0].length",
  );
  const circuit = along({
    links: [
      { link: "front", length: lap / 2 },
      { link: "back", length: lap / 2 },
    ],
    path: square.value,
    head: (t: number): number => t,
  });
  if (!circuit.success) throw new Error(circuit.fix);
  const [front, back] = circuit.value.at(-lap);
  TestValidator.predicate(
    "two links can fill the lap at opposite corners",
    () =>
      nclose(circuit.value.length, lap, 1e-12) &&
      vclose(front!.position, origin, 1e-12) &&
      vclose(back!.position, { x: 2, y: 0, z: 2 }, 1e-12),
  );

  const outAndBack = AutoMovieEngineMotionPath.prepare({
    points: [
      origin,
      { x: 0, y: 0, z: 2 },
      origin,
      { x: 2, y: 0, z: 0 },
      origin,
    ],
    join: "straight",
  });
  if (!outAndBack.success) throw new Error(outAndBack.fix);
  const half: number = outAndBack.value.length / 2;
  const returnPath = along({
    links: [{ link: "turn", length: half }],
    path: outAndBack.value,
    head: (t: number): number => t,
  });
  if (!returnPath.success) throw new Error(returnPath.fix);
  TestValidator.predicate(
    "a sampled chord can vanish at a repeated point",
    () =>
      throwsError(() => returnPath.value.at(half), "coincident chord endpoints"),
  );
  TestValidator.predicate("the same link reads after passing the point", () =>
    vclose(
      returnPath.value.at(half + 0.5)[0]!.position,
      { x: 0.5, y: 0, z: 0 },
      1e-12,
    ),
  );
}
