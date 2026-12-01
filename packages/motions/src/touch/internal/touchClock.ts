import type {
  AutoMovieHumanSide,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTouch,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieMotionHumanTouchForm,
  IAutoMovieMotionHumanVariation,
  IAutoMovieMotionManner,
  IAutoMovieMotionTarget,
  IAutoMovieVector3,
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { humanTouchEffectorPoint } from "../../compose/internal/humanTouchEffectorPoint";
import { HUMAN_TOUCH_FORM_FORMS } from "../../compose/internal/HUMAN_TOUCH_FORM_FORMS";
import { humanTouchFormPeriod } from "../../compose/internal/humanTouchFormPeriod";
import { motionClock } from "../../compose/internal/motionClock";
import type { touchCrossedSupport } from "./touchCrossedSupport";
import type { touchHold } from "./touchHold";
import { touchReach } from "./touchReach";
import type { touchRegion } from "./touchRegion";
import { humanTimingSeconds } from "../../compose/internal/humanTimingSeconds";
import { humanTimingTransport } from "../../compose/internal/humanTimingTransport";

/*
 * A touch's clock (`touch`): the reach takes the free-space transport time of
 * the farther hand's distance to its region at the entry, and at least as long
 * as the arms need to keep within the audit's travel bound (`touchReach`); the
 * stroke repeats `count` times at the form's period (or a given repetition's),
 * holds, and returns in the reach's time, the manner scaling the whole.
 * Parameter prepared: The touch's prepared values.
 * Returns: The clock.
 */
export function touchClock(
  prepared: touchClock.IPrepared,
): IAutoMovieMotionClock {
  const {
    context,
    bones,
    hands,
    region,
    effector,
    attempt,
    reached,
    laid,
    kind,
    count,
    hold,
    repeated,
  }: touchClock.IPrepared = prepared;
  const body = context.body;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;

  // The reach's length: the farther hand's distance to its region at the entry.
  let far: number = 0;
  for (const [side, target] of hands) {
    const at: IAutoMovieVector3 = region(target)(entry, 0).point;
    const from: IAutoMovieVector3 = humanTouchEffectorPoint(
      body,
      bones,
      side,
      effector,
    );
    far = Math.max(
      far,
      Math.hypot(at.x - from.x, at.y - from.y, at.z - from.z),
    );
  }
  // At least as long as the arms need to keep within the audit's travel bound.
  const reach: number = Math.max(
    attempt?.reach ?? 0,
    humanTimingTransport(far),
    touchReach.duration(
      body,
      context.entry.pose,
      reached,
      hands,
      effector,
      region,
      laid,
    ),
  );
  const repetition: number =
    repeated ??
    humanTouchFormPeriod(
      body,
      kind,
      humanTimingSeconds(
        HUMAN_TOUCH_FORM_FORMS[kind].period,
      ),
    );
  return touchClock.phrase(context, {
    reach,
    stroke: count * repetition,
    hold,
    manner: context.params.manner,
  });
}

/*
 * Companion types of touchClock.
 */
export namespace touchClock {
  /* The common contact clock and the variation choices that timed it. */
  export interface IContact extends IAutoMovieMotionClock {
    variations?: readonly IAutoMovieMotionHumanVariation.IUse[];
  }

  /* A reach, optional contact stroke, hold and return on one clock. */
  export interface IPhrase {
    reach: IAutoMovieMotionHumanPhases.Length;
    stroke?: number;
    hold: number;
    manner?: IAutoMovieMotionManner;
    fixed?: boolean;
    contactEvents?: boolean;
  }

  /* Time the phrase on Phases and retain the published contact event names. */
  export function phrase(
    context: IAutoMovieMotionHumanActionContext,
    props: IPhrase,
  ): IContact {
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      manner: props.manner,
      phases: [
        { name: "approach", length: props.reach, fixed: props.fixed },
        { name: "ready", length: 0 },
        { name: "strokeStart", length: props.stroke ?? 0, fixed: props.fixed },
        { name: "stroke", length: 0 },
        {
          name: "strokeEnd",
          length: props.hold,
          still: props.fixed !== true,
          fixed: props.fixed,
        },
        { name: "relax", length: props.reach, fixed: props.fixed },
      ],
    });
    const instants: IAutoMovieMotionClock["instants"] =
      phases.clock.instants.filter((instant) => instant.name !== "approach");
    return {
      ...motionClock(
        phases.duration,
        props.contactEvents === true
          ? [
              ...instants,
              { name: "contact", seconds: phases.clock.at("ready") },
              { name: "part", seconds: phases.clock.at("relax") },
            ]
          : instants,
      ),
      ...(phases.uses === undefined ? {} : { variations: phases.uses }),
    };
  }

  /*
   * What the touch's plan prepared before its clock.
   */
  export interface IPrepared {
    /*
     * The touch's context.
     */
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams>;

    /*
     * The entry's bones, a presented arm's as presented.
     */
    bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>;

    /*
     * Each touching hand and its region.
     */
    hands: [AutoMovieHumanSide, IAutoMovieMotionTarget][];

    /*
     * A region at a second, on the posture as the stance leans it.
     */
    region: (
      target: IAutoMovieMotionTarget,
    ) => ReturnType<ReturnType<typeof touchRegion.reader>>;

    /*
     * The touching part of the hand.
     */
    effector: IAutoMovieMotionHumanTouchEffector.IEffector;

    /*
     * The crossed-support attempt this plan is, if any.
     */
    attempt: touchCrossedSupport.IAttempt | undefined;

    /*
     * The posture the arms are solved on at plan time.
     */
    reached: IAutoMovieMotionHumanPosture;

    /*
     * Each hand's layout on its region.
     */
    laid: touchHold.Lay;

    /*
     * The touch's kind.
     */
    kind: IAutoMovieMotionHumanTouchForm.Kind;

    /*
     * The stroke's repetitions.
     */
    count: number;

    /*
     * The hold after the strokes, seconds.
     */
    hold: number;

    /*
     * A given repetition's length, seconds, replacing the form's.
     */
    repeated: number | undefined;
  }
}
