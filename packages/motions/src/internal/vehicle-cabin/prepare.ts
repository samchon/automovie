import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanFoot,
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanLook,
  AutoMovieMotionHumanPhases,
} from "../../authoring/index";
import type { AutoMovieMotionHumanVehicleCabin } from "../../carrier/AutoMovieMotionHumanVehicleCabin";
import { AutoMovieMotionHumanRefusal } from "../../law/index";
import type { ICues } from "./ICues";

/** Put the same seated contacts and two-hand division on either cabin clock. */
export function prepare(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanVehicleCabin.ICabin>,
  control: IAutoMovieMotionFrameTargetSite,
  glance: IAutoMovieMotionFrameTarget,
  lever: AutoMovieMotionHumanVehicleCabin.ILever,
  cues: ICues,
): IAutoMovieMotionHumanPrepared {
  const { seat, feet, primaryHand, approach, scan, stroke, recover }: AutoMovieMotionHumanVehicleCabin.ICabin =
    context.params;
  const operatingHand: AutoMovieHumanSide =
    primaryHand === "left" ? "right" : "left";
  AutoMovieMotionHumanEntry.base(context, ["seated"]);
  AutoMovieMotionHumanEntry.free(context, {
    side: primaryHand,
    axis: "primaryHand",
  });
  AutoMovieMotionHumanEntry.free(context, {
    side: operatingHand,
    axis: "lever",
  });
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      {
        name: "approach",
        length: AutoMovieMotionHumanRefusal.Bound.above(
          "approach",
          approach,
          0,
          "s",
        ),
        fixed: true,
      },
      {
        name: cues.scan,
        length: AutoMovieMotionHumanRefusal.Bound.above("scan", scan, 0, "s"),
        fixed: true,
      },
      {
        name: cues.stroke,
        length: AutoMovieMotionHumanRefusal.Bound.above(
          "stroke",
          stroke,
          0,
          "s",
        ),
        fixed: true,
      },
      {
        name: "recover",
        length: AutoMovieMotionHumanRefusal.Bound.above(
          "recover",
          recover,
          0,
          "s",
        ),
        fixed: true,
      },
    ],
  });
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.ride(context, {
      ...seat,
      phases,
      posture: "seat",
    });
  const riding: IAutoMovieMotionHumanActionContext =
    AutoMovieMotionHumanAuthoring.over(context, [base]);
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [
      AutoMovieMotionHumanFoot.plant(riding, {
        phases,
        side: "left",
        target: feet.left,
        start: "start",
        end: "end",
        track: "live",
      }),
      AutoMovieMotionHumanFoot.plant(riding, {
        phases,
        side: "right",
        target: feet.right,
        start: "start",
        end: "end",
        track: "live",
      }),
      AutoMovieMotionHumanGrip.on(riding, {
        phases,
        side: primaryHand,
        target: control,
        time: cues.scan,
        take: false,
        beneath: base,
      }),
      AutoMovieMotionHumanLook.at(riding, {
        phases,
        target: glance,
        start: cues.scan,
        end: cues.stroke,
        recruit: "head",
      }),
      AutoMovieMotionHumanGrip.drive(riding, {
        phases,
        target: lever.target,
        effector: { type: "hand", side: operatingHand, surface: "grip" },
        mechanism: { type: "swing", angle: lever.angle },
        start: cues.scan,
        time: cues.stroke,
        holdEnd: "recover",
        end: "end",
      }),
    ],
    decisive: cues.stroke,
  });
}
