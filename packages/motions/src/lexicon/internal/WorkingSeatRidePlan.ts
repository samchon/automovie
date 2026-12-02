import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPlayback,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanPreparedPlayback } from "../../perform/internal/HumanPreparedPlayback";
import { HumanArmTrajectoryModel } from "../../posture/internal/HumanArmTrajectoryModel";
import { HUMAN_ARM_TRAJECTORY_SKIN } from "../../posture/internal/HUMAN_ARM_TRAJECTORY_SKIN";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../posture/internal/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { HUMAN_BONES_FEET } from "../../posture/internal/HUMAN_BONES_FEET";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import type {
  fixedSeatWorkingPostures,
  prepareFixedSeatWorkingPostures,
} from "./fixedSeatWorkingPostures";
import { prepareFitHumanPosture } from "../../posture/internal/fitHumanPosture";
import { prepareAssembleHumanPosture } from "../../posture/internal/assembleHumanPosture";

/*
 * The native working-seat ride. It proposes torso articulation only when
 * keeping the original feet requires it. A complete actual pair judgement and
 * both actual sole positions admit a candidate. A single bare display leaf can
 * consume the very result that decided this law sample.
 */
export class WorkingSeatRidePlan implements WorkingSeatRidePlan.IPlan {
  /*
   * Duration of the original ride.
   */
  readonly end: IAutoMovieMotionHumanActionPlan["end"];
  /*
   * The carrier law's named events.
   */
  readonly events: IAutoMovieMotionHumanActionPlan["events"];
  /*
   * The original ride's declared support and grip windows.
   */
  readonly contacts: IAutoMovieMotionHumanActionPlan["contacts"];
  /*
   * The original seat on which the ride ends.
   */
  readonly base?: IAutoMovieMotionHumanActionPlan["base"];
  /*
   * The native ride reader; a direct observation owns a fresh, mutable posture.
   */
  readonly posture: Reader;
  /*
   * The same selected posture and carrier frame for a composed ride action.
   */
  readonly postureWithFrame: Frame;
  readonly #leg: number;
  readonly #design: Design;
  readonly #frame: Frame;
  readonly #assemble: ReturnType<typeof prepareAssembleHumanPosture>;
  readonly #fit: ReturnType<typeof prepareFitHumanPosture>;
  readonly #feet: ReturnType<typeof preparePoseBones>;

  constructor(
    plan: IAutoMovieMotionHumanActionPlan,
    body: IAutoMovieMotionHumanBody,
    design: Design,
    frame: Frame,
  ) {
    this.end = plan.end;
    this.events = plan.events;
    this.contacts = plan.contacts;
    this.base = plan.base;
    this.#assemble = prepareAssembleHumanPosture(body);
    this.#fit = prepareFitHumanPosture(body, undefined, { assembled: true });
    this.#feet = preparePoseBones(body, HUMAN_BONES_FEET);
    this.#leg = body.measure.thigh + body.measure.shank;
    this.#design = design;
    this.#frame = frame;
    this.posture = (
      ...args: Parameters<Reader>
    ): IAutoMovieMotionHumanPosture =>
      this.#sample(this.#frame(args[0]), WorkingSeatRidePlan.postureOnly);
    this.postureWithFrame = (t: number): WorkingSeatRidePlan.IWritten => {
      const written: WorkingSeatRidePlan.IWritten = this.#frame(t);
      return this.#sample(
        written,
        (posture: IAutoMovieMotionHumanPosture): WorkingSeatRidePlan.IWritten =>
          WorkingSeatRidePlan.withFrame(posture, written.frame),
      );
    };
    HumanPreparedPlayback.attach(this, body, {
      mode: "fitted",
      phases: [
        {
          from: 0,
          to: plan.end,
          sample: (
            ...args: Parameters<Reader>
          ): IAutoMovieMotionHumanPlayback.ISample =>
            this.#sample(
              this.#frame(args[0]),
              (
                posture: IAutoMovieMotionHumanPosture,
                solved?: IAutoMovieMotionHumanResolveHumanPosture.ISeeded,
              ): IAutoMovieMotionHumanPlayback.ISample =>
                solved === undefined
                  ? { posture }
                  : {
                      posture,
                      takeFit: ():
                        | IAutoMovieMotionHumanResolveHumanPosture.ISeeded
                        | undefined => {
                        const fit:
                          | IAutoMovieMotionHumanResolveHumanPosture.ISeeded
                          | undefined = solved;
                        solved = undefined;
                        return fit;
                      },
                    },
            ),
        },
      ],
    });
  }

  /*
   * Select the exact working-seat variant for the instantaneous demands.
   */
  #sample<T>(
    written: WorkingSeatRidePlan.IWritten,
    publish: Publish<T>,
  ): T {
    const raw: IAutoMovieMotionHumanPosture = written.posture;
    const choices: ReturnType<Design> = this.#design(raw, written.frame);
    let feedback: fixedSeatWorkingPostures.IFeedback = { neck: false };
    let best: IAutoMovieMotionHumanPosture | undefined;
    let least: number = Infinity;
    for (;;) {
      const next: ReturnType<typeof choices.next> = choices.next(feedback);
      if (next.done && best === undefined) return publish(raw);
      const candidate: IAutoMovieMotionHumanPosture = next.done
        ? best!
        : structuredClone(next.value);
      let violation: number = Infinity;
      let neck: boolean = false;
      const assembled: IAutoMovieMotionHumanPosture.IAssembled =
        this.#assemble(candidate);
      const fit: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
        this.#fit(assembled, {}, {
          assess: {
            analytic: !next.done,
            inspect: (
              reading: Readonly<HumanArmTrajectoryModel.IEvaluation>,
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
        this.#grounded(candidate, fit)
      ) {
        return publish(candidate, fit);
      }
      if (next.done) return publish(raw);
      if (violation < least) {
        least = violation;
        best = candidate;
      }
      feedback = { neck };
    }
  }

  /*
   * Check ankle and material sole at the angular resolution of this rig.
   */
  #grounded(
    raw: IAutoMovieMotionHumanPosture,
    solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded,
  ): boolean {
    const bones: IAutoMovieResolvedBones = this.#feet(solved.pose);
    const legs: readonly (readonly [
      IAutoMovieHumanLimbGoal | undefined,
      IAutoMovieResolvedBone | undefined,
    ])[] = [
      [raw.limbs.leftLeg, bones[AutoMovieEngineBoneIndex.leftFoot]],
      [raw.limbs.rightLeg, bones[AutoMovieEngineBoneIndex.rightFoot]],
    ];
    for (const [goal, placed] of legs) {
      if (!goal?.planted || !goal.contact || !goal.rotation) return false;
      const foot: IAutoMovieResolvedBone = placed!;
      const ankle: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        foot.worldPosition,
        goal.point,
      );
      const sole: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        ankle,
        AutoMovieEngineVector3.subtract(
          AutoMovieEngineQuaternion.rotateVector(
            foot.worldRotation,
            goal.contact,
          ),
          AutoMovieEngineQuaternion.rotateVector(goal.rotation, goal.contact),
        ),
      );
      const tolerance: number =
        (this.#leg + AutoMovieEngineVector3.length(goal.contact)) *
        AutoMovieEngineRomTolerance *
        AutoMovieEngineQuaternion.DEG2RAD;
      if (
        AutoMovieEngineVector3.length(ankle) > tolerance ||
        AutoMovieEngineVector3.length(sole) > tolerance
      )
        return false;
    }
    return true;
  }
}
export namespace WorkingSeatRidePlan {
  /*
   * A ride plan whose composition can sample posture and carrier together.
   */
  export interface IPlan extends IAutoMovieMotionHumanActionPlan {
    /*
     * Select a posture with the carrier frame that placed it.
     */
    postureWithFrame: Frame;
  }

  /*
   * The original posture and the exact carrier frame that placed it.
   */
  export interface IWritten {
    /*
     * The current original authoring.
     */
    posture: IAutoMovieMotionHumanPosture;
    /*
     * The carrier read used to produce that authoring.
     */
    frame: IAutoMovieRigidTransform;
  }

  /*
   * A normal ride has no use for the carrier frame after authoring.
   */
  export function postureOnly(
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanPosture {
    return posture;
  }

  /*
   * A working ride's alternative borrows the carrier frame read by its author.
   */
  export function withFrame(
    posture: IAutoMovieMotionHumanPosture,
    frame: IAutoMovieRigidTransform,
  ): IWritten {
    return { posture, frame };
  }
}
type Reader = IAutoMovieMotionHumanActionPlan["posture"];
type Design = NonNullable<
  ReturnType<ReturnType<typeof prepareFixedSeatWorkingPostures>>
>;

type Publish<T> = (
  posture: IAutoMovieMotionHumanPosture,
  solved?: IAutoMovieMotionHumanResolveHumanPosture.ISeeded,
) => T;

type Frame = (t: number) => WorkingSeatRidePlan.IWritten;
