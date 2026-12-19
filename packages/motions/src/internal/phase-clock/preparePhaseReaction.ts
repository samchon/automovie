import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhasesReaction,
  IAutoMovieMotionHumanVariation,
  IAutoMovieRandom,
  IAutoMovieReactionTimeDistribution,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import type { IHumanAnswerDecision } from "../motion-compiler/timing/IHumanAnswerDecision";
import { decideHumanAnswer } from "../motion-compiler/timing/decideHumanAnswer";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { varyQuantity as varyHumanQuantity } from "../motion-compiler/variation/varyQuantity";
import { varyReaction as varyHumanReaction } from "../motion-compiler/variation/varyReaction";
import { reaction as drawReaction } from "../striking-timing/human-skill/reaction";
import type { IPhaseTimingAnchor } from "./IPhaseTimingAnchor";
import { findPhaseEvent } from "./findPhaseEvent";
import { measurePhaseMember } from "./measurePhaseMember";

/**
 * A phase that lasts until the performer answers another placed action.
 *
 * The reaction time is ex-Gaussian (Hohle 1965), kept between its 1 % and 99 %
 * points: 2.326 deviations below the mean, and above it 2.326 deviations plus
 * the tail's own 99 % point, `tail * ln 100`.
 */
export function preparePhaseReaction(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  length: IAutoMovieMotionHumanPhasesReaction,
): IAutoMovieResult<IPhaseTimingAnchor, IAutoMovieMotionError, null> {
  const placed: ReturnType<typeof context.action> = context.action(length.against);
  if (!placed.success) return placed;
  const found: ReturnType<typeof findPhaseEvent> = findPhaseEvent(
    context,
    axis,
    placed.value,
    length.event,
  );
  if (!found.success) return withContactWarnings(found, placed);
  const event: IAutoMovieMotionEvent = found.value;
  const movement: ReturnType<typeof measurePhaseMember> = measurePhaseMember(
    context,
    `${axis}.movement`,
    length.movement,
  );
  if (!movement.success) return withContactWarnings(movement, placed);
  const launch: number = placed.value.offset;
  const hit: number = launch + event.time;
  const free: number = context.offset;
  if (movement.value.duration <= 0)
    return withContactWarnings(refuseHumanMotion({
      kind: "parameter",
      performer: context.subject,
      axis: `${axis}.movement`,
      value: movement.value.duration,
      feasible: { kind: "range", minimum: 0, maximum: null, unit: "s", open: "minimum" },
      reason: "an answer takes a positive time",
      fix: "give the answering movement's time above 0 seconds",
    }, free), placed, movement);
  if (event.time <= 0 || hit < free)
    return withContactWarnings(refuseHumanMotion({
      kind: "parameter",
      performer: context.subject,
      axis: `${axis}.event`,
      value: hit,
      feasible: {
        kind: "range",
        minimum: Math.max(launch, free),
        maximum: null,
        unit: "s",
      },
      reason: `"${event.name}" comes at ${hit.toFixed(3)} s, before it can be answered`,
      fix: "open the answer before that event, at the other action's start",
    }, hit), placed, movement);

  const random: IAutoMovieRandom = context.random("defence");
  const uses: IAutoMovieMotionHumanVariation.IUse[] = [...movement.value.uses];
  const read = (range: IAutoMovieMotionHumanVariation.IRange): number => {
    const quantity: IAutoMovieMotionHumanVariation.IQuantified = varyHumanQuantity(
      context,
      { range },
    );
    uses.push(quantity.use);
    return quantity.value;
  };
  let reaction: number;
  let reactions: readonly [number, number];
  let leads: readonly [number, number] = [0, 0];
  if (length.reading === undefined) {
    const seen: IAutoMovieMotionHumanVariation.IReacted = varyHumanReaction(
      context,
      { sense: "seen", stimulus: length.against },
    );
    uses.push(...seen.uses);
    reaction = seen.delay;
    reactions = [reaction, reaction];
  } else {
    const law: IAutoMovieReactionTimeDistribution = {
      mu: read(length.reading.mean),
      sigma: read(length.reading.deviation),
      tau: read(length.reading.tail),
    };
    leads = [read(length.reading.lead.least), read(length.reading.lead.most)];
    reactions = [
      law.mu - 2.326 * law.sigma,
      law.mu + 2.326 * law.sigma + law.tau * Math.log(100),
    ];
    reaction = Math.min(
      reactions[1],
      Math.max(reactions[0], drawReaction(law, random)),
    );
  }
  const decision: IHumanAnswerDecision = decideHumanAnswer(
    {
      launch,
      hit,
      telegraph: placed.value.motion.weapons.find(
        ({ telegraph }): boolean => telegraph !== undefined,
      )?.telegraph ?? 0,
      movement: movement.value.duration,
      earliest: free,
      reaction,
      reactions,
      leads,
      ...(length.outcome === undefined ? {} : { outcome: length.outcome }),
    },
    random,
  );
  if (!decision.success)
    return withContactWarnings(refuseHumanMotion({
      kind: "parameter",
      performer: context.subject,
      axis: "outcome",
      value: length.outcome,
      feasible: { kind: "alternatives", values: decision.reachable },
      reason: `plausible timing leaves the answer a margin in [${decision.margins[0].toFixed(3)}, ${decision.margins[1].toFixed(3)}] s, which is never ${length.outcome}`,
      fix: "ask for one of the outcomes listed, or change what sets the timing: the other action's telegraph or the performer's proficiency",
    }, launch), placed, movement);
  const start: number = decision.start - context.offset;
  return withContactWarnings<IAutoMovieResult<IPhaseTimingAnchor, IAutoMovieMotionError, null>>(
    {
      success: true,
      value: {
        uses,
        measure: (
          opening: number,
        ): IAutoMovieResult<number, IAutoMovieMotionError, null> => ({
          success: true,
          value: Math.max(0, start - opening),
        }),
      },
    },
    placed,
    movement,
  );
}
