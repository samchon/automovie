import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesEntered,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { readHumanSide } from "../motion-compiler/composition/readHumanSide";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import type { IPhaseTimingMeasured } from "./IPhaseTimingMeasured";
import { measurePhaseMember } from "./measurePhaseMember";

/**
 * The time from this action's start to an instant `interval` after an event of
 * the action it was entered from, and the phase's share of it.
 *
 * Another family, or one that publishes no such event or struck with no such
 * limb, takes `otherwise`. An
 * instant that has already passed takes `least`, or `otherwise` without it.
 */
export function measurePhaseEntered(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  length: IAutoMovieMotionHumanPhasesEntered,
): IAutoMovieResult<IPhaseTimingMeasured, IAutoMovieMotionError, null> {
  const share: number = length.share ?? 1;
  if (!(share > 0 && share <= 1))
    return refuseHumanMotion({
      kind: "parameter",
      performer: context.subject,
      axis: `${axis}.share`,
      value: share,
      feasible: { kind: "range", minimum: 0, maximum: 1, unit: "" },
      reason: "a phase takes a share of the time above 0 and up to 1",
      fix: "give the share as a fraction of the whole",
    }, context.offset);
  const from: IAutoMovieMotionHumanEntryState.IFrom | undefined = context.entry.from;
  const event: number | undefined =
    from?.family === length.family
      ? from.motion.events.find(({ name }): boolean => name === length.event)?.time
      : undefined;
  if (from === undefined || event === undefined) return otherwise();
  let interval: IAutoMovieMotionHumanPhases.Length = 0;
  let side: ReturnType<typeof readHumanSide> | undefined;
  if (typeof length.interval === "object" && "limb" in length.interval) {
    const { limb, side: rule, same, alternating }: IAutoMovieMotionHumanPhasesEntered.IByLimb =
      length.interval;
    const before: AutoMovieHumanSide | undefined = acted(from, limb);
    if (before === undefined) return otherwise();
    side = readHumanSide(context, rule, `${axis}.interval.side`);
    if (!side.success) return side;
    interval = side.value === before ? same : alternating;
  } else if (length.interval !== undefined) interval = length.interval;
  const after: ReturnType<typeof measurePhaseMember> = measurePhaseMember(
    context,
    `${axis}.interval`,
    interval,
  );
  const prior: readonly NonNullable<typeof side>[] = side === undefined ? [] : [side];
  if (!after.success) return withContactWarnings(after, ...prior);
  const left: number =
    from.offset + event + after.value.duration - context.offset;
  if (length.least === undefined && left < 0) return otherwise();
  return withContactWarnings<IAutoMovieResult<IPhaseTimingMeasured, IAutoMovieMotionError, null>>(
    {
      success: true,
      value: {
        duration: share * Math.max(length.least ?? 0, left),
        uses: after.value.uses,
      },
    },
    ...prior,
    after,
  );

  function otherwise(): IAutoMovieResult<IPhaseTimingMeasured, IAutoMovieMotionError, null> {
    const own: ReturnType<typeof measurePhaseMember> = measurePhaseMember(
      context,
      `${axis}.otherwise`,
      length.otherwise,
    );
    return own.success
      ? { ...own, value: { ...own.value, duration: share * own.value.duration } }
      : own;
  }
}

/** The side whose arm or leg the action struck with; none when no such limb did. */
function acted(
  from: IAutoMovieMotionHumanEntryState.IFrom,
  limb: IAutoMovieMotionHumanPhasesEntered.IByLimb["limb"],
): AutoMovieHumanSide | undefined {
  const own: RegExp =
    limb === "hand"
      ? /^(left|right)(UpperArm|LowerArm|Hand)$/
      : /^(left|right)(UpperLeg|LowerLeg|Foot|Toes)$/;
  for (const { bone } of from.motion.weapons) {
    const side: string | undefined = own.exec(bone)?.[1];
    if (side === "left" || side === "right") return side;
  }
  return undefined;
}
