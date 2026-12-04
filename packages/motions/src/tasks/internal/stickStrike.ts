import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareStruckSurface } from "./prepareStruckSurface";

/*
 * One full stroke of a held stick on a fixed, upward-facing surface (a drum's
 * head, a cymbal's edge), as the full stroke is taught (Vic Firth, Drumset
 * Lessons 1-2): the stick's face is raised to the stroke's height above the
 * surface, thrown down onto it, and rebounds to the same height, where it was
 * thrown from; the arm then returns to rest. The face is the held effector of
 * one arm (`AutoMovieMotionHumanReach.arm`), whose trajectory runs through the
 * raised point, the surface and the raised point again as one trajectory, so the
 * face reverses at the surface without stopping before it; the stick stays in
 * the hand (`AutoMovieMotionHumanCustody.carry`) and is the act's tool, its
 * face the working point (`AutoMovieMotionHumanCustody.tool`). The raise, the
 * throw, the rebound and the return are free-space movements timed over the
 * face's travel at the performer's skill; the stroke's height scatters from
 * stroke to stroke as a struck tool's amplitude does (Bril et al. 2010), read
 * through `AutoMovieMotionHumanVariation.quantity`.
 *
 * Events: `ready` with the face raised, `contact1` as it meets the surface,
 * `recover` as the arm starts back; `contact1` is decisive.
 *
 * Refusals: `parameter` on `stick` or the surface's axis for an empty subject;
 * `affordance` on the surface's axis for a surface that is not fixed, still
 * and facing straight up; `affordance` on `prop` when the hand does not hold
 * the stick (`AutoMovieMotionHumanCustody.carry`); `affordance` on `point` for
 * a stick without `grip` and `face` sites (`AutoMovieMotionHumanCustody.tool`).
 */
export function stickStrike(
  context: IAutoMovieMotionHumanActionContext,
  props: stickStrike.IProps,
): IAutoMovieMotionHumanPrepared {
  const { hand, stick, struck } = props;
  if (stick.length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "stick",
      value: stick,
      reason: "the stroke requires a drumstick subject",
      fix: "name the held drumstick",
    });
  if (struck.subject.length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: struck.axis,
      value: struck.subject,
      reason: `the stroke requires a ${struck.axis} subject`,
      fix: `name the fixed ${struck.axis}`,
    });
  if (
    prepareStruckSurface(context.prop(struck.subject), struck.site)(
      context.offset,
    ) === undefined
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: struck.axis,
      value: struck.subject,
      reason: `the stroke requires a fixed, still, upward-facing ${struck.site} surface`,
      fix: `stage an upright ${struck.axis} as a fixed prop`,
    });
  const face: IAutoMovieMotionHumanEffector = {
    type: "held",
    prop: stick,
    site: "face",
  };
  const surface: IAutoMovieMotionFrameTarget = {
    type: "site",
    entity: struck.subject,
    site: struck.site,
  };
  // Bind the raised point in the admitted upright frame for the travel
  // measure, the throw and the rebound.
  const height: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: HEIGHT });
  const raised: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: AutoMovieMotionHumanFrame.prepareAt(context, {
      target: {
        type: "offset",
        of: surface,
        transform: {
          position: { x: 0, y: height.value, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
    })(0),
  };
  const travel: number = AutoMovieMotionHumanReach.prepareMeasure(context, {
    limb: hand === "left" ? "leftArm" : "rightArm",
    side: hand,
    target: raised,
    effector: face,
  })(0).travel;
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "raise",
          length: { type: "transport", reach: travel },
          event: false,
        },
        // The throw down and the rebound, each a free-space move of the
        // stroke's height.
        {
          name: "ready",
          length: { type: "transport", reach: height.value },
        },
        {
          name: "contact1",
          length: { type: "transport", reach: height.value },
        },
        { name: "recover", length: { type: "transport", reach: travel } },
      ],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanReach.arm(context, {
        phases,
        side: hand,
        stages: [
          {
            type: "goal",
            goal: { effector: face, target: raised },
            start: "ready",
          },
          {
            type: "goal",
            goal: { effector: face, target: surface },
            start: "contact1",
          },
          {
            type: "goal",
            goal: { effector: face, target: raised },
            start: "recover",
          },
        ],
        back: "end",
      }),
      AutoMovieMotionHumanCustody.carry(context, {
        phases,
        prop: stick,
        sides: [hand],
        start: "start",
        end: "end",
      }),
      AutoMovieMotionHumanCustody.tool(context, {
        prop: stick,
        side: hand,
        tip: "face",
        from: "grip",
      }),
      prepareHumanPart({ variations: [height.use] }),
    ],
    decisive: "contact1",
  });
}
export namespace stickStrike {
  /** What one stroke strikes, with what. */
  export interface IProps {
    /** The hand that already grips the stick. */
    hand: AutoMovieHumanSide;
    /** The held stick's subject, declaring `grip` and `face` sites. */
    stick: string;
    /** The struck prop. */
    struck: IStruck;
  }

  /** The fixed prop a stroke strikes and its upward-facing surface. */
  export interface IStruck {
    /** The prop's subject. */
    subject: string;
    /** Its surface contact's id (`head`, `edge`). */
    site: string;
    /** The parameter naming the prop, for refusals (`drum`, `cymbal`). */
    axis: string;
  }
}

/*
 * The face's height above the surface at the top of a full stroke, metres,
 * scattered stroke to stroke as a struck tool's amplitude is.
 */
const HEIGHT: IAutoMovieMotionHumanVariation.IRange = {
  key: "stickStrike.height",
  novice: 0.25,
  elite: 0.25,
  unit: "m",
  source: {
    type: "provisional",
    missing: "a measured stick-tip height of a snare full stroke",
  },
  scatter: [0.12, 0.03],
};
