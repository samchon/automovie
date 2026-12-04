import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanBody,
  IAutoMoviePhysicalShapeHull,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import {
  prepareHumanArmSweepHalfStepCarry,
} from "../../../../../packages/motions/src/internal/arm-trajectory/clearance/prepareHumanArmSweepHalfStepCarry";
import type { HumanArmTrajectoryModel } from "../../../../../packages/motions/src/posture/internal/HumanArmTrajectoryModel";
import type { HumanArmTrajectorySweep } from "../../../../../packages/motions/src/posture/internal/HumanArmTrajectorySweep";
import type { IHumanArmTrajectoryLinksLink } from "../../../../../packages/motions/src/internal/arm-trajectory/kinematics/IHumanArmTrajectoryLinksLink";
import {
  prepareHumanArmShapeBox,
} from "../../../../../packages/motions/src/internal/arm-shape/prepareHumanArmShapeBox";
import { prepareHumanArmTrajectoryDeepestStep } from "../../../../../packages/motions/src/internal/arm-trajectory/solver/prepareHumanArmTrajectoryDeepestStep";
import { armTrajectoryReading } from "../../internal/armTrajectoryReading";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { nclose } from "../../internal/nclose";

/** The probe's allowance from the obstacle, metres. */
const ALLOWANCE: number = 1 / 32;

/**
 * A frame step's deepest probe is read exactly wherever it passes its
 * allowance: the bounding sphere, the hull's box and its face planes skip only
 * chords they prove clear.
 *
 * Fixture: a 2 m by 1/8 m by 1/8 m hull, whose bounding sphere reaches a metre
 * past its faces, placed by two half-turns and translations; a radius-0 probe
 * whose chord is given in the hull's own frame. The allowance is 1/32 m.
 *
 * Scenarios:
 *
 * 1. A chord 1/64 m above the hull's long face, inside its bounding sphere, passes
 *    its allowance at a clearance of 1/64 m.
 * 2. A chord past the hull's end, 1/64 m beyond its end face and its long face
 *    alike, is nearest its edge and passes at a clearance of √2/64 m, more than
 *    either face's height.
 * 3. A chord 1/16 m above the long face keeps its allowance and reads no sweep.
 */
export async function test_motions_posture_arm_trajectory_deepest_step(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup =
    armTrajectoryReading.setup(body, "right");
  const corners: IAutoMovieVector3[] = [-1, 1].flatMap(
    (x: number): IAutoMovieVector3[] =>
      [-1 / 16, 1 / 16].flatMap((y: number): IAutoMovieVector3[] =>
        [-1 / 16, 1 / 16].map((z: number): IAutoMovieVector3 => ({ x, y, z })),
      ),
  );
  const bare: IAutoMoviePhysicalShapeHull = {
    id: "beam",
    material: "skin",
    kind: "hull",
    transform: {
      position: { x: 1, y: 2, z: 3 },
      rotation: { x: 1, y: 0, z: 0, w: 0 },
    },
    points: corners,
  };
  const shape: IAutoMoviePhysicalShapeHull = {
    ...bare,
    hull: AutoMovieEnginePhysics.physicalShapeHull(bare),
  };
  const pose: IAutoMovieMotionHumanArmGeometry.IShape["pose"] = {
    position: { x: 5, y: 6, z: 7 },
    rotation: { x: 0, y: 0, z: 1, w: 0 },
  };
  function world(local: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      pose.position,
      AutoMovieEngineQuaternion.rotateVector(
        pose.rotation,
        AutoMovieEngineVector3.add(
          shape.transform.position,
          AutoMovieEngineQuaternion.rotateVector(
            shape.transform.rotation,
            local,
          ),
        ),
      ),
    );
  }
  const obstacle: IAutoMovieMotionHumanArmGeometry.IShape = {
    bone: "chest",
    part: 0,
    pose,
    shape,
    centre: world({ x: 0, y: 0, z: 0 }),
    radius: Math.hypot(1, 1 / 16, 1 / 16),
    hullBox: prepareHumanArmShapeBox(shape),
  };
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = {
    ...armTrajectoryReading.frame(setup, 0, []),
    shapes: [obstacle],
  };
  const c: HumanArmTrajectoryModel.IContext = {
    ...armTrajectoryReading.context(
      [setup],
      [[frame, frame]],
      [0, 1 / 30],
      false,
    ),
    allowed: (): number => ALLOWANCE,
  };
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.identity();
  function placed(
    local: IAutoMovieVector3,
  ): IAutoMovieMotionHumanArmGeometry.IPlaced {
    const p: IAutoMovieVector3 = world(local);
    return {
      probes: [[p, 0]],
      shoulder: p,
      elbow: p,
      upper: turn,
      lower: turn,
      wrist: p,
      hand: turn,
    };
  }
  const link: IHumanArmTrajectoryLinksLink = {
    part: 0,
    owner: "hand",
    probes: [0],
    centre: world({ x: 0, y: 0, z: 0 }),
    radius: 0,
    offset: 0,
    // The probe alone is read: the part places no collider solids.
    solids: [],
  };
  const read = prepareHumanArmTrajectoryDeepestStep(c, 0, 0, 0)(
    0,
    1,
    prepareHumanArmSweepHalfStepCarry(c, 0, 0, 0, 0),
    prepareHumanArmSweepHalfStepCarry(c, 0, 0, 1, 0),
  );
  function step(
    from: IAutoMovieVector3,
    to: IAutoMovieVector3,
  ): HumanArmTrajectorySweep.ISwept | undefined {
    return read([placed(from), placed(to)], link);
  }

  // 1. Above the long face, well inside the bounding sphere.
  const above: HumanArmTrajectorySweep.ISwept | undefined = step(
    { x: 1 / 4, y: 1 / 16 + 1 / 64, z: 0 },
    { x: 5 / 16, y: 1 / 16 + 1 / 64, z: 0 },
  );
  TestValidator.predicate(
    "a chord within its allowance of a long face is read",
    above !== undefined && nclose(above.clear, 1 / 64, ROUNDING),
  );

  // 2. Past the end, nearest the edge.
  const corner: HumanArmTrajectorySweep.ISwept | undefined = step(
    { x: 1 + 1 / 64, y: 1 / 16 + 1 / 64, z: 0 },
    { x: 1 + 1 / 64, y: 1 / 16 + 1 / 64, z: 1 / 64 },
  );
  TestValidator.predicate(
    "a chord nearest an edge is read at its distance from the edge",
    corner !== undefined && nclose(corner.clear, Math.SQRT2 / 64, ROUNDING),
  );

  // 3. Clear of the allowance.
  TestValidator.equals(
    "a chord clear of its allowance reads no sweep",
    step({ x: 1 / 4, y: 1 / 8, z: 0 }, { x: 5 / 16, y: 1 / 8, z: 0 }),
    undefined,
  );
}

/** The rounding of two half-turns and the carried chord, metres. */
const ROUNDING: number = 1e-12;
