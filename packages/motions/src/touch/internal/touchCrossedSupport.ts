import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTouch,
  IAutoMovieMotionHumanTouchContacts,
  IAutoMovieMotionHumanTouchStance,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanBone } from "../../body/internal/readHumanBone";
import { chooseHumanTouchStance } from "../../compose/internal/chooseHumanTouchStance";
import { motionManner } from "../../compose/internal/motionManner";
import { HUMAN_ARM_FRAME_STEP } from "../../posture/internal/HUMAN_ARM_FRAME_STEP";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { humanTimingTransport } from "../../compose/internal/humanTimingTransport";

/*
 * Shoulder assistance and transport timing for hands holding distinct body
 * sites across each other.
 */
export namespace touchCrossedSupport {
  /*
   * The endpoint branch and the minimum unscaled duration of its transport.
   */
  export interface IAttempt {
    /*
     * Whether the primary arm passes below and the second arm above.
     */
    assist: boolean;
    /*
     * The free transport time of the achieved wrist path, in seconds.
     */
    reach: number;
  }

  /*
   * Plan a supported crossing on the entry shoulders first. A refused crossing
   * can use the opposite shoulder-girdle limits.
   */
  export function plan(
    context: Context,
    build: Build,
  ): IAutoMovieMotionHumanActionPlan {
    const p: IAutoMovieMotionHumanTouch.IParams = context.params;
    const rests: readonly IAutoMovieMotionHumanTouchContacts.IDeclared[] =
      p.rests ?? [];
    if (
      p.target.kind !== "self" ||
      p.other?.kind !== "self" ||
      p.prop !== undefined ||
      (p.clear ?? 0) > 0 ||
      (p.kind !== "squeeze" && p.kind !== "hold" && p.kind !== "press") ||
      !rests.some(
        (r: IAutoMovieMotionHumanTouchContacts.IDeclared): boolean =>
          r.hand === "first" &&
          (r.on === "leftLowerArm" || r.on === "leftUpperArm"),
      ) ||
      !rests.some(
        (r: IAutoMovieMotionHumanTouchContacts.IDeclared): boolean =>
          r.hand === "other" &&
          (r.on === "rightLowerArm" || r.on === "rightUpperArm"),
      )
    )
      return build(context);

    // The crossing on the entry shoulders, then on the opposite girdle
    // limits: the law's two candidates in its order, the first that reaches
    // taken (`chooseHumanTouchStance`).
    const chosen: IAssisted = chooseHumanTouchStance<
      boolean,
      IAssisted
    >({
      candidates: [false, true],
      reach: (assist: boolean): IAssisted => ({
        assist,
        plan: build(context, { assist, reach: 0 }),
      }),
    });
    const assist: boolean = chosen.assist;
    const first: IAutoMovieMotionHumanActionPlan = chosen.plan;

    function event(name: string): number {
      return (
        first.end *
        first.events.find(
          (e: IAutoMovieMotionEvent): boolean => e.name === name,
        )!.ratio
      );
    }
    const ready: number = event("ready");
    const relax: number = event("relax");
    const bones: readonly AutoMovieHumanoidBone[] = [
      "rightHand",
      "leftHand",
    ];
    const posed = preparePoseBones(context.body, bones);
    const resolve = prepareResolveHumanPosture(context.body);
    function wrists(t: number): Wrists {
      const posture: IAutoMovieMotionHumanPosture = first.posture(t);
      const placed: IAutoMovieResolvedBones =
        posed(resolve(posture).pose);
      return [
        placed[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
        placed[AutoMovieEngineBoneIndex.leftHand]!.worldPosition,
      ];
    }
    function longest(start: number, end: number): number {
      const steps: number = Math.ceil(
        (end - start) / HUMAN_ARM_FRAME_STEP,
      );
      const arcs: [number, number] = [0, 0];
      let before: Wrists = wrists(start);
      for (let i: number = 1; i <= steps; ++i) {
        const after: Wrists = wrists(start + ((end - start) * i) / steps);
        arcs[0] += AutoMovieEngineVector3.distance(before[0], after[0]);
        arcs[1] += AutoMovieEngineVector3.distance(before[1], after[1]);
        before = after;
      }
      return Math.max(...arcs);
    }
    const reach: number = humanTimingTransport(
      Math.max(longest(0, ready), longest(relax, first.end)),
    );
    return reach * motionManner(context, p.manner).tempo > ready
      ? build(context, { assist, reach })
      : first;
  }

  /*
   * The shoulder boundary configurations for opposite over- and under-arm
   * passages, approached with the existing reach envelope.
   */
  export function girdles(
    body: IAutoMovieMotionHumanBody,
    primary: AutoMovieHumanSide,
  ): NonNullable<IAutoMovieMotionHumanTouchStance.IProps["girdles"]> {
    function bounds(side: AutoMovieHumanSide): Angles {
      const bone: AutoMovieHumanoidBone = `${side}Shoulder`;
      const range: IAutoMovieJointConstraint | null =
        AutoMovieEngineKinematics.getConstraint(
          bone,
          readHumanBone(body, bone)?.constraint ?? null,
        );
      const end: GirdlesBoundsEnd = side === primary ? "min" : "max";
      return [range?.flexion?.[end] ?? 0, range?.abduction?.[end] ?? 0, 0];
    }
    const left: Angles = bounds("left");
    const right: Angles = bounds("right");
    return (
      posture: IAutoMovieMotionHumanPosture,
      ratio: number,
    ): IAutoMovieMotionHumanPosture => {
      function at(bone: GirdlesAtBone, end: Angles): Angles {
        const was: Angles = posture.joints[bone] ?? [0, 0, 0];
        return [
          was[0] + ratio * (end[0] - was[0]),
          was[1] + ratio * (end[1] - was[1]),
          was[2],
        ];
      }
      return {
        ...posture,
        joints: {
          ...posture.joints,
          leftShoulder: at("leftShoulder", left),
          rightShoulder: at("rightShoulder", right),
        },
      };
    };
  }

  /*
   * Build and admit a touch on the specified branch.
   */
  type Build = (
    context: Context,
    attempt?: IAttempt,
  ) => IAutoMovieMotionHumanActionPlan;

  /*
   * A touch and its initial body and clock.
   */
  type Context =
    IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams>;

  /*
   * The two wrist positions in world metres.
   */
  type Wrists = readonly [IAutoMovieVector3, IAutoMovieVector3];

  /*
   * Joint angles in the rig's flexion, abduction and twist order, in degrees.
   */
  type Angles = readonly [number, number, number];

  /*
   * The branch a crossing reaches on and its plan.
   */
  interface IAssisted {
    /*
     * Whether the primary arm passes below and the second arm above.
     */
    assist: boolean;

    /*
     * The plan built on that branch.
     */
    plan: IAutoMovieMotionHumanActionPlan;
  }
}

/*
 * The alternatives of `GirdlesAtBone`'s site.
 */
type GirdlesAtBone = "leftShoulder" | "rightShoulder";

/*
 * The alternatives of `GirdlesBoundsEnd`'s site.
 */
type GirdlesBoundsEnd = "min" | "max";
