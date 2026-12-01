import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanObject } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { motionHumanGripChoice } from "../../../../../packages/motions/src/compose/internal/motionHumanGripChoice";
import { humanGraspTarget } from "../../../../../packages/motions/src/compose/internal/HumanGrasp";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";

/**
 * A straight bar carried on to a later placement is taken by its other end
 * where the carry of its declared end cannot turn the hand there within the
 * forearm's and the wrist's ranges, and by its declared end otherwise.
 *
 * Scenarios:
 *
 * 1. The right hand takes a carton's side handle carried up 6 cm, the
 *    carton's own lift after a shared carry, which leaves the declared end's
 *    hand turn unmade: the bar runs through the hand the other way than with
 *    no carry.
 * 2. Carried up 6 cm and turned a quarter turn, a carry the declared end makes,
 *    the bar runs through the hand as with no carry.
 */
export async function test_motions_authoring_grip_carried_end(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const carton: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "carton",
    AutoMovieArchetypeBox.create({
      width: 0.43,
      height: 0.33,
      depth: 0.36,
      sideHandles: true,
    }),
    { at: { x: 0, y: BENCH, z: 0.394 }, yaw: 1.5 },
  );
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    { at: { x: 0.57, y: 0, z: 0 }, props: [carton] },
  );
  const handle: IAutoMovieMotionHumanGrasp.ITarget = humanGraspTarget(
    context,
    "carton",
    "left",
    0,
  );

  // The handle's axis in the chosen hand's frame: a turn about the bar keeps
  // it, a tilt moves it by less than a quarter turn, and the other end
  // reverses it.
  function axis(rides: readonly IAutoMovieRigidTransform[]): IAutoMovieVector3 {
    const chosen: motionHumanGripChoice.IChosen = motionHumanGripChoice(
      context,
      {
        prop: "carton",
        site: "left",
        side: "right",
        seconds: 0,
        ...(rides.length === 0 ? {} : { rides }),
      },
    );
    return AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(chosen.wrist.rotation),
      handle.axis,
    );
  }
  function carried(turn: number): IAutoMovieRigidTransform {
    return {
      position: { x: 0, y: LIFT, z: 0 },
      rotation: AutoMovieEngineQuaternion.fromAxisAngle(
        { x: 0, y: 1, z: 0 },
        turn,
      ),
    };
  }
  const declared: IAutoMovieVector3 = axis([]);
  const lifted: number = AutoMovieEngineVector3.dot(
    axis([carried(0)]),
    declared,
  );
  const turned: number = AutoMovieEngineVector3.dot(
    axis([carried(90)]),
    declared,
  );
  TestValidator.predicate(
    `a lift the declared end cannot carry takes the other end (axis dot ${lifted.toFixed(3)})`,
    lifted < 0,
  );
  TestValidator.predicate(
    `a carry the declared end makes keeps it (axis dot ${turned.toFixed(3)})`,
    turned > 0,
  );
}

/* The workbench's height, metres. */
const BENCH: number = 0.9;

/* The carton's lift after its shared carry, metres. */
const LIFT: number = 0.06;
