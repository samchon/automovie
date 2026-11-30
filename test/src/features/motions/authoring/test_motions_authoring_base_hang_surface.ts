import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * A hang's hold may bear on a frame offset from the floor under a point: an
 * inclined plate above the floor, such as a starting block's face when no block
 * is staged. The plate is read once, at the act's start, its origin the contact
 * point and its +Y the normal the foot presses against.
 *
 * An m-average performer stands at the origin facing +Z. One stance at `on`
 * holds the left foot on a plate 0.3 m ahead of the left ankle and 0.12 m up,
 * tilted 30° back toward the performer, and the right foot on the floor under
 * where it stands.
 *
 * Scenarios:
 *
 * 1. The left foot's contact window bears on the ground from `on` to the end, as
 *    the right foot's does.
 * 2. The left toes reach the plate within 1 cm and its normal within 12°, both at
 *    `on` and at the end. The right toes stay over their floor point.
 * 3. The plate is fixed: the left toes stand at the same place at `on` and at the
 *    end within the same centimetre.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the plate, the windows and the placement bound.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the hang through the public base owner and reads its contact windows and posed toes.
 * @evidence contracts/development/testing.md#independent-expectations The expected places are the plate frame's origin and the floor point, and the windows' shares are the stance instant over the phases' duration.
 */
export async function test_motions_authoring_base_hang_surface(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "reach", length: 1, event: false },
      { name: "on", length: 0.5, still: true },
    ],
  });
  const left: IAutoMovieVector3 = context.entry.feet.left.ankle;
  const right: IAutoMovieVector3 = context.entry.feet.right.ankle;
  // A turn about +X by -30 degrees tilts the plate's +Y back toward -Z.
  const half: number = (-30 * Math.PI) / 360;
  const tilt: IAutoMovieQuaternion = {
    x: Math.sin(half),
    y: 0,
    z: 0,
    w: Math.cos(half),
  };
  const plateUnder: IAutoMovieVector3 = { x: left.x, y: 0, z: left.z + 0.3 };
  const plate: IAutoMovieVector3 = { ...plateUnder, y: 0.12 };
  const holds: IAutoMovieMotionHumanBase.IHold[] = [
    {
      effector: { type: "foot", side: "left" },
      target: {
        type: "offset",
        of: { type: "surface", under: plateUnder },
        transform: { position: { x: 0, y: plate.y, z: 0 }, rotation: tilt },
      },
      step: true,
    },
    {
      effector: { type: "foot", side: "right" },
      target: { type: "surface", under: { x: right.x, y: 0, z: right.z } },
    },
  ];
  const plan: IAutoMovieMotionHumanActionPlan = AutoMovieMotionHumanBase.hang(
    context,
    {
      phases,
      stances: [{ at: "on", holds }],
    },
  );
  const on: number = phases.at("on");
  const share: number = on / phases.duration;
  const windows = (
    part: "leftFoot" | "rightFoot",
  ): IAutoMovieMotionHumanContactWindow[] =>
    plan.contacts.filter(
      (w: IAutoMovieMotionHumanContactWindow): boolean => w.part === part,
    );
  TestValidator.predicate(
    "both feet bear on the ground from on to the end",
    (["leftFoot", "rightFoot"] as const).every((part) =>
      windows(part).some(
        (w) =>
          w.support.kind === "ground" &&
          Math.abs(w.from - share) <= 1e-9 &&
          w.to === 1,
      ),
    ),
  );
  const toes = (
    seconds: number,
    side: "left" | "right",
  ): IAutoMovieRigidTransform =>
    AutoMovieMotionHumanFrame.at(context, {
      target: { type: "link", link: `${side}Toes` },
      seconds,
      before: plan.posture,
    });
  const floor: IAutoMovieVector3 = { x: right.x, y: 0, z: right.z };
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    tilt,
    { x: 0, y: 1, z: 0 },
  );
  const localUp: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(toes(0, "left").rotation),
    { x: 0, y: 1, z: 0 },
  );
  const positions = [on, phases.duration].map((t: number) => {
    const raised: IAutoMovieRigidTransform = toes(t, "left");
    const level: IAutoMovieVector3 = toes(t, "right").position;
    return {
      raised: AutoMovieEngineVector3.distance(raised.position, plate),
      level: Math.hypot(level.x - floor.x, level.z - floor.z),
      alignment: AutoMovieEngineVector3.dot(
        normal,
        AutoMovieEngineQuaternion.rotateVector(raised.rotation, localUp),
      ),
    };
  });
  TestValidator.predicate(
    `the left toes align to the plate and the right stay over the floor point (${JSON.stringify(positions)})`,
    positions.every(
      ({ raised, level, alignment }) =>
        raised <= 0.01 && level <= 0.01 && alignment >= Math.cos(Math.PI / 15),
    ),
  );
  TestValidator.predicate(
    "the plate stays where it was read",
    AutoMovieEngineVector3.distance(
      toes(on, "left").position,
      toes(phases.duration, "left").position,
    ) <= 0.01,
  );
}
