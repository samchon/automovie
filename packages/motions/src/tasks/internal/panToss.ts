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
  IAutoMovieMotionHumanVariation,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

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
 * The distances, the angle and the times are declared ranges read through
 * `AutoMovieMotionHumanVariation` and `AutoMovieMotionHumanPhases`, each toss
 * its own reading; their values are provisional, missing a measured
 * kinematics of a cook's sauté toss (pan travel, lip angle and toss period).
 */
export const panToss: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanPanToss.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "panToss",
    interrupts: {},
    plan: planPanToss,
  });

/*
 * A quantity of the toss read at every skill alike (provisional, missing: a
 * measured kinematics of a cook's sauté toss).
 */
function tossed(
  key: string,
  value: number,
  unit: IAutoMovieMotionHumanVariation.IRange["unit"],
): IAutoMovieMotionHumanVariation.IRange {
  return {
    key: `panToss.${key}`,
    novice: value,
    elite: value,
    unit,
    ...(unit === "s" ? { axis: "timing" as const } : {}),
    source: {
      type: "provisional",
      missing: "a measured kinematics of a cook's sauté toss",
    },
  };
}

/*
 * The half shake, fore and aft: its travel, metres, and its time, seconds.
 */
const SHAKE: IAutoMovieMotionHumanVariation.IRange = tossed("shake", 0.03, "m");
const SHAKE_TIME: IAutoMovieMotionHumanVariation.IRange = tossed(
  "shakeTime",
  0.15,
  "s",
);

/*
 * The push forward along the hob, metres, and its time, seconds.
 */
const PUSH: IAutoMovieMotionHumanVariation.IRange = tossed("push", 0.15, "m");
const PUSH_TIME: IAutoMovieMotionHumanVariation.IRange = tossed(
  "pushTime",
  0.25,
  "s",
);

/*
 * The flick: the far lip raised, degrees, while the pan comes back and up,
 * metres, in seconds.
 */
const FLICK: IAutoMovieMotionHumanVariation.IRange = tossed(
  "flick",
  25,
  "degrees",
);
const FLICK_BACK: IAutoMovieMotionHumanVariation.IRange = tossed(
  "flickBack",
  0.08,
  "m",
);
const FLICK_LIFT: IAutoMovieMotionHumanVariation.IRange = tossed(
  "flickLift",
  0.04,
  "m",
);
const FLICK_TIME: IAutoMovieMotionHumanVariation.IRange = tossed(
  "flickTime",
  0.12,
  "s",
);

/*
 * The catch: the pan back level where it started, in seconds.
 */
const CATCH_TIME: IAutoMovieMotionHumanVariation.IRange = tossed(
  "catchTime",
  0.3,
  "s",
);

function planPanToss(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPanToss.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const params: IAutoMovieMotionHumanPanToss.IParams = context.params;
  const side: AutoMovieHumanSide = params.hand ?? "right";
  const tosses: number = AutoMovieMotionHumanRefusal.Bound.whole(
    "tosses",
    params.tosses ?? 2,
  );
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
        { name: "shake", length: { type: "range", range: SHAKE_TIME } },
        {
          name: "shaken",
          length: { type: "range", range: SHAKE_TIME },
          event: false,
        },
        ...Array.from(
          { length: tosses },
          (_: unknown, i: number): IAutoMovieMotionHumanPhases.IPhase[] => [
            { name: `push${i + 1}`, length: { type: "range", range: PUSH_TIME } },
            {
              name: `flick${i + 1}`,
              length: { type: "range", range: FLICK_TIME },
            },
            {
              name: `catch${i + 1}`,
              length: { type: "range", range: CATCH_TIME },
            },
          ],
        ).flat(),
      ],
    });
  // Each toss's distances and lip angle, read for that toss (`repeat`).
  const uses: IAutoMovieMotionHumanVariation.IUse[] = [];
  function read(
    range: IAutoMovieMotionHumanVariation.IRange,
    repeat: number,
  ): number {
    const quantified: IAutoMovieMotionHumanVariation.IQuantified =
      AutoMovieMotionHumanVariation.quantity(context, { range, repeat });
    uses.push(quantified.use);
    return quantified.value;
  }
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
  for (let k: number = 1; k <= tosses; k++) {
    const push: number = read(PUSH, k - 1);
    path.push(
      { at: `flick${k}`, pose: posed(push, 0, 0) },
      {
        at: `catch${k}`,
        pose: posed(
          push - read(FLICK_BACK, k - 1),
          read(FLICK_LIFT, k - 1),
          read(FLICK, k - 1),
        ),
      },
      {
        at: k === tosses ? "end" : `push${k + 1}`,
        pose: posed(0, 0, 0),
      },
    );
  }
  const shake: number = read(SHAKE, 0);
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanCustody.move(context, {
        phases,
        prop: params.prop,
        path: [{ at: "shaken", pose: posed(shake, 0, 0) }, ...path],
        frame,
        lead: side,
      }),
      AutoMovieMotionHumanAuthoring.part({ variations: uses }),
    ],
    decisive: "flick1",
  };
}
