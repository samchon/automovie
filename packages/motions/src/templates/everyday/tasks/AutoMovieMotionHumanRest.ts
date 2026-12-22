import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanReachTiming,
  IAutoMovieMotionHumanRest,
} from "@automovie/interface";

import { reachLength } from "../../../internal/play/reachLength";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBend } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";

/** Rest one or both hands without replacing the entered support. */
export namespace AutoMovieMotionHumanRest {
  export type Place = IAutoMovieMotionHumanRest.Place;
  type Arm = IAutoMovieMotionHumanPartReachArm["props"];

  function goal(side: AutoMovieHumanSide, place: Place, paired: boolean): IAutoMovieMotionHumanEffectorGoal {
    const left: boolean = side === "left";
    function palm(target: IAutoMovieMotionFrameTarget): IAutoMovieMotionHumanEffectorGoal {
      return { effector: { type: "hand", side, surface: "palm" }, target, align: "contact" };
    }
    switch (place) {
      case "side":
        return {
          effector: { type: "hand", side, surface: "grip" },
          target: { type: "place", name: "restSite", site: left ? "gripLeft" : "gripRight",
            carrier: `${side}Shoulder` }, align: "frame",
        };
      case "pocket":
        return palm({ type: "site", site: left ? "pocketFrontLeft" : "pocketFrontRight" });
      case "hip":
        return palm({ type: "site", site: left ? "hipLeft" : "hipRight" });
      case "behindHead":
        return palm({ type: "place", name: "palmSection", side, bone: "head", region: "headBack", lateral: 0.5, face: "back" });
      case "claspedFront":
        return palm({ type: "place", name: "stack", side, site: "sternum", level: 0.5,
          facing: left ? "down" : "up", breadths: 0, thicknesses: left ? -0.5 : 0.5 });
      case "claspedBehind":
        return {
          effector: { type: "hand", side, surface: "handBack" },
          target: { type: "site", site: left ? "lowerBack" : "palmLeft" }, align: "contact",
        };
      case "crossed":
        return palm({ type: "site", site: left ? "upperArmRight" : "upperArmLeft" });
      case "elbowSupport":
        return palm({ type: "site", site: left ? "elbowRight" : "elbowLeft" });
      case "chinRest":
        return {
          effector: { type: "hand", side, surface: "fist" },
          target: paired ? { type: "place", name: "stack", side, site: "chin", facing: "down",
            breadths: left ? -1 : 0, thicknesses: 0 } : { type: "site", site: "chin" },
          align: "contact",
        };
    }
  }

  /** Crossed hands state how long they wrap the arms. No other place closes a hand. */
  export type IClosing =
    | { left?: Exclude<Place, "crossed">; right?: Exclude<Place, "crossed">; close?: undefined }
    | {
        /**
         * Seconds to wrap crossed hands inside `hold`.
         *
         * @minimum 0
         */
        close: number;
      };

  /** Arrive together and hold. Crossed arms finish closing within the hold. */
  export function rest(
    p: IAutoMovieMotionHumanRest.IParams & {
      hold: number;
      /**
       * Seconds or steady pace to lower the arms before they go behind the back in `claspedBehind`. Omit for the
       * performer's `style.transport`.
       */
      lower?: IAutoMovieMotionHumanReachTiming;
      /**
       * Seconds or steady pace to reach the resting place of the hands. Omit for the performer's `style.transport`. Two
       * hands arrive with the later one.
       */
      approach?: IAutoMovieMotionHumanReachTiming;
    } & IClosing,
  ): Pick<AutoMovieMotionHumanChainCore.IProps, "name" | "law" | "binding"> {
    const work: IAutoMovieMotionHumanOperand[] = [];
    const approach: IAutoMovieMotionHumanPhases.Length[] = [];
    const lower: IAutoMovieMotionHumanPhases.Length[] = [];
    function arm(side: AutoMovieHumanSide, place: Place | undefined): Arm | undefined {
      if (place === undefined || place === "side") return undefined;
      const target = goal(side, place, p.left === p.right);
      const stages: Arm["stages"][number][] = [];
      const limb = side === "left" ? "leftArm" : "rightArm";
      if (place === "claspedBehind") {
        const hang = goal(side, "side", false);
        stages.push({ type: "goal", goal: hang, start: "lowered", end: "lowered" });
        lower.push(reachLength(p.lower, {
          type: "transport",
          reach: AutoMovieMotionHumanReach.travel({ side, limb, target: hang.target, effector: hang.effector }),
        }));
        approach.push(reachLength(p.approach, {
          type: "transport", reach: { type: "frames", from: hang.target, to: target.target },
        }));
      } else {
        approach.push(reachLength(p.approach, {
          type: "transport",
          reach: AutoMovieMotionHumanReach.travel({ side, limb, target: target.target, effector: target.effector }),
        }));
      }
      stages.push({ type: "goal", goal: target, start: "placed", end: "end" });
      if (place === "chinRest")
        work.push(AutoMovieMotionHumanHand.shape({ side, shape: "fist", start: "start" }));
      if (place === "crossed")
        work.push(AutoMovieMotionHumanHand.close({
          side, target: { type: "site", site: side === "left" ? "upperArmRight" : "upperArmLeft" },
          start: "wrapped", open: { start: "placed" },
        }));
      const elbow: Arm["elbow"] =
        place === "hip"
          ? AutoMovieMotionHumanBend.arm(side, "hips", 1, 0)
          : place === "chinRest"
            ? AutoMovieMotionHumanBend.arm(side, "hips", 0, 1)
            : undefined;
      return { side, stages, ...(elbow ? { elbow } : {}), recourse: [] };
    }
    const left = arm("left", p.left);
    const right = arm("right", p.right);
    if (left && right) work.unshift(AutoMovieMotionHumanReach.both({ left, right }));
    else if (left || right) work.unshift(AutoMovieMotionHumanReach.arm((left ?? right)!));

    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [];
    if (lower.length)
      phases.push({ name: "lower", length: { type: "longest", of: lower }, event: false });
    if (approach.length)
      phases.push({
        name: lower.length ? "lowered" : "approach", event: lower.length !== 0,
        length: { type: "longest", of: approach },
      });
    if (p.close !== undefined) {
      const split = {
        type: "split", of: p.hold, lead: p.close, exact: true,
      } as const;
      phases.push(
        { name: "placed", length: { ...split, take: "lead" }, fixed: true },
        { name: "wrapped", length: { ...split, take: "rest" }, fixed: true },
      );
    } else phases.push({ name: "placed", length: p.hold, fixed: true });
    return {
      name: "rest",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "entered", props: {} },
        parts: [{ type: "inputs", name: "arms", over: ["base"] }],
        policy: { decisive: "placed", overlay: true },
      },
      binding: { timing: { phases }, groups: { arms: work } },
    };
  }
}
