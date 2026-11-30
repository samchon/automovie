import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanHoldHandles,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Keep both of a walker's hands on a moving implement's two handles, as a
 * ploughman holds a walking plough.
 *
 * An overlay on the walk underneath (`Base.entered`), which keeps the steps
 * and the trunk. Each hand grips its handle where the implement has it at
 * every second (`AutoMovieMotionHumanGrip.on`, the arm's one planned
 * trajectory onto the moving site, the digits closing on its solid), from the
 * start until `handlesOn`, holds it, opens at `handlesOff` and is back on the
 * walk's arm swing by the end. The reach and the release take `transition`
 * seconds each, the hold the rest of `duration`.
 *
 * Refused: `parameter` on `transition` when the reach and the release do not
 * leave a hold (`transition` not above 0, or twice it not below `duration`);
 * `base` on `carrier` with no walk underneath; and `Grip.on`'s refusals for a
 * handle the implement does not declare or the arm cannot reach.
 */
export const HumanHoldHandles: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanHoldHandles> =
  AutoMovieMotionHumanAuthoring.law({
    name: "holdHandles",
    overlay: true,
    interrupts: {},
    plan: act,
  });

/*
 * Reach both handles, hold them and let go over the walk.
 * Parameter context: The implement, its handles and the times.
 * Returns: The act.
 * When the times leave no hold or no walk carries the overlay.
 */
function act(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHoldHandles>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const {
    on,
    left = "leftHandle",
    right = "rightHandle",
    duration,
    transition,
  } = context.params;
  if (!(transition > 0) || !(2 * transition < duration))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "transition",
      value: transition,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: duration / 2,
        unit: "s",
        open: "both",
      },
      reason: "the reach and the release leave no hold between them",
      fix: "give a transition above 0 and shorter than half the duration",
    });
  if (context.carrier === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "carrier",
      value: context.entry.base.kind,
      reason: "the handles are held over a walk that owns the steps",
      fix: "put holdHandles over an authored walk",
    });
  const phases: IAutoMovieMotionHumanPhases<HandlesInstant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "reach", length: transition, fixed: true },
        { name: "held", length: duration - 2 * transition, still: true },
        { name: "letGo", length: transition, fixed: true },
      ],
      names: { held: "handlesOn", letGo: "handlesOff" },
    });
  const handles: Readonly<Record<AutoMovieHumanSide, string>> = {
    left,
    right,
  };
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: (["left", "right"] as const).map(
      (side: AutoMovieHumanSide): IAutoMovieMotionHumanAuthoring.IPart =>
        AutoMovieMotionHumanGrip.on(context, {
          phases,
          target: { type: "site", entity: on, site: handles[side] },
          side,
          at: "held",
          release: "letGo",
          back: "end",
        }),
    ),
  };
}

/*
 * The hold's phase instants: the reach from the start, the hold from `held`,
 * the release from `letGo`.
 */
type HandlesInstant = "start" | "reach" | "held" | "letGo" | "end";
