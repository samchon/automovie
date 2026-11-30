import {
  AutoMovieEngineEntity,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionPose,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { vclose } from "../../internal/vclose";

type Link = "trunk" | "shoulder" | "arm" | "hand" | "tail";

/**
 * An entity's scoped read gives some links' frames, each the one its whole pose
 * gives, without composing the rest.
 *
 * Fixture: a fixed trunk; a spherical shoulder 1 m up the trunk; an arm turning
 * about +Z 0.5 m along the shoulder; a hand 0.3 m along the arm; and a tail
 * turning about +X 0.4 m behind the trunk, limited to 0-90 degrees.
 *
 * Scenarios:
 *
 * 1. With the shoulder turned 30 degrees and the arm and tail at 40 degrees,
 *    reading the hand composes the hand, the arm, the shoulder and the trunk,
 *    and not the tail; each frame equals the whole pose's, component for
 *    component.
 * 2. The hand's position is the closed-form chain: the trunk's 1 m, then the
 *    shoulder's 0.5 m and the arm's 0.3 m turned 30 + 40 degrees about +Z.
 * 3. The same requested set read again at another pose gives that pose's frames,
 *    and a requested link the rig lacks is refused.
 * 4. A tail travel outside its limit is refused by a read that does not compose
 *    the tail, as by the whole pose: every travel is resolved before any
 *    frame.
 */
export function test_engine_entity_links_scoped(): void {
  const prepared: IAutoMovieEntity.IPrepared<Link, never> =
    AutoMovieEngineEntity.prepare(entity());
  const scoped: NonNullable<typeof prepared.links> = prepared.links!;
  const hand: ReadonlySet<Link> = new Set<Link>(["hand"]);

  // 1.
  const at: IAutoMovieMotionPose<Link> = pose(30, 40, 40);
  const whole: Readonly<Record<Link, IAutoMovieRigidTransform>> =
    prepared.pose(at).links;
  const read: Readonly<Partial<Record<Link, IAutoMovieRigidTransform>>> =
    scoped(at, hand);
  TestValidator.equals(
    "the hand's chain alone is composed",
    Object.keys(read).sort((a: string, b: string): number =>
      a.localeCompare(b),
    ),
    ["arm", "hand", "shoulder", "trunk"],
  );
  for (const link of ["trunk", "shoulder", "arm", "hand"] as const)
    TestValidator.equals(
      `${link} is the whole pose's frame`,
      read[link],
      whole[link],
    );

  // 2.
  const turn: number = ((30 + 40) * Math.PI) / 180;
  const shoulder: number = (30 * Math.PI) / 180;
  TestValidator.predicate(
    "the hand lies on the closed-form chain",
    vclose(
      read.hand!.position,
      {
        x: -0.5 * Math.sin(shoulder) - 0.3 * Math.sin(turn),
        y: 1 + 0.5 * Math.cos(shoulder) + 0.3 * Math.cos(turn),
        z: 0,
      },
      1e-12,
    ),
  );

  // 3.
  const other: IAutoMovieMotionPose<Link> = pose(-20, 10, 0);
  TestValidator.equals(
    "the same set at another pose reads that pose",
    scoped(other, hand).hand,
    prepared.pose(other).links.hand,
  );
  TestValidator.predicate(
    "a link the rig lacks is refused",
    (() => {
      try {
        scoped(at, new Set(["wing" as Link]));
        return false;
      } catch (error) {
        return error instanceof RangeError;
      }
    })(),
  );

  // 4.
  const bent: IAutoMovieMotionPose<Link> = pose(0, 0, 120);
  for (const [label, read4] of [
    ["the whole pose", (): unknown => prepared.pose(bent)],
    ["a read of the hand", (): unknown => scoped(bent, hand)],
  ] as const)
    TestValidator.predicate(
      `${label} refuses the tail past its limit`,
      (() => {
        try {
          read4();
          return false;
        } catch (error) {
          return error instanceof RangeError;
        }
      })(),
    );

  /** The shoulder's flexion about +Z, the arm's turn and the tail's. */
  function pose(
    shoulderDeg: number,
    armDeg: number,
    tailDeg: number,
  ): IAutoMovieMotionPose<Link> {
    return {
      root: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      links: {
        shoulder: AutoMovieEngineQuaternion.fromAxisAngle(
          { x: 0, y: 0, z: 1 },
          shoulderDeg,
        ),
      },
      travels: { arm: armDeg, tail: tailDeg },
    };
  }
}

function entity(): IAutoMovieEntity<Link, never> {
  const at = (x: number, y: number, z: number): IAutoMovieTransform => ({
    translation: { x, y, z },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  });
  return {
    id: "scoped",
    profile: null,
    rig: {
      id: "scoped",
      bones: [
        {
          bone: "trunk",
          parent: null,
          rest: at(0, 0, 0),
          joint: { type: "fixed" },
        },
        {
          bone: "shoulder",
          parent: "trunk",
          rest: at(0, 1, 0),
          joint: {
            type: "spherical",
            axes: {
              flexion: { x: 0, y: 0, z: 1 },
              abduction: { x: 1, y: 0, z: 0 },
              twist: { x: 0, y: 1, z: 0 },
            },
            limit: { type: "free" },
          },
        },
        {
          bone: "arm",
          parent: "shoulder",
          rest: at(0, 0.5, 0),
          joint: {
            type: "revolute",
            axis: { x: 0, y: 0, z: 1 },
            limit: { type: "range", min: -180, max: 180 },
          },
        },
        {
          bone: "hand",
          parent: "arm",
          rest: at(0, 0.3, 0),
          joint: { type: "fixed" },
        },
        {
          bone: "tail",
          parent: "trunk",
          rest: at(0, 0, -0.4),
          joint: {
            type: "revolute",
            axis: { x: 1, y: 0, z: 0 },
            limit: { type: "range", min: 0, max: 90 },
          },
        },
      ],
    },
    bodies: [],
    sites: [],
    slots: [],
    effectors: [],
  };
}
