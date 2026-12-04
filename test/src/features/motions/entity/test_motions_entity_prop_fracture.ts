import {
  AutoMovieEngineGeometry,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieMeshTopology,
  IAutoMovieVector3,
} from "@automovie/interface";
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
 * Replace a moving convex prop at the exact film time with held rigid pieces.
 *
 * Scenarios:
 * 1. Two ordered sites split a unit cube at x = 3/8 in its model frame.
 * 2. A translated, quarter-turned sliding cube stays intact up to the cue.
 *    The shards appear at the authored pose and keep it on later reads.
 * 3. An out-of-span cue, a multi-link source, fewer than two sites, a
 *    degenerate hull and invalid sites give typed refusals.
 * 4. A separate from-rest fall keeps the cue pose, falls vertically to a
 *    level floor at the closing second and holds that pose on later reads.
 * 5. The fall refuses an early floor contact, an overlap at the cue, a
 *    floor crossing by a rotated corner and an end at the cue.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The cases name the split plane, the world placement and the adjacent rejected domains.
 * @evidence contracts/development/testing.md#behavioral-verification Composes public slide and fracture operations and measures the two shards' closed geometry in the placed replacement.
 * @evidence contracts/development/testing.md#independent-expectations The midpoint of x = 1/8 and 5/8 splits a unit cube into volumes 3/8 and 5/8. A quarter-turn about +Y maps its local +X to world -Z. The source advances two metres per film second, then a separate fall from rest drops 9.80665 × elapsed² / 2 world metres.
 */
export function test_motions_entity_prop_fracture(): void {
  const { entity, motion, props }: IStageBlock = stageBlock();
  const { corners, sites }: AutoMovieMotionProp.IFractureGeometry =
    props.geometry;
  const split = AutoMovieMotionProp.fracture(props);
  if (!split.success) throw new Error(split.fix);
  const { instant, at }: AutoMovieMotionProp.IFracturePlan = split.value;
  const later: AutoMovieMotionProp.IFracturePlacement | null = at(8);
  const atCue: AutoMovieMotionProp.IFracturePlacement | null = at(4.25);
  TestValidator.predicate(
    "the same cue belongs to the shards, with no early replacement",
    instant.name === "fracture" && instant.time === 4.25 && at(4.25 - 1e-9) === null,
  );
  if (atCue === null || later === null)
    throw new Error("The replacement must appear at the authored cue");
  TestValidator.predicate(
    "the cue-time origin is held even though the source slides farther",
    vclose(atCue.frame.position, { x: 5.5, y: 2, z: -4 }, 1e-9) &&
      vclose(later.frame.position, { x: 5.5, y: 2, z: -4 }, 1e-9) &&
      vclose(props.source.pose(5).root.position, { x: 7, y: 2, z: -4 }, 1e-9),
  );
  const expected: readonly IBounds[] = [
    { min: { x: 5.5, y: 2, z: -5 }, max: { x: 6.5, y: 3, z: -4.375 } },
    { min: { x: 5.5, y: 2, z: -4.375 }, max: { x: 6.5, y: 3, z: -4 } },
  ];
  const volumes: readonly number[] = [5 / 8, 3 / 8];
  for (const placed of [atCue, later]) {
    TestValidator.equals("one shard per site", placed.shards.length, 2);
    const place: (p: IAutoMovieVector3) => IAutoMovieVector3 =
      AutoMovieEngineRigidTransform.preparePoint(placed.frame);
    for (const [i, shard] of placed.shards.entries()) {
      const topology: IAutoMovieMeshTopology =
        AutoMovieEngineGeometry.inspectMeshTopology(shard.mesh);
      TestValidator.predicate(
        `shard ${i} retains its site order and closed volume`,
        shard.site === i && topology.watertight && topology.degenerate === 0 &&
          nclose(topology.volume, volumes[i]!, 1e-9),
      );
      const actual: IBounds = bounds(shard.mesh.positions, place);
      TestValidator.predicate(
        `shard ${i} stays inside its expected rotated half of the block`,
        vclose(actual.min, expected[i]!.min, 1e-9) &&
          vclose(actual.max, expected[i]!.max, 1e-9),
      );
    }
  }

  const articulated: IAutoMovieEntity<Link> = {
    ...entity,
    rig: {
      ...entity.rig,
      bones: [
        ...entity.rig.bones,
        {
          ...entity.rig.bones[0]!,
          bone: "panel",
          parent: "body",
        },
      ],
    },
  };
  const linked: AutoMovieMotionProp.IRootResult<Link> =
    AutoMovieMotionProp.slide({ entity: articulated, motion });
  if (!linked.success) throw new Error(linked.fix);
  const cases: readonly IRefusalCase[] = [
    {
      label: "before the source span",
      override: { time: 2.999 },
      type: "time",
      axis: "time",
    },
    {
      label: "after the source span",
      override: { time: 5.001 },
      type: "time",
      axis: "time",
    },
    {
      label: "multi-link prop",
      override: { source: linked.value },
      type: "entity",
      axis: "source.entity.rig",
    },
    {
      label: "a single site",
      override: { geometry: { corners, sites: [sites[0]!] } },
      type: "geometry",
      axis: "geometry.sites",
    },
    {
      label: "a coplanar hull",
      override: {
        geometry: { corners: corners.filter(({ z }) => z === 0), sites },
      },
      type: "geometry",
      axis: "geometry",
    },
    {
      label: "duplicate sites",
      override: { geometry: { corners, sites: [sites[0]!, sites[0]!] } },
      type: "geometry",
      axis: "geometry",
    },
    {
      label: "an outside site",
      override: {
        geometry: { corners, sites: [sites[0]!, { x: 2, y: 0.5, z: 0.5 }] },
      },
      type: "geometry",
      axis: "geometry",
    },
  ];
  for (const { label, override, type, axis } of cases) {
    const refused = AutoMovieMotionProp.fracture({ ...props, ...override });
    TestValidator.predicate(
      label,
      !refused.success && refused.type === type && refused.axis === axis,
    );
  }

  const end: number = 4.75;
  const floor: number = 2 - 9.80665 / 8;
  const fall = AutoMovieMotionProp.fractureFall({
    source: split.value,
    end,
    floor,
  });
  if (!fall.success) throw new Error(fall.fix);
  TestValidator.predicate(
    "no falling replacement before the original fracture cue",
    fall.value.at(4.249) === null && fall.value.instant.time === 4.25,
  );
  for (const [time, y, velocity] of [
    [8, floor, 0],
    [4.50, 2 - 9.80665 / 32, -9.80665 / 4],
    [4.25, 2, 0],
    [end, floor, -9.80665 / 2],
  ] as const) {
    const sample: AutoMovieMotionProp.IFractureFallPlacement | null =
      fall.value.at(time);
    TestValidator.predicate(
      `gravity translates the same pieces at film second ${time}`,
      sample !== null &&
        sample.shards === atCue.shards &&
        vclose(sample.frame.position, { x: 5.5, y, z: -4 }, 1e-9) &&
        qclose(sample.frame.rotation, motion.from.rotation, 1e-12) &&
        vclose(sample.velocity, { x: 0, y: velocity, z: 0 }, 1e-9),
    );
  }

  const tilted = AutoMovieMotionProp.slide({
    entity,
    motion: {
      ...motion,
      from: {
        ...motion.from,
        rotation: { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 },
      },
    },
  });
  if (!tilted.success) throw new Error(tilted.fix);
  const tiltedSplit = AutoMovieMotionProp.fracture({
    ...props,
    source: tilted.value,
  });
  if (!tiltedSplit.success) throw new Error(tiltedSplit.fix);
  for (const [label, source, last, height, axis] of [
    ["floor before the closing second", split.value, end + 0.01, floor, "floor"],
    ["floor through the source at the cue", split.value, end, 3, "floor"],
    ["rotated corner reaches the floor", tiltedSplit.value, end, 0, "floor"],
    ["zero flight span", split.value, 4.25, floor, "end"],
  ] as const) {
    const refused = AutoMovieMotionProp.fractureFall({
      source,
      end: last,
      floor: height,
    });
    TestValidator.predicate(
      label,
      !refused.success &&
        refused.axis === axis &&
        refused.type === (axis === "end" ? "span" : "floor"),
    );
  }
}

interface IRefusalCase {
  label: string;
  override: Partial<AutoMovieMotionProp.IFracture<Link>>;
  type: "time" | "entity" | "geometry";
  axis: string;
}
