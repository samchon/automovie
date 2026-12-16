import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffectorHand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanTrace,
  IAutoMovieMotionHumanWipe,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDefaults } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanDominance } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrace } from "../../primitives/human/authoring/contact/AutoMovieMotionHumanTrace";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import { prepareHumanBaseWithPart } from "../part-composition/prepareHumanBaseWithPart";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { composeWipe } from "./composeWipe";

/**
 * Wiping a table, counter or other level surface with the flat palm in
 * circles, standing before it.
 *
 * The palm is laid flat at the point nearest the entry root
 * and goes round the circle `count` times (three when the author
 * names none, `wipe.count`), its radius a quarter of the forearm
 * (`wipe.radiusShare`), then returns. `AutoMovieMotionHumanReach.arm` traces
 * the circle. `AutoMovieMotionHumanReach.trajectory` plans the approach and
 * withdrawal so the forearm clears the body. `repeat.speed`, measured on a
 * two-way tool stroke, supplies a provisional pace for the wipe. The circle
 * lies level about the patch's middle, with the fingers turned inward
 * from the reaching shoulder. A patch beyond the standing arm is leaned into
 * by the act's one lean (recourse `lean`), the circle's farthest point kept
 * within the arm's reach with the elbow flexed at least the defaults'
 * `reach.margin` (30 degrees, Morrey et al. 1981). The palm plants on the
 * surface's support over the stroke. The preferred working height lies 200
 * to 250 mm below the elbow (Li, Chang and Zhang 2024, Sensors 24:7056); the
 * law accepts any reachable height and the author places the surface.
 *
 * Events: `ready` and `strokeStart` as the palm lands, `strokeEnd` and
 * `relax` as it lifts.
 *
 * Refusals: `parameter` on `count` for a count that is not a whole number of
 * at least 1; `reach` on the circle's goal or points beyond the lean's reach
 * (`AutoMovieMotionHumanReach.arm`), or an approach or withdrawal that the arm
 * cannot make clear (`AutoMovieMotionHumanReach.trajectory`).
 *
 * Not yet: leaning on the counter with the free hand (Iwakiri et al. 2007), a
 * held cloth as a prop, and the task sequences (dishwashing, laundry, bed
 * making) that chain this with the grasp, affordance and bend laws.
 */
export function wipe(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWipe.IParams>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const params: IAutoMovieMotionHumanWipe.IParams = context.params;
  const side: AutoMovieHumanSide = AutoMovieMotionHumanDominance.hand(
    context,
    params.hand,
  );
  function defaulted(
    key: IAutoMovieMotionHumanDefault.INumericValue["key"],
  ): IAutoMovieMotionHumanDefault.INumbered {
    return AutoMovieMotionHumanDefaults.number(context, { key });
  }
  const counted: IAutoMovieMotionHumanDefault.INumbered | undefined =
    params.count === undefined ? defaulted("wipe.count") : undefined;
  const turns: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "count",
    params.count ?? counted!.value,
    { kind: "range", minimum: 1, maximum: null, unit: "", whole: true },
  );
  if (!turns.success) return humanValidationFailure(context, turns.errors);
  // The fingers point into the patch and the wrist stays on the hand's side.
  const point: ReturnType<ReturnType<typeof context.prepareAim>> = context.prepareAim(params.on)(
    context.offset,
  );
  if (!point.success) return point;
  const placement: ReturnType<typeof AutoMovieMotionHumanFrame.of> =
    AutoMovieMotionHumanFrame.of(context, {
      target: { kind: "point", at: point.value.point, frame: "world" },
      facing: { type: "inward", side },
    });
  if (!placement.success) return withContactWarnings(placement, point);
  const frame: IAutoMovieMotionFrameTarget = placement.value;
  const radius: IAutoMovieMotionHumanDefault.INumbered =
    defaulted("wipe.radiusShare");
  const path: IAutoMovieMotionHumanTrace.IPath = {
    type: "circle",
    radius: radius.value * context.body.measure.forearm,
    start: "near",
    turns: turns.value,
  };
  const palm: IAutoMovieMotionHumanEffectorHand = {
    type: "hand",
    side,
    surface: "palm",
  };
  const opening: ReturnType<typeof AutoMovieMotionHumanTrace.start> = AutoMovieMotionHumanTrace.start(
    context,
    { path, frame },
  );
  if (!opening.success) return withContactWarnings(opening, point, placement);
  const start: IAutoMovieMotionFrameTarget = opening.value;
  const measured: ReturnType<ReturnType<typeof AutoMovieMotionHumanReach.prepareMeasure>> = AutoMovieMotionHumanReach.prepareMeasure(context, {
      limb: `${side}Arm`,
      side,
      target: start,
      effector: palm,
    })(0);
  if (!measured.success) return withContactWarnings(measured, point, placement, opening);
  const travel: number = measured.value.travel;
  const speed: IAutoMovieMotionHumanDefault.INumbered =
    defaulted("repeat.speed");
  const length: ReturnType<typeof AutoMovieMotionHumanTrace.length> = AutoMovieMotionHumanTrace.length(
    context,
    { path, frame, speed: speed.value },
  );
  if (!length.success) return withContactWarnings(length, point, placement, opening, measured);
  const duration: number = length.value;
  const support: IAutoMovieMotionHumanContactWindow["support"] =
    params.on.kind === "prop"
      ? { kind: "prop", subject: params.on.subject }
      : { kind: "ground" };
  // The moving phases already apply the action tempo. A pace refusal
  // changes their clock, not the patch, entry wrist or stroke geometry.
  return AutoMovieMotionHumanPhases.preparePaced(context, prepare);

  function prepare(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWipe.IParams>,
  ): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
    const timed: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<string, string>> =
      AutoMovieMotionHumanPhases.sequenceResult(context, {
        ...(params.manner === undefined ? {} : { manner: params.manner }),
        phases: [
          {
            name: "reach",
            length: { type: "transport", reach: travel },
            event: false,
          },
          {
            name: "strokeStart",
            length: duration,
          },
          { name: "strokeEnd", length: { type: "transport", reach: travel } },
        ],
        names: { strokeStart: "ready", strokeEnd: "relax" },
      });
    if (!timed.success) return withContactWarnings(timed, point, placement, opening, measured, length);
    const phases: IAutoMovieMotionHumanPhases<string> = timed.value;
    const stroke: ReturnType<typeof AutoMovieMotionHumanReach.prepareArm> = AutoMovieMotionHumanReach.prepareArm(
      context,
      {
        phases,
        side,
        stages: [
          {
            type: "trace",
            path,
            frame,
            effector: palm,
            align: "contact",
            start: "strokeStart",
            end: "strokeEnd",
          },
        ],
        start: "start",
        back: "end",
        // The elbow at least strain among the places the trunk allows: the
        // entry's own bend side, from a hanging arm, drops the elbow onto the
        // hip and the circle's near point ends inside it.
        elbow: { type: "strain" },
        recourse: ["lean"],
        shape: "flat",
      },
    );
    const base: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanBase.entered(
      context,
      { phases },
    );
    const preparedWarnings: readonly IAutoMovieMotionError[] =
      withContactWarnings(stroke, point, placement, opening, measured, length, timed).warnings ?? [];
    if (!stroke.success)
      return prepareHumanBaseWithPart(context, {
        clocks: [phases],
        parts: [base, { ...stroke, ...(preparedWarnings.length === 0 ? {} : { warnings: preparedWarnings }) }],
      });
    const traced: IAutoMovieMotionHumanPreparedPart = joinHumanParts([
      ...stroke.value.base,
      stroke.value.part,
    ]);
    return composeWipe(context, {
      base,
      traced,
      side,
      phases,
      support,
      defaults: [
        ...(counted === undefined ? [] : [counted.use]),
        radius.use,
        speed.use,
      ],
      warnings: preparedWarnings,
      transport: (goal: IAutoMovieMotionHumanReach.ITracedGoal): ReturnType<typeof AutoMovieMotionHumanReach.trajectory> =>
        AutoMovieMotionHumanReach.trajectory(context, goal),
    });
  }
}
