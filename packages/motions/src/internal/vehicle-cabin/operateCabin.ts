import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
} from "@automovie/interface";

import type { AutoMovieMotionHumanVehicleCabin } from "../../templates/carrier/AutoMovieMotionHumanVehicleCabin";
import { CARRIED_RIDE } from "../vehicle-riding/CARRIED_RIDE";

/** Hold the primary control, check a target and swing a lever, seated. */
export function operateCabin(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanVehicleCabin.ICabin>,
  props: {
    /** The primary control's grip. */
    control: IAutoMovieMotionFrameTargetSite;
    /** What the operator checks before moving the lever. */
    checked: IAutoMovieMotionFrameTarget;
    /** The lever and its travel. */
    lever: AutoMovieMotionHumanVehicleCabin.ILever;
    /** The cue at which the check starts. */
    scan: string;
    /** The cue at which the lever starts to move. */
    stroke: string;
  },
): ReturnType<typeof CARRIED_RIDE> {
  const {
    seat,
    feet,
    primaryHand,
    approach,
    scan,
    stroke,
    recover,
  }: AutoMovieMotionHumanVehicleCabin.ICabin = context.params;
  return CARRIED_RIDE(context, {
    timing: {
      phases: [
        { name: "approach", length: approach, fixed: true },
        { name: props.scan, length: scan, fixed: true },
        { name: props.stroke, length: stroke, fixed: true },
        { name: "recover", length: recover, fixed: true },
      ],
    },
    operands: [{ type: "ride", props: { ...seat, posture: "seat", feet } }],
    groups: [
      [
        {
          type: "gripOn",
          beneath: true,
          props: {
            target: props.control,
            side: primaryHand,
            time: props.scan,
            take: false,
          },
        },
        {
          type: "lookAt",
          props: {
            target: props.checked,
            start: props.scan,
            end: props.stroke,
            recruit: "head",
          },
        },
        {
          type: "gripDrive",
          props: {
            target: props.lever.target,
            effector: {
              type: "hand",
              side: primaryHand === "left" ? "right" : "left",
              surface: "grip",
            },
            mechanism: { type: "swing", angle: props.lever.angle },
            start: props.scan,
            time: props.stroke,
            holdEnd: "recover",
            end: "end",
          },
        },
      ],
    ],
    decisive: props.stroke,
  });
}
