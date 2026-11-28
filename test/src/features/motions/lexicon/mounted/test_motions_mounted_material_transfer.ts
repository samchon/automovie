import { AutoMovieArchetypeHorse } from "@automovie/archetypes";
import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";

import { sit } from "../../../../../../packages/motions/src/everyday/internal/sit";
import { HumanPropFrame } from "../../../../../../packages/motions/src/perform/internal/HumanPropFrame";
import { HumanFrame } from "../../../../../../packages/motions/src/posture/internal/HumanFrame";
import { humanFixtureBody } from "../../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../internal/motionActionContext";

/**
 * The mount's own prepared support order and settled boundary on the real tack.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines the timed support transfers and seated boundary for a mount on the actual tack geometry.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the mounted sit via the prop's posed affordances, reads near and far tread, ground and seat contact windows, and samples around seated arrival.
 * @evidence contracts/development/testing.md#independent-expectations Near tread loads by far-foot release, and the seat arrives by far tread load. Across the seated boundary the root and pitch remain within 2 mm and 0.25°.
 */
export async function test_motions_mounted_material_transfer(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const horse = AutoMovieArchetypeHorse.create(
    { withersHeight: 1.65, stirrupDrop: 0.66, tempo: 0 },
    1028,
  );
  const frame: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: AutoMovieEngineQuaternion.identity(),
  };
  const seat = AutoMovieMotionHumanObject.seat(horse, frame, "seat", "horse");
  const prop = AutoMovieMotionHumanObject.prop("horse", horse, frame);
  const reader: IAutoMovieMotionHumanPropReader = {
    prop,
    frame: () => frame,
    site: (id) => {
      const { translation, rotation } = horse.affordances.find(
        (site) => site.id === id,
      )!.frame;
      return HumanPropFrame.compose(frame, { position: translation, rotation });
    },
    snapshot: () => ({
      frame,
      posed: { affordances: horse.affordances, shapes: horse.shapes() },
    }),
  };
  const context = motionActionContext(
    body,
    { seat, hold: 0.5 },
    {
      at: HumanFrame.point(
        { origin: { ...seat.at, y: 0 }, yaw: seat.yaw },
        { x: 0.6, y: 0, z: -0.2 },
      ),
      yaw: seat.yaw,
      props: [prop],
    },
  );
  const plan = sit.plan({ ...context, prop: () => reader });
  function onto(name: string): IAutoMovieMotionHumanContactWindow | undefined {
    return plan.contacts.find(
      ({ support }) => support.kind === "prop" && support.point === name,
    );
  }
  const near = onto("leftStirrup");
  const far = onto("rightStirrup");
  const saddle = onto("seat");
  const farGround = plan.contacts.find(
    ({ part, support }) => part === "rightFoot" && support.kind === "ground",
  );
  const seated = plan.events.find(({ name }) => name === "seated");
  if (
    near === undefined ||
    far === undefined ||
    saddle === undefined ||
    farGround === undefined ||
    seated === undefined
  )
    throw new Error("The material mount did not expose all support handoffs");
  const settled = seated.share * plan.duration;
  const before = plan.posture(settled - 1e-4);
  const after = plan.posture(settled);
  const faults: string[] = [];
  if (near.from > farGround.to)
    faults.push(
      `near tread loads at ${near.from * plan.duration}s after the far toes release at ${farGround.to * plan.duration}s`,
    );
  if (saddle.from > far.from)
    faults.push(
      `far tread loads at ${far.from * plan.duration}s before the seat arrives at ${saddle.from * plan.duration}s`,
    );
  if (
    AutoMovieEngineVector3.distance(before.root, after.root) > 0.002 ||
    Math.abs(before.pitch - after.pitch) > 0.25
  )
    faults.push(
      "the prepared climb and the settled seat disagree at their shared boundary",
    );
  if (faults.length !== 0) throw new Error(faults.join(". "));
}
