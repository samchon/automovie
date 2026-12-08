import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanTrace,
  IAutoMovieMotionHumanWipe,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanDominance } from "../../authoring/AutoMovieMotionHumanDominance";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrace } from "../../authoring/AutoMovieMotionHumanTrace";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { balanced } from "./balanced";
import { cut } from "./cut";

/**
 * Wiping a table, counter or other level surface with the flat palm in
 * circles, standing before it.
 *
 * The palm is laid flat on the patch's circle at the point nearest the
 * performer and goes round the circle `count` times (three when the author
 * names none, `wipe.count`), its radius a quarter of the forearm
 * (`wipe.radiusShare`), then returns. `AutoMovieMotionHumanReach.arm` traces
 * the circle. `AutoMovieMotionHumanReach.trajectory` plans the approach and
 * withdrawal so the forearm clears the body. `repeat.speed`, measured on a
 * two-way tool stroke, supplies a provisional pace for the wipe. The circle
 * lies level about the patch's middle, turned
 * with the performer's heading. A patch beyond the standing arm is leaned into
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
): IAutoMovieMotionHumanPrepared {
  const params: IAutoMovieMotionHumanWipe.IParams = context.params;
  const side: AutoMovieHumanSide = AutoMovieMotionHumanDominance.hand(
    context,
    params.hand,
  );
  const defaulted = (
    key: IAutoMovieMotionHumanDefault.Key,
  ): IAutoMovieMotionHumanDefault.INumbered =>
    AutoMovieMotionHumanDefaults.number(context, { key });
  const counted: IAutoMovieMotionHumanDefault.INumbered | undefined =
    params.count === undefined ? defaulted("wipe.count") : undefined;
  const count: number = AutoMovieMotionHumanRefusal.Bound.integer(
    "count",
    params.count ?? counted!.value,
  );
  // The circles lie on the aimed surface point, yawed to the entry heading.
  const frame: IAutoMovieMotionFrameTarget = AutoMovieMotionHumanFrame.of(
    context,
    {
      target: {
        kind: "point",
        at: context.prepareAim(params.on)(context.offset).point,
        frame: "world",
      },
      facing: "entry",
    },
  );
  const radius: IAutoMovieMotionHumanDefault.INumbered =
    defaulted("wipe.radiusShare");
  const path: IAutoMovieMotionHumanTrace.IPath = {
    type: "circle",
    radius: radius.value * context.body.measure.forearm,
    start: "near",
    turns: count,
  };
  const palm = { type: "hand", side, surface: "palm" } as const;
  const start: IAutoMovieMotionFrameTarget = AutoMovieMotionHumanTrace.start(
    context,
    { path, frame },
  );
  const travel: number = AutoMovieMotionHumanReach.prepareMeasure(context, {
    limb: `${side}Arm`,
    side,
    target: start,
    effector: palm,
  })(0).travel;
  const speed: IAutoMovieMotionHumanDefault.INumbered =
    defaulted("repeat.speed");
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
      ...(params.manner === undefined ? {} : { manner: params.manner }),
      phases: [
        {
          name: "reach",
          length: { type: "transport", reach: travel },
          event: false,
        },
        {
          name: "strokeStart",
          length: AutoMovieMotionHumanTrace.length(context, {
            path,
            frame,
            speed: speed.value,
          }),
        },
        { name: "strokeEnd", length: { type: "transport", reach: travel } },
      ],
      names: { strokeStart: "ready", strokeEnd: "relax" },
    });
  const support: IAutoMovieMotionHumanContactWindow["support"] =
    params.on.kind === "prop"
      ? { kind: "prop", subject: params.on.subject }
      : { kind: "ground" };
  const stroke: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanReach.arm(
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
  const strokeStart: number = phases.time("strokeStart");
  const strokeEnd: number = phases.time("strokeEnd");
  const approach: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanReach.trajectory(context, {
      part: stroke,
      side,
      span: {
        start: phases.time("start"),
        ready: strokeStart,
        relax: strokeStart,
        end: strokeStart,
      },
    });
  const arm: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanReach.trajectory(context, {
      part: approach,
      side,
      span: {
        start: strokeEnd,
        ready: strokeEnd,
        relax: strokeEnd,
        end: phases.end,
      },
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      arm,
      prepareHumanPart({
        defaults: [
          ...(counted === undefined ? [] : [counted.use]),
          radius.use,
          speed.use,
        ],
        contacts: [
          {
            kind: "plant",
            part: `${side}Hand`,
            support,
            start: strokeStart / phases.end,
            end: strokeEnd / phases.end,
          },
        ],
      }),
      ...balanced(context, phases, arm),
    ],
    decisive: "strokeStart",
    overlay: true,
    interrupts: {
      stand: [cut()],
      walk: [cut()],
      operate: [cut()],
    },
  });
}
