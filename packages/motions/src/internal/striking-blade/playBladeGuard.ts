import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanSword,
  IAutoMovieMotionHumanSwordGuard,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import type { performLayered } from "../layered-action/performLayered";
import { performSided } from "../layered-action/performSided";
import { BLADE_GUARDS } from "./BLADE_GUARDS";
import { BLADE_RANGES } from "./BLADE_RANGES";
import { bladeHand } from "./bladeHand";
import { bladePoint } from "./bladePoint";
import { bladeSupport } from "./bladeSupport";
import { readBladeCuts } from "./readBladeCuts";

/** A two-hand hilt stands at least this far ahead, so both fists clear the hips. */
const TWO_HAND_FORWARD: number = 0.52;

/** Take a named guard with the blade and stay in it. */
export function playBladeGuard(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSwordGuard.IParams>,
): ReturnType<typeof performLayered> {
  const p: IAutoMovieMotionHumanSwordGuard.IParams = context.params;
  const { hilt, point, edge }: (typeof BLADE_GUARDS)["middle"] =
    BLADE_GUARDS[p.guard ?? "middle"];
  const forward: number =
    p.hands === 2 && (p.guard === undefined || p.guard === "middle" || p.guard === "low" || p.guard === "tail")
      ? TWO_HAND_FORWARD
      : hilt.forward;
  return performSided<"prepare" | "stroke" | "start" | "end">(context, bladeHand(p), (side) => ({
    family: "swordGuard",
    decisive: "stroke",
    interrupts: readBladeCuts(0),
    timing: {
      ...(p.manner === undefined ? {} : { manner: p.manner }),
      phases: [
        {
          name: "prepare",
          length: { type: "range", range: BLADE_RANGES.guard },
          event: false,
        },
        { name: "stroke", length: { type: "at", time: p.duration ?? 1 } },
      ],
    },
    limbs: [guard(side), ...bladeSupport(p, side, "start", "stroke")],
  }));

  /** Hold the blade hand at the guard's place on its own side. */
  function guard(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanOperand<"prepare" | "stroke" | "start" | "end"> {
    const shoulder: IAutoMovieMotionFrameTarget = {
      type: "link",
      link: `${side}UpperArm`,
    };
    function direct(parts: IAutoMovieMotionHumanSword.IParts): IAutoMovieVector3 {
      return {
        x: side === "left" ? parts.out : -parts.out,
        y: parts.up,
        z: parts.forward,
      };
    }
    const place: IAutoMovieVector3 = direct({ ...hilt, forward });
    return AutoMovieMotionHumanReach.arm({
      side,
      stages: [
        {
          type: "goal",
          goal: {
            effector: bladePoint(p, 0, side),
            target: {
              type: "proportional",
              of: { type: "root" },
              axes: "heading",
              x: { from: shoulder, shares: { upperArm: place.x, forearm: place.x } },
              y: { from: shoulder, shares: { upperArm: place.y, forearm: place.y } },
              z: { from: shoulder, shares: { upperArm: place.z, forearm: place.z } },
              facing: { z: direct(point), y: direct(edge) },
            },
            align: "frame",
          },
          start: "stroke",
          end: "end",
        },
      ],
      start: "start",
    });
  }
}
