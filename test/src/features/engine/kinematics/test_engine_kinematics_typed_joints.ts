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
 *    named follower; naming a non-reversible follower, or a follower and its
 *    leader with conflicting values, is refused.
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
 */
export function test_engine_kinematics_typed_joints(): void {
  const findings: string[] = [];

  // 1. One-axis joints.
  const hinge: IAutoMovieArticulatedRigReader<string> = prepare([
    link("base", null, 0, { type: "fixed" }),
    link("leaf", "base", 0, revolute({ x: 0, y: 0, z: 1 }, -90, 90)),
    link("tip", "leaf", 1, { type: "fixed" }),
  ]);
  at("hinge rest", hinge.read(), "tip", [1, 0, 0]);
  at(
    "hinge 90",
    hinge.read(undefined, undefined, travels({ leaf: 90 })),
    "tip",
    [0, 1, 0],
  );
  refuses("hinge past range", (): unknown =>
    hinge.read(undefined, undefined, travels({ leaf: 90.5 })),
  );
  const wheel: IAutoMovieArticulatedRigReader<string> = prepare([
    link("base", null, 0, { type: "fixed" }),
    link("wheel", "base", 0, {
      type: "continuous",
      axis: { x: 0, y: 0, z: 1 },
    }),
    link("tip", "wheel", 1, { type: "fixed" }),
  ]);
  at(
    "continuous 450",
    wheel.read(undefined, undefined, travels({ wheel: 450 })),
    "tip",
    [0, 1, 0],
  );
  const drawer: IAutoMovieArticulatedRigReader<string> = prepare([
    link("base", null, 0, { type: "fixed" }),
    link("box", "base", 0, prismatic({ x: 1, y: 0, z: 0 }, 0, 0.5)),
  ]);
  at(
    "prismatic 0.3",
    drawer.read(undefined, undefined, travels({ box: 0.3 })),
    "box",
    [0.3, 0, 0],
  );
  refuses("travel to a fixed link", (): unknown =>
    drawer.read(undefined, undefined, travels({ base: 1 })),
  );

  // 2. Couplings, forward.
  const coupled: IAutoMovieArticulatedRigReader<string> = prepare([
    link("base", null, 0, { type: "fixed" }),
    link("lead", "base", 0, prismatic({ x: 1, y: 0, z: 0 }, -1, 1)),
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
  const forward: ReadonlyMap<string, IAutoMovieTransform> = coupled.read(
    undefined,
    undefined,
    travels({ lead: 0.5 }),
  );
  at("ratio follower", forward, "ratio", [0, -2 * 0.5 + 0.5, 0]);
  at("table follower", forward, "table", [0, 0, 0.5]);

  // 3. Couplings, reversed.
  at(
    "reversible ratio derives its leader",
    coupled.read(undefined, undefined, travels({ ratio: -1.5 })),
    "lead",
    [1, 0, 0],
  );
  at(
    "reversible table derives its leader",
    coupled.read(undefined, undefined, travels({ table: 2 })),
    "lead",
    [-0.5, 0, 0],
  );
  refuses("conflicting leader and follower", (): unknown =>
    coupled.read(undefined, undefined, travels({ lead: 0, ratio: -1.5 })),
  );
  const oneWay: IAutoMovieArticulatedRigReader<string> = prepare([
    link("base", null, 0, { type: "fixed" }),
    link("lead", "base", 0, prismatic({ x: 1, y: 0, z: 0 }, -1, 1)),
    link("follow", "base", 0, {
      ...prismatic({ x: 0, y: 1, z: 0 }, -1, 1),
      coupling: { type: "ratio", leader: "lead", ratio: 1 },
    }),
  ]);
  refuses("non-reversible follower named", (): unknown =>
    oneWay.read(undefined, undefined, travels({ follow: 0.2 })),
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
  const ball: IAutoMovieArticulatedRigReader<string> = prepare([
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
  ]);
  const ballJoints = (
    flexion: number,
    abduction: number,
    twist: number,
  ): Map<string, { flexion: number; abduction: number; twist: number }> =>
    new Map([["ball", { flexion, abduction, twist }]]);
  accepts("cone 30 swing", (): unknown => ball.read(ballJoints(30, 0, 0)));
  refuses("cone 60 swing", (): unknown => ball.read(ballJoints(60, 0, 0)));
  refuses("cone twist 20", (): unknown => ball.read(ballJoints(0, 0, 20)));
  refuses("locked abduction", (): unknown => ball.read(ballJoints(0, 5, 0)));
  refuses("travel to a spherical link", (): unknown =>
    ball.read(undefined, undefined, travels({ ball: 1 })),
  );
  refuses("angles to a one-axis link", (): unknown =>
    hinge.read(new Map([["leaf", { flexion: 0, abduction: 0, twist: 0 }]])),
  );

  // 6. Interlock: a door's hinge held by its bolt, which a key retracts.
  const door: IAutoMovieArticulatedRigReader<string> = prepare([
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
  ]);
  refuses("a locked door opened", (): unknown =>
    door.read(undefined, undefined, travels({ leaf: 30 })),
  );
  accepts("a locked door at rest", (): unknown => door.read());
  accepts("an unlocked door opened", (): unknown =>
    door.read(undefined, undefined, travels({ key: 90, leaf: 30 })),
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
    frames: ReadonlyMap<string, IAutoMovieTransform>,
    bone: string,
    expected: readonly [number, number, number],
  ): void {
    const p: IAutoMovieTransform["translation"] | undefined =
      frames.get(bone)?.translation;
    if (
      p === undefined ||
      !nclose(p.x, expected[0], 1e-12) ||
      !nclose(p.y, expected[1], 1e-12) ||
      !nclose(p.z, expected[2], 1e-12)
    )
      findings.push(`${label}: ${bone} at ${JSON.stringify(p)}`);
  }

  function refuses(label: string, run: () => unknown): void {
    try {
      run();
      findings.push(`${label} was accepted`);
    } catch {}
  }

  function accepts(label: string, run: () => unknown): void {
    try {
      run();
    } catch (error) {
      findings.push(`${label} was refused: ${String(error)}`);
    }
  }
}

function prepare(
  bones: IAutoMovieArticulatedRig.IBone<string>[],
): IAutoMovieArticulatedRigReader<string> {
  return AutoMovieEngineKinematics.prepareArticulatedRig({
    id: "typed",
    bones,
  });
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

function travels(values: Record<string, number>): Map<string, number> {
  return new Map(Object.entries(values));
}
