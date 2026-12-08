import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStrikingAdvance,
  IAutoMovieMotionHumanSword,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareOffset } from "../../hand-placement/human-hand/prepareOffset";
import { prepareStrikingBladeShoulder } from "../../striking-blade/prepareStrikingBladeShoulder";
import { readStrikingTargetLine } from "../../striking-target/readStrikingTargetLine";
import { prepareStrikingAdvanceStance } from "../../striking-travel/prepareStrikingAdvanceStance";
import { readStrikingAdvanceTravel } from "../../striking-travel/readStrikingAdvanceTravel";
import { HUMAN_SWORD_REACH } from "./HUMAN_SWORD_REACH";

/**
 * Read an attack's target, line and advance: the target named, or with none a
 * stand-in opponent of the performer's own measure whose sternum lies
 * straight ahead at the arm's `REACH`, the hand's and the landing part's span
 * from the shoulder, the centre of the fencing target; and with no advance
 * named the least that reaches.
 */
export function humanSwordAim(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSword.IAttack>,
  s: IAutoMovieMotionHumanSword.ISetup,
  span: number,
): IAutoMovieMotionHumanSword.IAim {
  const p: IAutoMovieMotionHumanSword.IAttack = context.params;
  const root: IAutoMovieVector3 = context.entry.posture.root;
  const given: IAutoMovieVector3 | undefined =
    p.target === undefined
      ? undefined
      : context.prepareAim(p.target)(context.offset).point;
  const line: IAutoMovieVector3 = readStrikingTargetLine(
    root,
    given ??
      AutoMovieEngineVector3.add(
        root,
        s.world({ out: 0, up: 0, forward: 1 }),
      ),
    context.entry.posture.yaw,
  );
  const yaw: number = AutoMovieEngineVector3.heading(line);

  // The arm reaches a target `span` nearer than the held thing's landing
  // part, and the hand from the wrist to the grip nearer again: the target
  // lies within reach where it is no farther from the shoulder than `REACH`
  // of the arm, the hand and that span together. The arm's own bound is
  // read at the wrist (`prepareReachableStrikingRoll`), so a choice that
  // left the hand out took no advance for a target the wrist fell short of.
  const hand: number = AutoMovieEngineVector3.length(
    prepareOffset(context.body, s.tool.side, "grip")().point,
  );
  function within(
    candidate: IAutoMovieMotionHumanStrikingAdvance.Advance,
    travel: number = readStrikingAdvanceTravel(context, candidate),
  ): boolean {
    return (
      given === undefined ||
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(
          given,
          prepareStrikingBladeShoulder(
            context,
            s.tool.side,
            candidate,
            line,
            travel,
          ),
        ),
      ) -
        span -
        hand <=
        HUMAN_SWORD_REACH * s.arm
    );
  }

  // With no advance named, the least one that reaches: none, step, lunge.
  const advance: IAutoMovieMotionHumanStrikingAdvance.Advance =
    p.advance ?? (within("none") ? "none" : within("step") ? "step" : "lunge");

  // An advance carries the body no farther than brings the target within
  // that reach: a lunge with a long blade at a near target is a short one.
  // The least travel that reaches is bisected on the advance's own posture;
  // one that reaches nothing at its full travel keeps it, and the arm's
  // reach then refuses.
  const full: number = readStrikingAdvanceTravel(context, advance);
  let travel: number = full;
  if (given !== undefined && advance !== "none" && within(advance, full)) {
    let lo: number = 0;
    let hi: number = full;
    if (within(advance, 0)) hi = 0;
    else
      for (let i: number = 0; i < HUMAN_SWORD_TRAVEL_BISECTIONS; i++) {
        const mid: number = (lo + hi) / 2;
        if (within(advance, mid)) hi = mid;
        else lo = mid;
      }
    travel = hi;
  }
  const reach: IAutoMovieVector3 = prepareStrikingBladeShoulder(
    context,
    s.tool.side,
    advance,
    line,
    travel,
  );
  const m: IAutoMovieMotionHumanActionContext["body"]["measure"] =
    context.body.measure;
  const drop: number = m.chestHeight - m.shoulderHeight;
  const far: number = HUMAN_SWORD_REACH * s.arm + hand + span;
  return {
    target:
      given ??
      AutoMovieEngineVector3.add(
        reach,
        s.world(
          {
            out: 0,
            up: drop,
            forward: Math.sqrt(Math.max(0, far * far - drop * drop)),
          },
          yaw,
        ),
      ),
    line,
    yaw,
    advance,
    travel,
    reach,
    posture:
      advance === "none"
        ? context.entry.posture
        : prepareStrikingAdvanceStance(context, s.tool.side, line)(travel, null),
  };
}

/**
 * The bisections of an advance's travel down to the least that reaches: the
 * full travel's 2^-20, under a micrometre.
 */
const HUMAN_SWORD_TRAVEL_BISECTIONS: number = 20;
