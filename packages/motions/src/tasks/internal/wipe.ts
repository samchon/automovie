import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanTrace,
  IAutoMovieMotionHumanWipe,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBalance } from "../../authoring/AutoMovieMotionHumanBalance";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrace } from "../../authoring/AutoMovieMotionHumanTrace";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanBound } from "../../law/internal/HumanBound";

/*
 * Wiping a table, counter or other level surface with the flat palm in
 * circles, standing before it.
 *
 * The palm is laid flat on the patch's circle at the point nearest the
 * performer and goes round the circle `count` times (three when the author
 * names none, `wipe.count`), its radius a quarter of the forearm
 * (`wipe.radiusShare`), then returns. `AutoMovieMotionHumanReach.arm` brings
 * the hand to the drawn circle and traces it. `repeat.speed`, measured on a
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
 * (`AutoMovieMotionHumanReach.arm`).
 *
 * Not yet: leaning on the counter with the free hand (Iwakiri et al. 2007), a
 * held cloth as a prop, and the task sequences (dishwashing, laundry, bed
 * making) that chain this with the grasp, affordance and bend laws.
 */
export const wipe: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanWipe.IParams> =
  AutoMovieMotionHumanAuthoring.law({
    name: "wipe",
    overlay: true,
    interrupts: {
      stand: [cut()],
      walk: [cut()],
      operate: [cut()],
    },
    plan: planWipe,
  });

/*
 * The hand lifts off and the body stands, walks or operates.
 */
function cut(): IAutoMovieMotionHumanInterruptRow {
  return {
    window: { start: "relax", end: 1 },
    kind: "inertialize",
    entry: 0,
    blend: AutoMovieMotionHumanCut.blend("deliberate"),
  };
}

function planWipe(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWipe.IParams>,
): IAutoMovieMotionHumanAuthoring.IAct {
  const params: IAutoMovieMotionHumanWipe.IParams = context.params;
  const side: AutoMovieHumanSide = params.hand ?? "right";
  const defaults: IAutoMovieMotionHumanDefault.IUse[] = [];
  function defaulted(key: IAutoMovieMotionHumanDefault.Key): number {
    const read: IAutoMovieMotionHumanDefault.INumbered =
      AutoMovieMotionHumanDefaults.number(context, { key });
    defaults.push(read.use);
    return read.value;
  }
  const count: number = HumanBound.integer(
    "count",
    params.count ?? defaulted("wipe.count"),
  );
  const centre: IAutoMovieVector3 = context.aim(params.on, context.start).point;
  const frame: IAutoMovieMotionFrameTarget = {
    type: "world",
    transform: {
      position: centre,
      rotation: AutoMovieEngineQuaternion.fromAxisAngle(
        { x: 0, y: 1, z: 0 },
        context.entry.posture.yaw,
      ),
    },
  };
  const path: IAutoMovieMotionHumanTrace.Path = {
    type: "circle",
    radius: defaulted("wipe.radiusShare") * context.body.measure.forearm,
    start: "near",
    turns: count,
  };
  const palm = { type: "hand", side, surface: "palm" } as const;
  const start: IAutoMovieMotionFrameTarget = AutoMovieMotionHumanTrace.start(
    context,
    { path, frame },
  );
  const travel: number = AutoMovieMotionHumanReach.measure(context, {
    limb: `${side}Arm`,
    side,
    target: start,
    seconds: 0,
    effector: palm,
  }).travel;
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
            speed: defaulted("repeat.speed"),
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
  return {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanReach.arm(context, {
        phases,
        side,
        stages: [
          {
            type: "trace",
            path,
            frame,
            effector: palm,
            align: "contact",
            at: "strokeStart",
            until: "strokeEnd",
          },
        ],
        from: "start",
        back: "end",
        recourse: ["lean"],
        shape: "flat",
      }),
      AutoMovieMotionHumanAuthoring.part({
        defaults,
        contacts: [
          {
            kind: "plant",
            part: `${side}Hand`,
            support,
            from: phases.at("strokeStart") / phases.duration,
            to: phases.at("strokeEnd") / phases.duration,
          },
        ],
      }),
      ...balanced(context, phases),
    ],
    decisive: "strokeStart",
  };
}

/*
 * The authored balance, kept by its part from the palm's landing to its lift
 * or the author's own events; none unless the author asks.
 */
function balanced(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanWipe.IParams>,
  phases: IAutoMovieMotionHumanPhases<string>,
): IAutoMovieMotionHumanAuthoring.IPart[] {
  const balance: IAutoMovieMotionHumanBalance | undefined =
    context.params.balance;
  if (balance === undefined) return [];
  return [
    AutoMovieMotionHumanBalance.keep(context, {
      phases,
      ...(balance.by === undefined ? {} : { by: balance.by }),
      from: bound(balance.from, "strokeStart", "balance.from"),
      to: bound(balance.to, "strokeEnd", "balance.to"),
    }),
  ];
}

/*
 * A balance bound as one of the wipe's instants: its own event, or the law's
 * default when absent.
 */
function bound(
  value: IAutoMovieMotionHumanBalance.IBound | undefined,
  fallback: string,
  axis: string,
): string {
  if (value === undefined) return fallback;
  if (
    value.of === undefined &&
    (value.index ?? 0) === 0 &&
    (INSTANTS as readonly string[]).includes(value.event)
  )
    return value.event;
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis,
    value: value.event,
    feasible: { kind: "alternatives", values: [...INSTANTS] },
    reason: `a wipe's balance is bounded by its own events, and ${value.of === undefined ? "" : `${value.of}'s `}${value.event} is not one`,
    fix: "bound the balance by one of the wipe's own events",
  });
}

/*
 * The wipe's own events a balance may be bounded by.
 */
const INSTANTS = [
  "start",
  "ready",
  "strokeStart",
  "strokeEnd",
  "relax",
  "end",
] as const;
