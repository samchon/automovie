import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanBase } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanPhases } from "../../../../../packages/motions/src/authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../../../../packages/motions/src/law/AutoMovieMotionHumanRefusal";
import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * A hold that states a friction bears only inside its friction cone: while it
 * carries the body before any grip, the line from its effector to the hips
 * may lean off the hold's outward normal by at most `atan(friction)`.
 *
 * An m-average performer stands at the origin facing +Z before a fixed wall
 * 0.4 m ahead whose face is an affordance facing the performer (-Z). Its left
 * foot steps onto the face 0.5 m up while the right foot stays on the floor,
 * a wall step: the line from the planted toes up and back to the hips leans
 * well over 45 degrees off the face's normal, since the hips stand higher above
 * the wall foot than they stand back from the wall.
 *
 * Scenarios:
 *
 * 1. With a friction of 10 (a cone of 84 degrees) the wall step is planned.
 * 2. With a friction of 0.1 (a cone of 5.7 degrees) it is refused as a `base`
 *    refusal on `stances[1].holds[0].friction`, feasible from the lean's
 *    tangent up.
 * 3. A floor hold with no friction is never checked: the same wall step with
 *    the friction left out is planned.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the staged wall, the cone each friction gives and the refusal axis.
 * @evidence contracts/development/testing.md#behavioral-verification Plans the hang through the base owner on a typed wall prop and reads its refusal.
 * @evidence contracts/development/testing.md#independent-expectations The cones are atan of the stated frictions, and the wall step's lean exceeds the narrow cone and lies inside the wide one by the staging's geometry.
 */
export async function test_motions_authoring_base_hang_friction(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const face: IAutoMovieAffordance = {
    id: "face",
    kind: "surface",
    extent: null,
    width: 2,
    frame: {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
  };
  const wall: IAutoMovieMotionHumanProp = {
    subject: "wall",
    frame: {
      position: { x: 0, y: 0, z: 0.4 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
    points: {},
    fixed: true,
    affordances: [face],
  };
  const placed: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { props: [wall] },
  );
  const context: IAutoMovieMotionHumanActionContext = {
    ...placed,
    prop: (name: string): IAutoMovieMotionHumanPropReader => ({
      ...placed.prop(name),
      site: (): IAutoMovieRigidTransform => wall.frame,
    }),
  };
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "set" | "step" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "set", length: 0.4 },
      { name: "step", length: 0.6 },
    ],
  });
  // The face's outward normal is -Z: +Y turned -90 degrees about +X.
  const half: number = Math.SQRT1_2;
  function wallStep(
    friction: number | undefined,
  ): IAutoMovieMotionHumanBase.IHangStance<string>[] {
    const floor = (side: "left" | "right"): IAutoMovieMotionHumanBase.IHold => ({
      effector: { type: "foot", side },
      target: {
        type: "surface",
        under: { x: side === "left" ? 0.1 : -0.1, y: 0, z: 0.1 },
      },
    });
    return [
      { at: "set", holds: [floor("left"), floor("right")] },
      {
        at: "step",
        holds: [
          {
            effector: { type: "foot", side: "left" },
            target: {
              type: "offset",
              of: { type: "site", entity: "wall", site: "face" },
              transform: {
                position: AutoMovieEngineVector3.add(
                  { x: 0.1, y: 0.5, z: 0 },
                  { x: 0, y: 0, z: -0.03 },
                ),
                rotation: { x: -half, y: 0, z: 0, w: half },
              },
            },
            ...(friction === undefined ? {} : { friction }),
          },
          floor("right"),
        ],
      },
    ];
  }
  TestValidator.predicate(
    "a wide cone admits the wall step",
    AutoMovieMotionHumanBase.hang(context, { phases, stances: wallStep(10) })
      .duration > 0,
  );
  const error: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () => AutoMovieMotionHumanBase.hang(context, { phases, stances: wallStep(0.1) }),
  );
  TestValidator.predicate(
    "a narrow cone refuses it on the hold's friction",
    error?.kind === "base" &&
      error.axis === "stances[1].holds[0].friction" &&
      error.feasible?.kind === "range" &&
      error.feasible.minimum !== null &&
      error.feasible.minimum > 0.1,
  );
  TestValidator.predicate(
    "an unstated friction is not checked",
    AutoMovieMotionHumanBase.hang(context, {
      phases,
      stances: wallStep(undefined),
    }).duration > 0,
  );
}
