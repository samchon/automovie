import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanActions } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { prepareSupportInterval } from "../../../../../packages/motions/src/compose/locomotion/prepareSupportInterval";
import { HumanMaterialContact } from "../../../../../packages/motions/src/posture/internal/HumanMaterialContact";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";
import { prepareSupportIntervalMaterialPoint } from "../../../../../packages/motions/src/compose/locomotion/prepareSupportInterval";

/** Roundoff of composing the tested rigid frames, metres. */
const ROUNDING: number = 1e-12;

/**
 * Two achieved contacts preserve their local endpoint coordinates on the same
 * material. A point on its local +X ray turns to the world's −Z ray when the
 * material turns 90 degrees about +Y, even when the local progress is only a
 * quarter. Translating the material by (20, 4, 30) carries both that offset and
 * the material's origin. Endpoint reads keep the original achieved points.
 *
 * Scenarios:
 *
 * 1. Carry achieved endpoints on rotating and translating material.
 * 2. Clip a bearing shape, separating hovering and off-edge shapes.
 * 3. At settlement, re-read a stationary target and reuse the prepared posture
 *    while its coordinates match. A raised target changes the foot's pin from
 *    its heel socket to its toe joint.
 * 4. Settle a support plan with free arms twice. The prescribed arm motion,
 *    bearing windows, and exact stance cues agree for shuffled samples.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Support intervals retain achieved local endpoints on moving material and re-observe fixed placements at settlement. Free-arm motion stays on the authored clock through repeated preparation.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the material contact reader on two endpoints, a turned and translated frame, and hovering, penetrating and broad flat inputs. Checks reads and posture identity across settlement before changing the target's height. Samples a twice-prepared support plan out of order.
 * @evidence contracts/development/testing.md#independent-expectations Rotating the local interpolation by 90 degrees gives the world sample independently. Distances and clipping distinguish unsupported points from a bearing outline. The heel socket and toe rest translation fix the local foot points, while the two half-second stances fix the cue times and full-clock support windows.
 */
export async function test_motions_actions_support_material(): Promise<void> {
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const start: IAutoMovieRigidTransform = {
    position: { x: 1, y: 2, z: 3 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const end: IAutoMovieRigidTransform = {
    position: { x: 6, y: 2, z: 9 },
    rotation: AutoMovieEngineQuaternion.fromAxisAngle(up, 180),
  };
  const a: IAutoMovieVector3 = { x: 2, y: 2, z: 3 };
  const b: IAutoMovieVector3 = { x: 4, y: 2, z: 9 };
  const read: ReturnType<typeof prepareSupportIntervalMaterialPoint> =
    prepareSupportIntervalMaterialPoint([start, end], [a, b]);
  const between: IAutoMovieRigidTransform = {
    position: { x: 20, y: 4, z: 30 },
    rotation: AutoMovieEngineQuaternion.fromAxisAngle(up, 90),
  };
  TestValidator.predicate(
    "the destination retains the achieved endpoint",
    AutoMovieEngineVector3.distance(read(end, 1), b) <= ROUNDING,
  );
  TestValidator.predicate(
    "the local interval follows the intermediate material frame",
    AutoMovieEngineVector3.distance(read(between, 0.25), {
      x: 20,
      y: 4,
      z: 28.75,
    }) <= ROUNDING,
  );
  TestValidator.predicate(
    "reading backwards retains the achieved start",
    AutoMovieEngineVector3.distance(read(start, 0), a) <= ROUNDING,
  );

  const origin: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const radius: number = 0.125;
  const ball: IAutoMoviePhysicalShape = {
    id: "ball",
    material: "test",
    kind: "sphere",
    radius,
    transform: origin,
  };
  const square: readonly IAutoMovieVector3[] = [
    { x: -0.5, y: 0, z: -0.5 },
    { x: 0.5, y: 0, z: -0.5 },
    { x: 0.5, y: 0, z: 0.5 },
    { x: -0.5, y: 0, z: 0.5 },
  ];
  const raised: IAutoMovieRigidTransform = {
    position: { x: 3, y: 8, z: 5 },
    rotation: AutoMovieEngineQuaternion.fromAxisAngle({ x: 1, y: 0, z: 0 }, 37),
  };
  const local: IAutoMovieVector3 = { x: 0.2, y: 0.176, z: -0.35 };
  const world: IAutoMovieVector3 = HumanMaterialContact.world(
    { frame: raised, outline: square },
    local,
  );
  const tilted: ReturnType<
    typeof AutoMovieEnginePhysics.physicalShapeFaceContact
  > = AutoMovieEnginePhysics.physicalShapeFaceContact(
    { ...origin, position: world },
    ball,
    raised,
    square,
  );
  TestValidator.predicate(
    "rotating the paired frames retains local witness and radius-adjusted clearance",
    tilted !== undefined &&
      nclose(tilted.clearance, local.y - radius, ROUNDING) &&
      vclose(tilted.point, { ...local, y: 0 }, ROUNDING),
  );
  TestValidator.predicate(
    "a hovering or penetrating exterior does not convert a nominal off-edge point into contact",
    AutoMovieEnginePhysics.physicalShapeFaceContact(
      { ...origin, position: { ...local, x: 1 } },
      ball,
      origin,
      square,
    ) === undefined &&
      nclose(
        AutoMovieEnginePhysics.physicalShapeFaceContact(
          {
            ...origin,
            position: { x: 0, y: 0.1, z: 0 },
          },
          ball,
          origin,
          square,
        )!.clearance,
        -0.025,
        ROUNDING,
      ),
  );
  const box: IAutoMoviePhysicalShape = {
    id: "box",
    material: "test",
    kind: "box",
    halfExtents: { x: 0.8, y: 0.1, z: 0.3 },
    transform: origin,
  };
  const flat: ReturnType<
    typeof AutoMovieEnginePhysics.physicalShapeFaceContact
  > = AutoMovieEnginePhysics.physicalShapeFaceContact(
    { ...origin, position: { x: 0.45, y: 0.1, z: 0 } },
    box,
    origin,
    square,
  );
  TestValidator.predicate(
    "a broad flat support keeps the clipped outline rather than a point",
    flat?.patch?.length === 4 &&
      nclose(flat.clearance, 0, ROUNDING) &&
      nclose(
        Math.min(
          ...flat.patch.map((point: IAutoMovieVector3): number => point.x),
        ),
        -0.35,
        ROUNDING,
      ) &&
      nclose(
        Math.max(
          ...flat.patch.map((point: IAutoMovieVector3): number => point.x),
        ),
        0.5,
        ROUNDING,
      ),
  );

  await scenarioSettlement();
}

/* Verify the retained contact on a fixed key using the stored body's datums. */
async function scenarioSettlement(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const posture: IAutoMovieMotionHumanPosture = motionActionContext(body, {})
    .entry.posture;
  const contact: IAutoMovieMotionHumanSupport.IContact = {
    part: "leftFoot",
    kind: "bear",
  };
  let point: IAutoMovieVector3 = { x: 0.1, y: 0, z: 0 };
  let reads: number = 0;
  const interval: ReturnType<typeof prepareSupportInterval> =
    prepareSupportInterval(
      body,
      { posture, contacts: [contact], seconds: 0 },
      { posture, contacts: [contact], seconds: 1 },
      (): IAutoMovieVector3 => {
        ++reads;
        return point;
      },
      () => "heel",
    );
  const before: IAutoMovieMotionHumanPosture = interval.write(0.75, 0.75);
  const heel: IAutoMovieVector3 = body.surfaces.sockets.heelLeft.point;
  TestValidator.predicate(
    "the stationary foot holds its heel socket over the floor",
    vclose(before.limbs.leftLeg!.contact!, heel, ROUNDING),
  );

  const initialReads: number = reads;
  const revision: number = interval.revision;
  point = { ...point };
  interval.prepare();
  TestValidator.predicate(
    "settlement re-reads the pin and limb and preserves the prepared posture",
    reads === initialReads + 2 &&
      interval.revision === revision &&
      interval.write(0.25, 0.25) === before,
  );

  point.y = 0.2;
  interval.prepare();
  const raised: IAutoMovieMotionHumanPosture = interval.write(0.5, 0.5);
  const toe: IAutoMovieVector3 = body.skeleton.bones.find(
    (bone) => bone.bone === "leftToes",
  )!.rest.translation;
  TestValidator.predicate(
    "an in-place target change selects the raised contact and prepares it once",
    reads === initialReads + 4 &&
      interval.revision === revision + 1 &&
      vclose(raised.limbs.leftLeg!.contact!, toe, ROUNDING) &&
      interval.write(0.125, 0.125) === raised,
  );
  verifyFreeArmSettlement(body);
}

/* Exercise a moving unheld arm on an authored two-stance clock. */
function verifyFreeArmSettlement(body: IAutoMovieMotionHumanBody): void {
  const contacts: readonly IAutoMovieMotionHumanSupport.IContact[] = [
    { part: "leftFoot", kind: "bear" },
    { part: "rightFoot", kind: "bear" },
  ];
  const entry: IAutoMovieMotionHumanActionContext<object> = motionActionContext(
    body,
    {},
  );
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupport.IParams> =
    {
      ...entry,
      params: {
        stances: [
          {
            contacts,
            seconds: 0.5,
            event: "raise",
            prefer: {
              pitch: 0,
              roll: 0,
              joints: { leftUpperArm: [20, 10, 0] },
            },
          },
          { contacts, seconds: 0.5, event: "lower" },
        ],
      },
    };
  const plan: IAutoMovieMotionHumanActionPlan =
    AutoMovieMotionHumanActions.support.plan(context);
  const samples: readonly number[] = [
    0,
    0.25,
    0.5 - 1e-4,
    0.5,
    0.5 + 1e-4,
    0.75,
    1,
  ];
  plan.prepare!();
  const before: IAutoMovieMotionHumanPosture[] = samples.map(
    (seconds: number): IAutoMovieMotionHumanPosture => plan.posture(seconds),
  );
  plan.prepare!();
  const raised: number = before[3]!.joints.leftUpperArm![0];
  TestValidator.predicate(
    "the free arm moves while both feet and the stance cues keep their windows",
    Math.abs(raised - before[0]!.joints.leftUpperArm![0]) > 5 &&
      Math.abs(raised - before[2]!.joints.leftUpperArm![0]) < 1e-3 &&
      Math.abs(raised - before[4]!.joints.leftUpperArm![0]) < 1e-3 &&
      plan.contacts.filter(
        ({ part, from, to }) => part.endsWith("Foot") && from === 0 && to === 1,
      ).length === 2 &&
      plan.events.some(
        ({ name, share }) => name === "raise" && share === 0.5,
      ) &&
      plan.events.some(({ name, share }) => name === "lower" && share === 1),
  );
  for (const index of [6, 1, 4, 0, 3, 2, 5, 3]) {
    const base: IAutoMovieMotionHumanPosture = before[index]!;
    const current: IAutoMovieMotionHumanPosture = plan.posture(samples[index]!);
    TestValidator.predicate(
      "repeated settlement keeps the free arm and root at the same time",
      vclose(current.root, base.root, ROUNDING) &&
        current.joints.leftUpperArm!.every(
          (angle: number, axis: number): boolean =>
            nclose(angle, base.joints.leftUpperArm![axis]!, ROUNDING),
        ),
    );
  }
}
