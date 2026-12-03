import {
  AutoMovieEngineGeometry,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type { IAutoMovieMeshTopology } from "@automovie/interface";
import { AutoMovieMotionProp } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";
import { PropFractureFixture } from "./internal/PropFractureFixture";

type IBounds = PropFractureFixture.IBounds;
type IStageBlock = PropFractureFixture.IStageBlock;
type Link = PropFractureFixture.Link;
const { bounds, stageBlock }: typeof PropFractureFixture = PropFractureFixture;

/**
 * Read independent horizontal shard paths from the exact fracture cue.
 *
 * Scenarios:
 * 1. The two original closed shards appear in site order at the cue. The
 *    cue-time placement preserves their volumes and shared boundary.
 * 2. Distinct world X/Z velocities open the boundary while both pieces fall.
 *    Read the incoming velocities at terminal floor contact and hold after it.
 * 3. A missing rate, an early floor event and initial overlap are refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the ordered pieces, authored rates, floor boundary and held tail.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public separation of a prepared fracture, including world mesh bounds, signed rates and typed refusals.
 * @evidence contracts/development/testing.md#independent-expectations The model split lies at x = 3/8 and the quarter turn maps that plane to z = -4.375. World X/Z translate at the independently authored rates while the closing gravity drop is 9.80665 / 8 metres.
 */
export function test_motions_entity_prop_fracture_separation(): void {
  const { entity, motion, props }: IStageBlock = stageBlock();
  const fracture: ReturnType<typeof AutoMovieMotionProp.fracture<Link>> =
    AutoMovieMotionProp.fracture(props);
  if (!fracture.success) throw new Error(fracture.fix);
  const original: AutoMovieMotionProp.IFracturePlacement | null =
    fracture.value.at(4.25);
  if (original === null) throw new Error("Expected a placed fracture");

  const end: number = 4.75;
  const floor: number = 2 - 9.80665 / 8;
  const separation: AutoMovieMotionProp.IFractureSeparation = {
    source: fracture.value,
    end,
    floor,
    velocities: [
      { x: 1 / 8, z: -3 / 8 },
      { x: -1 / 4, z: 1 / 8 },
    ],
  };
  const separated: ReturnType<typeof AutoMovieMotionProp.fractureSeparate> =
    AutoMovieMotionProp.fractureSeparate(separation);
  if (!separated.success) throw new Error(separated.fix);
  const { instant, at }: AutoMovieMotionProp.IFractureSeparationPlan =
    separated.value;
  TestValidator.predicate(
    "the replacement keeps the film cue and closing second",
    at(4.25 - 1e-9) === null && instant.name === "fracture" &&
      instant.time === 4.25 && separated.value.end === end,
  );
  const cueBounds: readonly IBounds[] = [
    { min: { x: 5.5, y: 2, z: -5 }, max: { x: 6.5, y: 3, z: -4.375 } },
    { min: { x: 5.5, y: 2, z: -4.375 }, max: { x: 6.5, y: 3, z: -4 } },
  ];
  const cue: readonly AutoMovieMotionProp.IFracturePiecePlacement[] | null =
    at(4.25);
  TestValidator.equals("one original piece per site", cue?.length, 2);
  for (const [index, { frame, shard }] of cue!.entries()) {
    const topology: IAutoMovieMeshTopology =
      AutoMovieEngineGeometry.inspectMeshTopology(shard.mesh);
    const actual: IBounds = bounds(
      shard.mesh.positions,
      AutoMovieEngineRigidTransform.preparePoint(frame),
    );
    TestValidator.predicate(
      `piece ${index} has its captured local mesh and world bounds`,
      shard === original.shards[index] && shard.site === index &&
        topology.watertight && topology.degenerate === 0 &&
        nclose(topology.volume, index === 0 ? 5 / 8 : 3 / 8, 1e-9) &&
        vclose(actual.min, cueBounds[index]!.min, 1e-9) &&
        vclose(actual.max, cueBounds[index]!.max, 1e-9),
    );
  }
  const samples: readonly ISeparationSample[] = [
    {
      time: 8,
      origins: [
        [5.5625, -4.1875],
        [5.375, -3.9375],
      ],
      y: floor,
      vy: 0,
    },
    {
      time: 4.50,
      origins: [
        [5.53125, -4.09375],
        [5.4375, -3.96875],
      ],
      y: 2 - 9.80665 / 32,
      vy: -9.80665 / 4,
    },
    {
      time: 4.25,
      origins: [
        [5.5, -4],
        [5.5, -4],
      ],
      y: 2,
      vy: 0,
    },
    {
      time: end,
      origins: [
        [5.5625, -4.1875],
        [5.375, -3.9375],
      ],
      y: floor,
      vy: -9.80665 / 2,
    },
  ];
  for (const { time, origins, y, vy } of samples) {
    const pieces: readonly AutoMovieMotionProp.IFracturePiecePlacement[] | null =
      at(time);
    TestValidator.equals(`piece count at ${time}`, pieces?.length, 2);
    for (const [index, piece] of pieces!.entries()) {
      const [x, z]: readonly [number, number] = origins[index]!;
      TestValidator.predicate(
        `piece ${index} keeps its mesh, attitude and own ballistic state at ${time}`,
        piece.shard === original.shards[index] &&
          vclose(piece.frame.position, { x, y, z }, 1e-9) &&
          qclose(piece.frame.rotation, motion.from.rotation, 1e-12) &&
          vclose(piece.velocity, {
            x: time > end ? 0 : index === 0 ? 1 / 8 : -1 / 4,
            y: vy,
            z: time > end ? 0 : index === 0 ? -3 / 8 : 1 / 8,
          }, 1e-9),
      );
    }
  }
  const tilted: AutoMovieMotionProp.IRootResult<Link> =
    AutoMovieMotionProp.slide({
      entity,
      motion: {
        ...motion,
        from: {
          ...motion.from,
          rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
        },
      },
    });
  if (!tilted.success) throw new Error(tilted.fix);
  const tiltedSplit: ReturnType<typeof AutoMovieMotionProp.fracture<Link>> =
    AutoMovieMotionProp.fracture({ ...props, source: tilted.value });
  if (!tiltedSplit.success) throw new Error(tiltedSplit.fix);
  const shortList: ReturnType<typeof AutoMovieMotionProp.fractureSeparate> =
    AutoMovieMotionProp.fractureSeparate({
      ...separation,
      velocities: separation.velocities.slice(0, 1),
    });
  TestValidator.predicate(
    "a rate is required for both authored sites",
    !shortList.success && shortList.type === "velocity-count" &&
      shortList.axis === "velocities.length" && shortList.value === 1 &&
      shortList.feasible?.minimum === 2 && shortList.feasible.maximum === 2,
  );
  for (const [label, override, time] of [
    ["the floor is reached before the end", { end: 4.76 }, end],
    [
      "the second rotated piece starts through the floor",
      { source: tiltedSplit.value, floor: 2.05 },
      4.25,
    ],
  ] as const) {
    const result: ReturnType<typeof AutoMovieMotionProp.fractureSeparate> =
      AutoMovieMotionProp.fractureSeparate({ ...separation, ...override });
    TestValidator.predicate(
      label,
      !result.success && result.type === "floor" && result.axis === "floor" &&
        nclose(result.value, time, 1e-9),
    );
  }
}

interface ISeparationSample {
  time: number;
  origins: readonly (readonly [number, number])[];
  y: number;
  vy: number;
}
