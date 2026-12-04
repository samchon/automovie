import { AutoMovieEngineBoneIndex, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanTouch,
  IAutoMovieMotionHumanTouchContacts,
  IAutoMovieMotionEvent,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieVector3,
} from "@automovie/interface";
import { chooseHumanTouchStance } from "../touch-placement/chooseHumanTouchStance";
import { humanTimingTransport } from "../../compose/internal/humanTimingTransport";
import { motionManner } from "../../compose/internal/motionManner";
import { HUMAN_ARM_FRAME_STEP } from "../../posture/internal/HUMAN_ARM_FRAME_STEP";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import type { IHumanTouchCrossedSupportAttempt } from "./IHumanTouchCrossedSupportAttempt";

/**
 * Plan a supported crossing on the entry shoulders first. A refused crossing
 * can use the opposite shoulder-girdle limits.
 */
export function planHumanTouchCrossedSupport(
  context: HumanTouchCrossedSupportContext,
  build: BuildHumanTouchCrossedSupport,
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
  const chosen: IHumanTouchCrossedSupportAssistance = chooseHumanTouchStance<
    boolean,
    IHumanTouchCrossedSupportAssistance
  >({
    candidates: [false, true],
    reach: (assist: boolean): IHumanTouchCrossedSupportAssistance => ({
      assist,
      plan: build(context, { assist, reach: 0 }),
    }),
  });
  const assist: boolean = chosen.assist;
  const first: IAutoMovieMotionHumanActionPlan = chosen.plan;

  function event(name: string): number {
    return (
      first.events.find(
        (e: IAutoMovieMotionEvent): boolean => e.name === name,
      )!.time
    );
  }
  const ready: number = event("ready");
  const relax: number = event("relax");
  const bones: readonly AutoMovieHumanoidBone[] = ["rightHand", "leftHand"];
  const posed = preparePoseBones(context.body, bones);
  const resolve = prepareResolveHumanPosture(context.body);
  function wrists(t: number): HumanTouchCrossedSupportWrists {
    const posture: IAutoMovieMotionHumanPosture = first.posture(t);
    const placed: IAutoMovieResolvedBones =
      posed(resolve(posture).pose);
    return [
      placed[AutoMovieEngineBoneIndex.rightHand]!.worldPosition,
      placed[AutoMovieEngineBoneIndex.leftHand]!.worldPosition,
    ];
  }
  function longest(start: number, end: number): number {
    const steps: number = Math.ceil((end - start) / HUMAN_ARM_FRAME_STEP);
    const arcs: [number, number] = [0, 0];
    let before: HumanTouchCrossedSupportWrists = wrists(start);
    for (let i: number = 1; i <= steps; ++i) {
      const after: HumanTouchCrossedSupportWrists = wrists(start + ((end - start) * i) / steps);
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
 * Build and admit a touch on the specified branch.
 */
type BuildHumanTouchCrossedSupport = (
  context: HumanTouchCrossedSupportContext,
  attempt?: IHumanTouchCrossedSupportAttempt,
) => IAutoMovieMotionHumanActionPlan;

/*
 * A touch and its initial body and clock.
 */
type HumanTouchCrossedSupportContext =
  IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams>;

/*
 * The two wrist positions in world metres.
 */
type HumanTouchCrossedSupportWrists = readonly [IAutoMovieVector3, IAutoMovieVector3];

/*
 * The branch a crossing reaches on and its plan.
 */
interface IHumanTouchCrossedSupportAssistance {
  /*
   * Whether the primary arm passes below and the second arm above.
   */
  assist: boolean;

  /*
   * The plan built on that branch.
   */
  plan: IAutoMovieMotionHumanActionPlan;
}
