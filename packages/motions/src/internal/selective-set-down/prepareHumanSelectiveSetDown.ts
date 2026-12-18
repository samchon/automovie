import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanSelectiveSetDown,
} from "@automovie/interface";

import { SELECTIVE_SET_DOWN } from "./SELECTIVE_SET_DOWN";

/**
 * Pinch the retained item, stow it in the palm, pinch the selected one and set
 * that one on its mark.
 */
export function prepareHumanSelectiveSetDown(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSelectiveSetDown.IStage>,
): ReturnType<typeof SELECTIVE_SET_DOWN> {
  const { hand: side, selected, retained, table }: IAutoMovieMotionHumanSelectiveSetDown.IStage =
    context.params;
  const mark: IAutoMovieMotionFrameTarget = {
    type: "offset",
    of: { type: "site", entity: table.prop, site: table.face },
    transform: { position: table.mark, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const travel: IAutoMovieMotionHumanPhases.Length = {
    type: "aimed",
    reach: {
      type: "frames",
      from: { type: "root", entity: selected.prop },
      to: mark,
    },
    target: 0,
  };
  return SELECTIVE_SET_DOWN(context, {
    timing: {
      phases: [
        { name: "reach", length: reaching(retained), event: false },
        {
          name: "retainedGrip",
          length: { type: "default", key: "grip.load" },
          still: true,
        },
        { name: "stow", length: reaching(selected), event: false },
        {
          name: "selectedGrip",
          length: { type: "default", key: "grip.load" },
          still: true,
        },
        { name: "carry", length: travel, event: false },
        { name: "settled", length: { type: "default", key: "grip.open" } },
        { name: "release", length: travel },
      ],
    },
    groups: [[
      {
        type: "gripOn",
        props: { target: handle(retained), side, time: "retainedGrip" },
      },
      {
        type: "custodyRegrip",
        props: {
          prop: retained.prop,
          side,
          move: { type: "stow" },
          start: "stow",
          end: "selectedGrip",
        },
      },
      {
        type: "gripOn",
        props: {
          target: handle(selected),
          side,
          start: "stow",
          time: "selectedGrip",
          digits: { close: ["Thumb", "Index", "Middle"] },
        },
      },
      {
        type: "custodyPlace",
        props: {
          prop: selected.prop,
          side,
          target: { type: "rest", on: mark },
          freedom: {
            type: "slab",
            normal: { x: 0, y: 1, z: 0 },
            of: { type: "site", entity: table.prop, site: table.face },
          },
          start: "carry",
          time: "settled",
          holdEnd: "release",
          end: "end",
        },
      },
    ]],
  });

  function handle(
    { prop, grip }: IAutoMovieMotionHumanSelectiveSetDown.IItem,
  ): IAutoMovieMotionFrameTargetSite {
    return { type: "site", entity: prop, site: grip };
  }

  function reaching(
    item: IAutoMovieMotionHumanSelectiveSetDown.IItem,
  ): IAutoMovieMotionHumanPhases.Length {
    const target: IAutoMovieMotionFrameTargetSite = handle(item);
    return {
      type: "aimed",
      reach: { type: "effector", limb: `${side}Arm`, side, target },
      target: { type: "grip", target, side },
    };
  }
}
