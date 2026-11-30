import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPanToss,
  IAutoMovieMotionHumanPhases,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { HumanBound } from "../../law/internal/HumanBound";

/*
 * Tossing food in a held sauté pan, standing at the stove (America's Test
 * Kitchen, "How to flip food in a skillet"): a short shake frees the food;
 * then each toss pushes the pan forward along the hob, flicks its far lip up
 * so the food climbs the sloped far wall and turns over, and pulls the pan
 * back, level, to catch it. The pan stays in the hand that holds its handle
 * (`AutoMovieMotionHumanCustody.move`), its poses given in the performer's own
 * frame from where the pan is held as the action enters, minimum-jerk between
 * them. Events: `shake`, `push<k>`, `flick<k>`, `catch<k>`.
 *
 * The distances, the angle and the times are provisional, missing: a measured
 * kinematics of a cook's sauté toss (pan travel, lip angle and toss period).
 */
export const panToss: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPanToss.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "panToss",
    interrupts: {},
    plan: planPanToss,
  });

/*
 * The shake's fore-and-aft travel, metres, and its time, seconds
 * (provisional).
 */
const SHAKE: number = 0.03;
const SHAKE_TIME: number = 0.3;

/*
 * The push forward along the hob, metres, and its time, seconds
 * (provisional).
 */
const PUSH: number = 0.15;
const PUSH_TIME: number = 0.25;

/*
 * The flick: the far lip raised, degrees, while the pan comes back and up,
 * metres, in seconds (provisional).
 */
const FLICK: number = 25;
const FLICK_BACK: number = 0.08;
const FLICK_LIFT: number = 0.04;
const FLICK_TIME: number = 0.12;

/*
 * The catch: the pan back level where it started, in seconds (provisional).
 */
const CATCH_TIME: number = 0.3;

function planPanToss(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPanToss.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const params: IAutoMovieMotionHumanPanToss.IParams = context.params;
  const side: AutoMovieHumanSide = params.hand ?? "right";
  const tosses: number = HumanBound.whole("tosses", params.tosses ?? 2);
  // The performer's own frame: +X its left, +Y up, +Z ahead.
  const frame: IAutoMovieMotionFrameTarget = { type: "root" };
  // Where the pan is held as the action enters, in that frame.
  const rest: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.relative(
    context,
    { target: { type: "root", entity: params.prop }, in: frame, seconds: 0 },
  );
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "shake", length: SHAKE_TIME / 2 },
        { name: "shaken", length: SHAKE_TIME / 2, event: false },
        ...Array.from(
          { length: tosses },
          (_: unknown, i: number): IAutoMovieMotionHumanPhases.IPhase[] => [
          { name: `push${i + 1}`, length: PUSH_TIME },
          { name: `flick${i + 1}`, length: FLICK_TIME },
          { name: `catch${i + 1}`, length: CATCH_TIME },
          ],
        ).flat(),
      ],
    });
  // A pose of the pan moved along the frame's axes and its far lip raised
  // (turned about the frame's +X so the far edge, ahead, rises).
  function posed(
    ahead: number,
    up: number,
    lip: number,
  ): IAutoMovieRigidTransform {
    const raise: IAutoMovieQuaternion = AutoMovieEngineQuaternion.fromAxisAngle(
      { x: 1, y: 0, z: 0 },
      -lip,
    );
    return {
      position: {
        x: rest.position.x,
        y: rest.position.y + up,
        z: rest.position.z + ahead,
      },
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(raise, rest.rotation),
      ),
    };
  }
  const path: IAutoMovieMotionHumanCustody.IKey<string>[] = [
    // The shake: forward and back to the rest, the food freed.
    { at: "push1", pose: posed(0, 0, 0) },
  ];
  for (let k: number = 1; k <= tosses; k++)
    path.push(
      { at: `flick${k}`, pose: posed(PUSH, 0, 0) },
      { at: `catch${k}`, pose: posed(PUSH - FLICK_BACK, FLICK_LIFT, FLICK) },
      {
        at: k === tosses ? "end" : `push${k + 1}`,
        pose: posed(0, 0, 0),
      },
    );
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanCustody.move(context, {
        phases,
        prop: params.prop,
        path: [{ at: "shaken", pose: posed(SHAKE, 0, 0) }, ...path],
        frame,
        lead: side,
      }),
    ],
    decisive: "flick1",
  };
}
