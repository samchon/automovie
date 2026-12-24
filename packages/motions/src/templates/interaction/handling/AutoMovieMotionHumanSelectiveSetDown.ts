import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanSelectiveSetDown,
} from "@automovie/interface";

import { AutoMovieMotionHumanCustody } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanGrip } from "../../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import type { AutoMovieMotionHumanChainCore } from "../../../primitives/human/chain/AutoMovieMotionHumanChainCore";

/** Retain a small object in the palm while setting another down with the pinch. */
export namespace AutoMovieMotionHumanSelectiveSetDown {
  /** Authored phase durations in seconds. Each pinch uses the same load time. */
  export interface ITiming {
    reach: number;
    load: number;
    stow: number;
    carry: number;
    open: number;
    withdraw: number;
  }

  /** The caller names the two items, the table mark and the working hand. */
  export interface IProps extends IAutoMovieMotionHumanSelectiveSetDown.IStage {
    location: IAutoMovieCompilerLocation;
    timing: ITiming;
    /** The digits that pinch the second item; the thumb, index and middle finger when absent. */
    pinch?: NonNullable<IAutoMovieMotionHumanGrip.IDigits["close"]>;
    /** Straight last stretch of the selected item down onto the mark, metres. */
    setback: number;
    /** Straight first stretch of the hand back up after the release, metres. */
    retreat: number;
  }

  /**
   * Stow the first item in the palm so the digits of `pinch` can take the
   * second. The table takes the selected item at settled. Contact continues
   * until release while the palm holds the retained item through withdrawal.
   */
  export function stage(props: IProps): AutoMovieMotionHumanChainCore {
    const {
      id, location, performer, hand: side, retained, selected, table, timing, pinch = [
        "Thumb",
        "Index",
        "Middle",
      ],
    } = props;
    const face: IAutoMovieMotionFrameTargetSite = {
      type: "site",
      entity: table.prop,
      site: table.face,
    };
    return AutoMovieMotionHumanChain.subject(performer).play({
      id,
      location,
      name: "selectiveSetDown",
      law: {
        type: "human",
        timing: { type: "input" },
        base: AutoMovieMotionHumanBase.entered(),
        parts: [
          { type: "inputs", name: "handling", over: ["base"], chained: true },
        ],
        policy: { decisive: "settled" },
      },
      binding: {
        timing: {
          phases: [
            { name: "reach", length: timing.reach, fixed: true, event: false },
            {
              name: "retainedGrip",
              length: timing.load,
              fixed: true,
              still: true,
            },
            { name: "stow", length: timing.stow, fixed: true, event: false },
            {
              name: "selectedGrip",
              length: timing.load,
              fixed: true,
              still: true,
            },
            { name: "carry", length: timing.carry, fixed: true, event: false },
            { name: "settled", length: timing.open, fixed: true },
            { name: "release", length: timing.withdraw, fixed: true },
          ],
        },
        groups: {
          handling: [
            AutoMovieMotionHumanGrip.on({
              target: {
                type: "site",
                entity: retained.prop,
                site: retained.grip,
              },
              side,
              time: "retainedGrip",
            }),
            AutoMovieMotionHumanCustody.regrip({
              prop: retained.prop,
              side,
              move: { type: "stow" },
              start: "stow",
              end: "selectedGrip",
            }),
            AutoMovieMotionHumanGrip.on({
              target: {
                type: "site",
                entity: selected.prop,
                site: selected.grip,
              },
              side,
              start: "stow",
              time: "selectedGrip",
              digits: { close: pinch },
            }),
            AutoMovieMotionHumanCustody.place({
              prop: selected.prop,
              side,
              target: {
                type: "rest",
                on: {
                  type: "offset",
                  of: face,
                  transform: {
                    position: table.mark,
                    rotation: { x: 0, y: 0, z: 0, w: 1 },
                  },
                },
              },
              freedom: { type: "slab", normal: { x: 0, y: 1, z: 0 }, of: face },
              setback: props.setback,
              retreat: props.retreat,
              start: "carry",
              time: "settled",
              holdEnd: "release",
              end: "end",
            }),
          ],
        },
      },
    });
  }
}
