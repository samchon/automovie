import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStrikingRecord,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { prepareLimbOffer } from "../motion-compiler/offer/prepareLimbOffer";

/** A limb offered to the compiler's contact resolution over a window. */
interface IWeaponOffer<Instant extends string> {
  phases: IAutoMovieMotionHumanPhases<Instant>;
  weapon: { type: "limb"; limb: AutoMovieHumanLimb };
  start: Instant;
  end: Instant;
  record?: () => IAutoMovieMotionHumanStrikingRecord.IRecord;
  telegraph?: number;
}

/**
 * Offer a striking limb to the joint contact resolution over a window, and
 * ride the stopped limb on the body it meets.
 */
export function weaponOffer<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IWeaponOffer<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const opened: number = props.phases.time(props.start);
  const closed: number = props.phases.time(props.end);
  if (closed <= opened)
    return humanValidationFailure(context, [{
      kind: "parameter",
      axis: "end",
      value: props.end,
      feasible: {
        kind: "range",
        minimum: opened,
        maximum: null,
        unit: "s",
        open: "minimum",
      },
      reason: `the weapon's window closes at ${closed.toFixed(3)} s, not after it opens at ${opened.toFixed(3)} s`,
      fix: "name a closing instant after the opening one",
    }], closed);
  return {
    success: true,
    value: prepareLimbOffer(context, {
      limb: props.weapon.limb,
      start: opened,
      end: closed,
      ...(props.record === undefined ? {} : { record: props.record }),
      ...(props.telegraph === undefined ? {} : { telegraph: props.telegraph }),
    }),
  };
}
