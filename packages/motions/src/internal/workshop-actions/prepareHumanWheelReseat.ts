import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import type { AutoMovieMotionHumanUtensilTasks } from "../../tasks/AutoMovieMotionHumanUtensilTasks";
import { ORIGIN } from "../reference-frames/ORIGIN";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/** Keep both wheel grips on the same axial withdrawal and installation. */
export function prepareHumanWheelReseat(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IWheelReseat>,
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { hub, wheel, lead, support } = context.params;
  if (hub.entity === wheel.entity)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "hub.entity",
      value: hub.entity,
      reason: "the wheel and its receiving hub are separate props",
      fix: "name the separate hub supporting that wheel",
    }, context.offset);
  const { above, least } = HumanMotionBound;
  const clearance: number = above("clearance", context.params.clearance, 0, "m");
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "bracing" | "supported" | "removed" | "returning" | "mounted" | "handsClear" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "bracing", length: above("braceSeconds", context.params.braceSeconds, 0, "s"), fixed: true, event: false },
      { name: "supported", length: above("extractSeconds", context.params.extractSeconds, 0, "s"), fixed: true },
      { name: "removed", length: least("holdSeconds", context.params.holdSeconds, 0, "s"), fixed: true },
      { name: "returning", length: above("installSeconds", context.params.installSeconds, 0, "s"), fixed: true },
      { name: "mounted", length: above("releaseSeconds", context.params.releaseSeconds, 0, "s"), fixed: true },
      { name: "handsClear", length: 0, fixed: true },
    ],
  });
  const seated: IAutoMovieMotionHumanEffectorGoal = {
    effector: { type: "held", prop: wheel.entity, site: wheel.site },
    target: hub,
    align: "frame",
    freedom: { type: "fixed" },
  };
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [AutoMovieMotionHumanCustody.place(context, {
      phases,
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
    })],
    decisive: "mounted",
    family: "reseatWheel",
  });
}
