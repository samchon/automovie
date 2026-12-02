import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFlight,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { vclose } from "../../internal/vclose";

/**
 * Pins the first descending wrist crossing from a declared launch support.
 *
 * Scenarios:
 * 1. Read a named bearing plane once at the action's film origin.
 * 2. Use an asymmetric entry key to pick the leading wrist and place its pose.
 * 3. Keep one timed event, the velocity and both foot releases on one clock.
 * 4. Refuse an unknown support and a flight whose apex cannot reach the plane.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify support binding, crossing, clock and refusal behavior.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the exported Flight command on a stored body and an in-memory launch prop.
 * @evidence contracts/development/testing.md#independent-expectations The displayed key offsets and the uniform-gravity position and rate equations predict the result within one nanometre and one nanosecond.
 */
export async function test_motions_authoring_water_entry(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const height: number = 1.8;
  const offset: number = 6;
  const reads: number[] = [];
  const frame: IAutoMovieRigidTransform = {
    position: { x: 0, y: height - 0.125, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const prop: IAutoMovieMotionHumanProp = {
    subject: "board",
    frame,
    points: {
      deck: { point: { x: 0, y: 0.125, z: 0 }, normal: { x: 0, y: 1, z: 0 } },
    },
    motion: (film: number): IAutoMovieRigidTransform => {
      reads.push(film);
      return frame;
    },
  };
  const support: IAutoMovieMotionHumanFlight.IWaterEntry["support"] = {
    kind: "prop",
    subject: "board",
    point: "deck",
  };
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      at: { x: 0, y: height, z: 0 },
      offset,
      props: [prop],
      supports: [
        { part: "leftFoot", kind: "plant", support },
        { part: "rightFoot", kind: "plant", support },
      ],
    },
  );
  const takeoff: IAutoMovieMotionHumanPosture = {
    ...context.entry.posture,
    joints: {},
    limbs: {},
  };
  const shape: IAutoMovieMotionHumanPosture = {
    ...takeoff,
    pitch: 176,
    joints: {
      leftUpperArm: [173, 7, 0],
      rightUpperArm: [173, 7, 0],
      leftLowerArm: [70, 0, 0],
      rightLowerArm: [5, 0, 0],
    },
  };
  const props: IAutoMovieMotionHumanFlight.IWaterEntry = {
    support,
    water: 0.25,
    release: 0.4,
    takeoff,
    shape,
    velocity: { x: 0.75, y: 2.4, z: 1.25 },
    gravity: 8,
  };
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  const takeoffBones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    display(takeoff),
  );
  const shapeBones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    display(shape),
  );
  const origin: IAutoMovieVector3 =
    takeoffBones[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const wrist: IAutoMovieVector3 =
    shapeBones[AutoMovieEngineBoneIndex.rightHand]!.worldPosition;
  const shapeHips: IAutoMovieVector3 =
    shapeBones[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const wristOffset: number = wrist.y - shapeHips.y;
  const drop: number = origin.y + wristOffset - props.water;
  const gravity: number = props.gravity!;
  const duration: number =
    (props.velocity.y + Math.sqrt(props.velocity.y ** 2 + 2 * gravity * drop)) /
    gravity;
  function hipsAfter(seconds: number): IAutoMovieVector3 {
    return {
      x: origin.x + props.velocity.x * seconds,
      y: origin.y + props.velocity.y * seconds - (gravity * seconds ** 2) / 2,
      z: origin.z + props.velocity.z * seconds,
    };
  }
  const prepared: IAutoMovieMotionHumanFlight.IWaterEntryPrepared =
    AutoMovieMotionHumanFlight.prepareWaterEntry(context, props);
  const bracket = "bracket" in prepared ? prepared.bracket : undefined;
  TestValidator.predicate(
    "the flight hit bracket encloses the descending wrist crossing on the action clock",
    typeof bracket === "object" &&
      bracket !== null &&
      "start" in bracket &&
      typeof bracket.start === "number" &&
      "end" in bracket &&
      typeof bracket.end === "number" &&
      bracket.start <= props.release + duration + 1e-12 &&
      bracket.end >= props.release + duration - 1e-12 &&
      bracket.start <= prepared.time &&
      prepared.time <= bracket.end &&
      bracket.end - bracket.start <= 1e-9,
  );
  const placed: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    display(prepared.posture),
  );
  const tolerance: number = 1e-9;
  TestValidator.equals(
    "the right wrist leads the bent left arm",
    prepared.hand,
    "rightHand",
  );
  TestValidator.predicate(
    "the entry posture places the leading wrist on the water plane",
    nclose(prepared.point.y, props.water, tolerance) &&
      vclose(
        placed[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
        prepared.point,
        tolerance,
      ) &&
      placed[AutoMovieEngineBoneIndex.leftHand]!.worldPosition.y > props.water,
  );
  TestValidator.predicate(
    "one entry event and two foot plants share the action clock",
    prepared.event.name === "waterEntry" &&
      nclose(
        prepared.time * prepared.event.ratio,
        props.release + duration,
        tolerance,
      ) &&
      prepared.contacts.length === 2 &&
      prepared.contacts.every(
        (contact) =>
          contact.support.kind === "prop" &&
          contact.support.point === "deck" &&
          nclose(contact.end * prepared.time, props.release, tolerance),
      ),
  );
  TestValidator.predicate(
    "entry has the ballistic hips position and downward velocity",
    vclose(prepared.hips, hipsAfter(duration), tolerance) &&
      vclose(
        prepared.velocity,
        {
          x: props.velocity.x,
          y: props.velocity.y - gravity * duration,
          z: props.velocity.z,
        },
        tolerance,
      ) &&
      prepared.velocity.y < 0,
  );
  TestValidator.predicate(
    "parabola samples replay on action seconds",
    vclose(
      prepared.hipsAt(props.release + duration / 2),
      hipsAfter(duration / 2),
      tolerance,
    ) &&
      vclose(prepared.hipsAt(props.release), origin, tolerance),
  );
  TestValidator.equals(
    "the support is read once at film origin",
    reads,
    [offset],
  );

  const missing: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanFlight.prepareWaterEntry(context, {
        ...props,
        support: { kind: "prop", subject: "missing", point: "deck" },
      }),
  );
  TestValidator.equals("unknown support refusal", missing?.axis, "support");
  const unreachable: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanFlight.prepareWaterEntry(context, {
        ...props,
        takeoff: {
          ...takeoff,
          root: { ...takeoff.root, y: takeoff.root.y - drop - 0.2 },
        },
        velocity: { ...props.velocity, y: 0 },
      }),
  );
  TestValidator.equals(
    "a crossing above the apex is refused",
    unreachable?.axis,
    "launch apex above entry plane",
  );
}
