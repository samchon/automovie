import type {
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanEffectorHand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesEffectorTravel,
  IAutoMovieMotionHumanReachTiming,
  IAutoMovieMotionHumanRitual,
} from "@automovie/interface";

import { reachLength } from "../../../internal/play/reachLength";
import { AutoMovieMotionHumanHand } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanReach } from "../../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import type { AutoMovieMotionHumanEveryday } from "./AutoMovieMotionHumanEveryday";

/** Devotional actions with named body contacts. */
export namespace AutoMovieMotionHumanRitual {
  type Play = AutoMovieMotionHumanEveryday.IPlay;
  type Region = IAutoMovieMotionHumanRitual.ICrossRegion;

  /** Touch the forehead and sternum, then both shoulders in the rite's order. */
  export function signOfCross(
    { hand, rite, approach, touch, recover }: Required<IAutoMovieMotionHumanRitual.ISignOfCross> & {
      /** Seconds or steady pace to reach the forehead. Omit for compiler aimed timing. */
      approach?: IAutoMovieMotionHumanReachTiming;
      /** Seconds or steady pace between successive body touches. Omit for compiler aimed timing. */
      touch?: IAutoMovieMotionHumanReachTiming;
      /** Seconds or steady pace to return the hand after the final touch. Omit for the performer's `style.transport`. */
      recover?: IAutoMovieMotionHumanReachTiming;
    },
  ): Play {
    const regions: readonly Region[] = rite === "latin"
      ? ["forehead", "sternum", "shoulderLeft", "shoulderRight"]
      : ["forehead", "sternum", "shoulderRight", "shoulderLeft"];
    const effector: IAutoMovieMotionHumanEffectorHand = {
      type: "hand", side: hand, surface: "middlePad",
    };
    function site(region: Region): IAutoMovieMotionFrameTargetSite {
      return { type: "site", site: region };
    }
    function travel(region: Region): IAutoMovieMotionHumanPhasesEffectorTravel {
      return {
        type: "effector", side: hand, limb: hand === "left" ? "leftArm" : "rightArm",
        effector, target: site(region),
      };
    }
    const phases: IAutoMovieMotionHumanPhases.IPhase[] = [
      { name: "approach", event: false, length: reachLength(approach, { type: "aimed", reach: travel("forehead"), target: 0 }) },
    ];
    for (const [index, name] of regions.entries()) {
      const next = regions[index + 1];
      phases.push({
        name,
        length: next === undefined
          ? reachLength(recover, { type: "transport", reach: travel(name) })
          : reachLength(touch, { type: "aimed", target: 0, reach: { type: "frames", from: site(name), to: site(next) } }),
      });
    }
    return {
      name: "signOfCross",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "entered", props: { require: { free: [hand] } } },
        parts: [{ type: "inputs", name: "sign", over: ["base"] }],
        policy: {},
      },
      binding: {
        timing: { phases },
        groups: {
          sign: [
            AutoMovieMotionHumanHand.shape({ side: hand, shape: "flat", start: "start", end: "end" }),
            AutoMovieMotionHumanReach.arm<string>({
              side: hand, back: "end",
              stages: regions.map((start) => ({
                type: "goal", start, touch: true,
                goal: { effector, target: site(start), align: "contact" },
              })),
            }),
          ],
        },
      },
    };
  }

  /** Touch the right knee to the floor and rise without dwelling. */
  export function genuflect(
    p: Omit<Parameters<typeof AutoMovieMotionHumanBase.prepareKneelTransition>[0], "kind" | "knee" | "hold" | "rise">,
  ): Play {
    const { clock, operation } = AutoMovieMotionHumanBase.prepareKneelTransition({
      ...p, kind: "one", knee: "right", hold: 0, rise: true,
    });
    return {
      name: "genuflect",
      law: {
        type: "human", timing: { type: "input" },
        base: { type: "input", operation: "support", name: "kneel" },
        parts: [], policy: { decisive: "kneeContact" },
      },
      binding: {
        timing: { ...clock, names: { end: "stood" } },
        operands: { kneel: operation },
      },
    };
  }
}
