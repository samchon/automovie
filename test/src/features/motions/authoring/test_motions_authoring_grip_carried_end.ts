import { AutoMovieArchetypeBox } from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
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
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { motionHumanGripChoice } from "../../../../../packages/motions/src/compose/internal/motionHumanGripChoice";
import {
  prepareHumanGraspTarget,
} from "../../../../../packages/motions/src/compose/internal/prepareHumanGraspTarget";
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
  const handle: IAutoMovieMotionHumanGrasp.ITarget = prepareHumanGraspTarget(
    context,
    "carton",
    "left",
  )(0);

  // The handle's axis in the chosen hand's frame: a turn about the bar keeps
  // it, a tilt moves it by less than a quarter turn, and the other end
  // reverses it.
  function axis(rides: readonly IAutoMovieRigidTransform[]): IAutoMovieVector3 {
    const chosen: ReturnType<typeof motionHumanGripChoice> = motionHumanGripChoice(
      context,
      {
        prop: "carton",
        site: "left",
        side: "right",
        time: 0,
        ...(rides.length === 0 ? {} : { rides }),
      },
    );
    return AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(chosen.wrist.rotation),
      handle.axis,
    );
  }
  const turnAboutUp: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  function carried(turn: number): IAutoMovieRigidTransform {
    return {
      position: { x: 0, y: LIFT, z: 0 },
      rotation: turnAboutUp(turn),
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

  function displayedAxis(ride?: IAutoMovieRigidTransform): IAutoMovieVector3 {
    const performance = new AutoMovieMotionHumanPerformance({
      seed: "grip-carried-end",
      performers: [{
        subject: "actor",
        body,
        at: { x: 0.57, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      }],
      props: [carton],
      composition: AutoMovieMotionHumanChain.subject("actor").play({
        name: "takeCarton",
        params: {},
        template: (action) => {
          const phases = AutoMovieMotionHumanPhases.sequence(action, {
            phases: [
              { name: "approach", length: 0.6, fixed: true, event: false },
              { name: "close", length: 0.5, fixed: true, event: false },
              { name: "carry", length: 0.4, fixed: true, event: false },
            ],
          });
          return AutoMovieMotionHumanAuthoring.prepare(action, {
            phases,
            base: AutoMovieMotionHumanBase.entered(action, { phases }),
            parts: [AutoMovieMotionHumanGrip.on(action, {
              phases,
              time: "close",
              side: "right",
              target: { type: "site", entity: "carton", site: "left" },
              stages: ride === undefined ? [] : [{
                type: "goal",
                start: "carry",
                goal: {
                  effector: { type: "held", prop: "carton" },
                  target: {
                    type: "world",
                    transform: AutoMovieEngineRigidTransform.prepareCompose(ride)(carton.frame),
                  },
                },
              }],
            })],
          });
        },
      }).node,
    });
    const read = performance.preparePerformer("actor").prepareBones([
      "rightHand",
    ]);
    const wrist = read(0.6)[AutoMovieEngineBoneIndex.rightHand]!;
    const bar = carton.affordances!.find((site) => site.id === "left")!;
    const rotation = AutoMovieEngineQuaternion.multiply(
      carton.frame.rotation,
      bar.frame.rotation,
    );
    return AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(wrist.worldRotation),
      AutoMovieEngineQuaternion.rotateVector(rotation, { x: 1, y: 0, z: 0 }),
    );
  }
  const displayed = displayedAxis();
  TestValidator.predicate(
    "the displayed wrist takes the opposite end for the lift",
    AutoMovieEngineVector3.dot(displayed, displayedAxis(carried(0))) < 0,
  );
  TestValidator.predicate(
    "the displayed wrist keeps its end for the turned lift",
    AutoMovieEngineVector3.dot(displayed, displayedAxis(carried(90))) > 0,
  );
}

/* The workbench's height, metres. */
const BENCH: number = 0.9;

/* The carton's lift after its shared carry, metres. */
const LIFT: number = 0.06;
