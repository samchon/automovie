import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPartCustodyPlace,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanUtensilTasks } from "../../templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../human-refusal-diagnostics/humanValidationFailure";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { ORIGIN } from "../reference-frames/ORIGIN";
import type { WheelReseatPhase } from "./WheelReseatPhase";
import { prepareWheelReseat } from "./prepareWheelReseat";

/** Keep both wheel grips on the same axial withdrawal and installation. */
export function prepareHumanWheelReseat(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IWheelReseat>,
): ReturnType<typeof prepareWheelReseat> {
  const { hub, wheel, lead, support } = context.params;
  if (hub.entity === wheel.entity)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "hub.entity",
      value: hub.entity,
      reason: "the wheel and its receiving hub are separate props",
      fix: "name the separate hub supporting that wheel",
    }, context.offset);
  const distance: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "clearance",
    context.params.clearance,
    {
      kind: "range",
      minimum: 0,
      maximum: null,
      unit: "m",
      open: "minimum",
    },
  );
  if (!distance.success)
    return humanValidationFailure(context, distance.errors);
  const clearance: number = distance.value;
  const clock: IAutoMovieMotionHumanPhases.IPhase<WheelReseatPhase>[] = [];
  for (const [name, axis] of [
    ["bracing", "braceSeconds"],
    ["supported", "extractSeconds"],
    ["removed", "holdSeconds"],
    ["returning", "installSeconds"],
    ["mounted", "releaseSeconds"],
  ] as const) {
    const length: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
      axis,
      context.params[axis],
      {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit: "s",
        ...(axis === "holdSeconds" ? {} : { open: "minimum" }),
      },
    );
    if (!length.success) return humanValidationFailure(context, length.errors);
    clock.push({
      name,
      length: length.value,
      fixed: true,
      ...(name === "bracing" ? { event: false } : {}),
    });
  }
  clock.push({ name: "handsClear", length: 0, fixed: true });
  const timed: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<WheelReseatPhase>> =
    AutoMovieMotionHumanPhases.sequenceResult(context, { phases: clock });
  if (!timed.success) return timed;
  const phases: IAutoMovieMotionHumanPhases<WheelReseatPhase | "start" | "end"> = timed.value;
  const seated: IAutoMovieMotionHumanEffectorGoal = {
    effector: { type: "held", prop: wheel.entity, site: wheel.site },
    target: hub,
    align: "frame",
    freedom: { type: "fixed" },
  };
  const place: IAutoMovieMotionHumanPartCustodyPlace<WheelReseatPhase | "start" | "end"> = {
    type: "custodyPlace",
    get props(): IAutoMovieMotionHumanPartCustodyPlace<WheelReseatPhase | "start" | "end">["props"] {
      return {
        prop: wheel.entity,
        side: lead,
        target: { type: "mount", entity: hub.entity, site: hub.site },
        via: wheel.site,
        freedom: { type: "fixed" },
        setback: clearance,
        stages: [
          { type: "goal", goal: seated, start: "supported" },
          {
            type: "goal",
            goal: {
              ...seated,
              target: {
                type: "offset",
                of: hub,
                transform: {
                  position: { x: 0, y: clearance, z: 0 },
                  rotation: ORIGIN.rotation,
                },
              },
            },
            start: "removed",
            end: "returning",
          },
        ],
        start: "start",
        time: "mounted",
        end: "handsClear",
        support: {
          side: lead === "left" ? "right" : "left",
          site: support,
          freedom: { type: "fixed" },
          start: "supported",
          end: "mounted",
        },
      };
    },
  };
  const prepared: ReturnType<typeof prepareWheelReseat> = prepareWheelReseat(
    context,
    {
      clocks: [phases],
      operands: [place],
    },
  );
  const warnings: readonly IAutoMovieMotionError[] = [
    ...(timed.warnings ?? []),
    ...(prepared.warnings ?? []),
  ];
  return warnings.length === 0 ? prepared : { ...prepared, warnings };
}
