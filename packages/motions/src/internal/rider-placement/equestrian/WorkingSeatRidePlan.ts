import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";
import { HUMAN_ARM_TRAJECTORY_SKIN } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_SKIN";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { prepareAssembleHumanPosture } from "../../body-kinematics/prepareAssembleHumanPosture";
import { prepareFitHumanPosture } from "../../body-kinematics/prepareFitHumanPosture";
import type { IFixedSeatWorkingPosturesFeedback } from "./fixedSeatWorkingPostures";
import { prepareFixedSeatGrounded } from "./prepareFixedSeatGrounded";
import type { prepareFixedSeatWorkingPostures } from "./prepareFixedSeatWorkingPostures";
import type { IWorkingSeatRidePlanPlan } from "./IWorkingSeatRidePlanPlan";
import type { Frame } from "./Frame";
import type { IWorkingSeatRidePlanWritten } from "./IWorkingSeatRidePlanWritten";
import type { IEvaluation as IHumanArmTrajectoryModelEvaluation } from "../../arm-trajectory/human-arm-trajectory-model/IEvaluation";

/**
 * The native working-seat ride. It proposes torso articulation only when
 * keeping the original feet requires it. A complete actual pair judgement and
 * both actual sole positions admit a candidate.
 */
export class WorkingSeatRidePlan implements IWorkingSeatRidePlanPlan {
  /**
   * Duration of the original ride.
   */
  readonly end: IAutoMovieMotionHumanActionPlan["end"];
  /**
   * The carrier law's named events.
   */
  readonly events: IAutoMovieMotionHumanActionPlan["events"];
  /**
   * The original ride's declared support and grip windows.
   */
  readonly contacts: IAutoMovieMotionHumanActionPlan["contacts"];
  readonly holds?: IAutoMovieMotionHumanActionPlan["holds"];
  /**
   * The original seat on which the ride ends.
   */
  readonly base?: IAutoMovieMotionHumanActionPlan["base"];
  /**
   * The native ride reader; a direct observation owns a fresh, mutable posture.
   */
  readonly posture: Reader;
  /**
   * The same selected posture and carrier frame for a composed ride action.
   */
  readonly postureWithFrame: Frame;

  constructor(
    plan: IAutoMovieMotionHumanActionPlan,
    body: IAutoMovieMotionHumanBody,
    design: Design,
    frame: Frame,
    fixedStart: number | undefined,
  ) {
    this.end = plan.end;
    this.events = plan.events;
    this.contacts = plan.contacts;
    if (plan.holds !== undefined) this.holds = plan.holds;
    this.base = plan.base;
    const select: (written: IWorkingSeatRidePlanWritten) => ISample =
      prepareSelect(body, design);
    const fixed: IFixed | undefined =
      fixedStart === undefined
        ? undefined
        : { start: fixedStart, sample: select(frame(fixedStart)) };
    const sample = (t: number): ISample =>
      fixed !== undefined && t >= fixed.start ? fixed.sample : select(frame(t));
    function owned(read: ISample): IAutoMovieMotionHumanPosture {
      return read === fixed?.sample || read.selected === true
        ? structuredClone(read.posture)
        : read.posture;
    }
    this.posture = (t: number): IAutoMovieMotionHumanPosture => owned(sample(t));
    this.postureWithFrame = (t: number): IWorkingSeatRidePlanWritten => {
      const read: ISample = sample(t);
      return {
        posture: owned(read),
        frame: read === fixed?.sample ? structuredClone(read.frame) : read.frame,
      };
    };
  }
}

/** Select the working-seat variant for one set of raw, live goals. */
function prepareSelect(
  body: IAutoMovieMotionHumanBody,
  design: Design,
): (written: IWorkingSeatRidePlanWritten) => ISample {
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(body);
  const fit: ReturnType<typeof prepareFitHumanPosture> =
    prepareFitHumanPosture(body, undefined, { assembled: true });
  const grounded: ReturnType<typeof prepareFixedSeatGrounded> =
    prepareFixedSeatGrounded(body);
  return (written: IWorkingSeatRidePlanWritten): ISample => {
    const raw: IAutoMovieMotionHumanPosture = written.posture;
    const choices: ReturnType<Design> = design(raw, written.frame);
    let feedback: IFixedSeatWorkingPosturesFeedback = { neck: false };
    let best: IAutoMovieMotionHumanPosture.IAssembled | undefined;
    let least: number = Infinity;
    for (;;) {
      const next: ReturnType<typeof choices.next> = choices.next(feedback);
      if (next.done && best === undefined) return written;
      const assembled: IAutoMovieMotionHumanPosture.IAssembled = next.done
        ? best!
        : assemble(next.value);
      const candidate: IAutoMovieMotionHumanPosture = assembled.posture;
      let violation: number = Infinity;
      let neck: boolean = false;
      const result: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
        fit(assembled, {}, {
          assess: {
            analytic: !next.done,
            inspect: (
              reading: Readonly<IHumanArmTrajectoryModelEvaluation>,
            ): void => {
              violation = reading.worst.value;
              if (reading.worst.term !== "embedded") return;
              for (const arm of reading.pairs)
                for (const pairs of arm)
                  if (pairs !== undefined)
                    for (const pair of pairs.embedded.values())
                      if (
                        (pair.bone === "head" || pair.bone === "neck") &&
                        pair.short >
                          HUMAN_ARM_TRAJECTORY_SKIN +
                            HUMAN_ARM_TRAJECTORY_TOLERANCE
                      )
                        neck = true;
            },
          },
        });
      if (
        violation <= HUMAN_ARM_TRAJECTORY_TOLERANCE &&
        grounded(candidate.limbs, result.pose)
      ) {
        return {
          posture: candidate,
          frame: written.frame,
          selected: true,
        };
      }
      if (next.done) return written;
      if (violation < least) {
        least = violation;
        best = assembled;
      }
      feedback = { neck };
    }
  };
}

type Reader = IAutoMovieMotionHumanActionPlan["posture"];

type Design = NonNullable<
  ReturnType<ReturnType<typeof prepareFixedSeatWorkingPostures>>
>;

interface ISample extends IWorkingSeatRidePlanWritten {
  readonly selected?: true;
}

interface IFixed {
  readonly start: number;
  readonly sample: ISample;
}

export type { IWorkingSeatRidePlanPlan } from "./IWorkingSeatRidePlanPlan";

export type { IWorkingSeatRidePlanWritten } from "./IWorkingSeatRidePlanWritten";

export { workingSeatRidePlanPostureOnly } from "./workingSeatRidePlanPostureOnly";

export { workingSeatRidePlanWithFrame } from "./workingSeatRidePlanWithFrame";
