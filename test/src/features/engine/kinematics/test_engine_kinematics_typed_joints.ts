import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieArticulatedRig,
  IAutoMovieArticulatedRigReader,
  IAutoMovieJoint,
  IAutoMovieJointPrismatic,
  IAutoMovieJointRevolute,
  IAutoMovieTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";

/**
 * The articulated rig's typed joints: revolute, continuous, prismatic, fixed
 * and spherical, with limits and URDF-mimic couplings resolved before space.
 *
 * Scenarios:
 *
 * 1. A revolute hinge about +Z turns its child's point by the travel (90° maps (1,
 *    0) to (0, 1)) and refuses a travel past its range; a continuous joint
 *    accepts any turn (450° equals 90°); a prismatic slider moves its child by
 *    the travel along its axis; a fixed joint never moves.
 * 2. A ratio coupling with offset sets the follower to `r·q + o` from its leader;
 *    a table coupling interpolates linearly and holds its ends.
 * 3. A reversible ratio and a reversible decreasing table derive the leader from a
 *    named follower. Between two followers, the later input wins. Naming a
 *    non-reversible follower, or conflicting follower and leader, is refused.
 * 4. A coupling cycle, a leader that is not a one-axis joint and a zero reversible
 *    ratio are refused when the rig is prepared.
 * 5. A cone limit admits a 30° swing within a 45° cone and refuses 60°, and
 *    refuses a twist outside its interval; a locked spherical axis refuses any
 *    turn about it; a travel given to a spherical link, or angles given to a
 *    one-axis link, are refused.
 * 6. Interlock: a door's hinge held by a bolt that a key's turn retracts
 *    (a table coupling) refuses an opening while locked, allows the door at
 *    rest and once the key has turned; an interlock held by a fixed link is
 *    refused when the rig is prepared.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the joint types, forward and inverse couplings, range checks and bolt interlock.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares in-memory rigid trees and reads their bound demands with positional angles or travels. Invalid definitions reach the preparation entry point.
 * @evidence contracts/development/testing.md#independent-expectations Uses unit offsets, trigonometric positions and explicit coupling arithmetic to derive world positions, with adjacent range, lock and input refusals.
 */
export function test_engine_kinematics_typed_joints(): void {
  const findings: string[] = [];

  // 1. One-axis joints.
  const hinge: IAutoMovieArticulatedRigReader.IDemand = prepare([
    link("base", null, 0, { type: "fixed" }),
    link("leaf", "base", 0, revolute({ x: 0, y: 0, z: 1 }, -90, 90)),
    link("tip", "leaf", 1, { type: "fixed" }),
  ]);
  const hingeOrder: readonly number[] = [1];
  at("hinge rest", hinge.read(), 2, [1, 0, 0]);
  at(
    "hinge 90",
    hinge.read(undefined, undefined, [undefined, 90], hingeOrder),
    2,
    [0, 1, 0],
  );
  refuses("hinge past range", (): unknown =>
    hinge.read(undefined, undefined, [undefined, 90.5], hingeOrder),
  );
  const wheel: IAutoMovieArticulatedRigReader.IDemand = prepare([
    link("base", null, 0, { type: "fixed" }),
    link("wheel", "base", 0, {
      type: "continuous",
      axis: { x: 0, y: 0, z: 1 },
    }),
    link("tip", "wheel", 1, { type: "fixed" }),
  ]);
  at(
    "continuous 450",
    wheel.read(undefined, undefined, [undefined, 450], [1]),
    2,
    [0, 1, 0],
  );
  const drawer: IAutoMovieArticulatedRigReader.IDemand = prepare([
    link("base", null, 0, { type: "fixed" }),
    link("box", "base", 0, prismatic({ x: 1, y: 0, z: 0 }, 0, 0.5)),
  ]);
  at(
    "prismatic endpoint",
    drawer.read(undefined, undefined, [undefined, 0.5], [1]),
    1,
    [0.5, 0, 0],
  );
  refuses("prismatic overshoot", (): unknown =>
    drawer.read(undefined, undefined, [undefined, 0.5001], [1]),
  );
  refuses("travel to a fixed link", (): unknown =>
    drawer.read(undefined, undefined, [1], [0]),
  );

  // 2. Couplings, forward.
  const coupled: IAutoMovieArticulatedRigReader.IDemand = prepare([
    link("base", null, 0, { type: "fixed" }),
    link("lead", "base", 0, prismatic({ x: 1, y: 0, z: 0 }, -2, 2)),
    link("ratio", "base", 0, {
      ...prismatic({ x: 0, y: 1, z: 0 }, -10, 10),
      coupling: {
        type: "ratio",
        leader: "lead",
        ratio: -2,
        offset: 0.5,
        reversible: true,
      },
    }),
    link("table", "base", 0, {
      ...prismatic({ x: 0, y: 0, z: 1 }, -10, 10),
      coupling: {
        type: "table",
        leader: "lead",
        points: [
          { leader: -1, follower: 3 },
          { leader: 0, follower: 1 },
          { leader: 1, follower: 0 },
        ],
        reversible: true,
      },
    }),
  ]);
  const leaderOrder: readonly number[] = [1];
  const forward: readonly (IAutoMovieTransform | undefined)[] =
    coupled.read(undefined, undefined, [undefined, 0.5], leaderOrder);
  at("ratio follower", forward, 2, [0, -0.5, 0]);
  at("table follower", forward, 3, [0, 0, 0.5]);
  at(
    "table holds its lower endpoint",
    coupled.read(undefined, undefined, [undefined, -2], leaderOrder),
    3,
    [0, 0, 3],
  );
  at(
    "table holds its upper endpoint",
    coupled.read(undefined, undefined, [undefined, 2], leaderOrder),
    3,
    [0, 0, 0],
  );

  // 3. Couplings, reversed.
  at(
    "reversible ratio derives its leader",
    coupled.read(undefined, undefined, [undefined, undefined, -1.5], [2]),
    1,
    [1, 0, 0],
  );
  at(
    "reversible table derives its leader",
    coupled.read(
      undefined,
      undefined,
      [undefined, undefined, undefined, 2],
      [3],
    ),
    1,
    [-0.5, 0, 0],
  );
  const followerValues: readonly (number | undefined)[] = [
    undefined,
    undefined,
    -1.5,
    2,
  ];
  at(
    "table follower supplied last",
    coupled.read(undefined, undefined, followerValues, [2, 3]),
    1,
    [-0.5, 0, 0],
  );
  at(
    "ratio follower supplied last",
    coupled.read(undefined, undefined, followerValues, [3, 2]),
    1,
    [1, 0, 0],
  );
  refuses("conflicting leader and follower", (): unknown =>
    coupled.read(undefined, undefined, [undefined, 0, -1.5], [1, 2]),
  );
  const oneWay: IAutoMovieArticulatedRigReader.IDemand = prepare([
    link("base", null, 0, { type: "fixed" }),
    link("lead", "base", 0, prismatic({ x: 1, y: 0, z: 0 }, -1, 1)),
    link("follow", "base", 0, {
      ...prismatic({ x: 0, y: 1, z: 0 }, -1, 1),
      coupling: { type: "ratio", leader: "lead", ratio: 1 },
    }),
  ]);
  refuses("non-reversible follower named", (): unknown =>
    oneWay.read(undefined, undefined, [undefined, undefined, 0.2], [2]),
  );

  // 4. Admission.
  refuses("coupling cycle", (): unknown =>
    prepare([
      link("base", null, 0, { type: "fixed" }),
      link("a", "base", 0, {
        ...prismatic({ x: 1, y: 0, z: 0 }, -1, 1),
        coupling: { type: "ratio", leader: "b", ratio: 1 },
      }),
      link("b", "base", 0, {
        ...prismatic({ x: 1, y: 0, z: 0 }, -1, 1),
        coupling: { type: "ratio", leader: "a", ratio: 1 },
      }),
    ]),
  );
  refuses("leader not one-axis", (): unknown =>
    prepare([
      link("base", null, 0, { type: "fixed" }),
      link("a", "base", 0, {
        ...prismatic({ x: 1, y: 0, z: 0 }, -1, 1),
        coupling: { type: "ratio", leader: "base", ratio: 1 },
      }),
    ]),
  );
  refuses("zero reversible ratio", (): unknown =>
    prepare([
      link("base", null, 0, { type: "fixed" }),
      link("lead", "base", 0, prismatic({ x: 1, y: 0, z: 0 }, -1, 1)),
      link("a", "base", 0, {
        ...prismatic({ x: 1, y: 0, z: 0 }, -1, 1),
        coupling: { type: "ratio", leader: "lead", ratio: 0, reversible: true },
      }),
    ]),
  );

  // 5. Spherical limits and input types.
  const ballTip: IAutoMovieArticulatedRig.IBone<string> = link(
    "tip",
    "ball",
    1,
    { type: "fixed" },
  );
  ballTip.rest.translation.y = 1;
  const ball: IAutoMovieArticulatedRigReader.IDemand = prepare([
    link("base", null, 0, { type: "fixed" }),
    link("ball", "base", 0, {
      type: "spherical",
      axes: {
        flexion: { x: 1, y: 0, z: 0 },
        abduction: { x: 0, y: 0, z: 1 },
        twist: { x: 0, y: 1, z: 0 },
      },
      limit: { type: "cone", swing: 45, twist: { min: -10, max: 10 } },
      locked: ["abduction"],
    }),
    ballTip,
  ]);
  at(
    "cone 30 swing",
    ball.read([undefined, { flexion: 30, abduction: 0, twist: 0 }]),
    2,
    [1, Math.sqrt(3) / 2, 0.5],
  );
  refuses("cone 60 swing", (): unknown =>
    ball.read([undefined, { flexion: 60, abduction: 0, twist: 0 }]),
  );
  const twistRadians: number = (9.999 * Math.PI) / 180;
  at(
    "cone twist within limit",
    ball.read([undefined, { flexion: 0, abduction: 0, twist: 9.999 }]),
    2,
    [Math.cos(twistRadians), 1, -Math.sin(twistRadians)],
  );
  refuses("cone twist overshoot", (): unknown =>
    ball.read([undefined, { flexion: 0, abduction: 0, twist: 10.001 }]),
  );
  refuses("locked abduction", (): unknown =>
    ball.read([undefined, { flexion: 0, abduction: 5, twist: 0 }]),
  );
  refuses("travel to a spherical link", (): unknown =>
    ball.read(undefined, undefined, [undefined, 1], [1]),
  );
  refuses("angles to a one-axis link", (): unknown =>
    hinge.read([undefined, { flexion: 0, abduction: 0, twist: 0 }]),
  );

  // 6. Interlock: a door's hinge held by its bolt, which a key retracts.
  const door: IAutoMovieArticulatedRigReader.IDemand = prepare([
    link("frame", null, 0, { type: "fixed" }),
    link("key", "frame", 0, revolute({ x: 0, y: 0, z: 1 }, 0, 90)),
    link("bolt", "frame", 0, {
      ...prismatic({ x: -1, y: 0, z: 0 }, 0, 0.02),
      coupling: {
        type: "table",
        leader: "key",
        points: [
          { leader: 0, follower: 0 },
          { leader: 90, follower: 0.02 },
        ],
      },
    }),
    link("leaf", "frame", 0, {
      ...revolute({ x: 0, y: 1, z: 0 }, 0, 100),
      interlock: { by: "bolt", free: { type: "range", min: 0.019, max: 0.02 } },
    }),
    link("tip", "leaf", 1, { type: "fixed" }),
  ]);
  refuses("a locked door opened", (): unknown =>
    door.read(undefined, undefined, [undefined, undefined, undefined, 30], [3]),
  );
  at("locked door at rest", door.read(), 4, [1, 0, 0]);
  at(
    "unlocked door opened",
    door.read(undefined, undefined, [undefined, 90, undefined, 30], [1, 3]),
    4,
    [Math.sqrt(3) / 2, 0, -0.5],
  );
  refuses("an interlock held by a fixed link", (): unknown =>
    prepare([
      link("frame", null, 0, { type: "fixed" }),
      link("leaf", "frame", 0, {
        ...revolute({ x: 0, y: 1, z: 0 }, 0, 100),
        interlock: { by: "frame", free: { type: "range", min: 0, max: 1 } },
      }),
    ]),
  );
  TestValidator.equals("typed joints", findings, []);

  function at(
    label: string,
    frames: readonly (IAutoMovieTransform | undefined)[],
    slot: number,
    expected: readonly [number, number, number],
  ): void {
    const p: IAutoMovieTransform["translation"] | undefined =
      frames[slot]?.translation;
    if (
      p === undefined ||
      !nclose(p.x, expected[0], 1e-12) ||
      !nclose(p.y, expected[1], 1e-12) ||
      !nclose(p.z, expected[2], 1e-12)
    )
      findings.push(`${label}: slot ${slot} at ${JSON.stringify(p)}`);
  }

  function refuses(label: string, run: () => unknown): void {
    try {
      run();
      findings.push(`${label} was accepted`);
    } catch (error) {
      if (!(error instanceof RangeError))
        findings.push(`${label}: ${String(error)}`);
    }
  }
}

function prepare(
  bones: IAutoMovieArticulatedRig.IBone<string>[],
): IAutoMovieArticulatedRigReader.IDemand {
  return AutoMovieEngineKinematics.prepareArticulatedRig({
    id: "typed",
    bones,
  }).demand();
}

function link(
  bone: string,
  parent: string | null,
  x: number,
  joint: IAutoMovieJoint,
): IAutoMovieArticulatedRig.IBone<string> {
  return {
    bone,
    parent,
    rest: {
      translation: { x, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    joint,
  };
}

function revolute(
  axis: IAutoMovieJointRevolute["axis"],
  min: number,
  max: number,
): IAutoMovieJointRevolute {
  return { type: "revolute", axis, limit: { type: "range", min, max } };
}

function prismatic(
  axis: IAutoMovieJointPrismatic["axis"],
  min: number,
  max: number,
): IAutoMovieJointPrismatic {
  return { type: "prismatic", axis, limit: { type: "range", min, max } };
}
