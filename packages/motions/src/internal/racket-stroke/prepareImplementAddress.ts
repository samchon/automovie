import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartMoveHeld,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPartTrunkLean,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanRacket,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import type { prepareHumanSupportedAction } from "../base/prepareHumanSupportedAction";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import type { IImplementAddress } from "./IImplementAddress";
import type { AddressMode } from "./prepare-implement-address/AddressMode";
import { readAddress } from "./prepare-implement-address/readAddress";

/** Place the feet, trunk and two hands of an authored sporting setup. */
export function prepareImplementAddress(
  context: IAutoMovieMotionHumanActionContext,
  props: IImplementAddress,
): ReturnType<typeof prepareHumanSupportedAction> {
  const { address, family, prop, hand, manner }: IImplementAddress = props;
  if (address === undefined)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "address",
      value: address,
      reason: "this position needs the actor's sole frames, timing and hand or implement targets",
      fix: "supply the authored address for this actor and prop",
    }, context.entry.time);
  const { tool, hands }: IAutoMovieMotionHumanRacket.IAddress = address;
  if (prop === undefined && hands === undefined)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "address.hands",
      value: undefined,
      reason: "a rehearsal needs both hand frames",
      fix: "author both hand frames or name the held implement",
    }, context.entry.time);
  if (prop !== undefined && tool === undefined)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "address.tool",
      value: undefined,
      reason: "a held setup needs the implement pose and the supporting grip",
      fix: "author the held pose and support site",
    }, context.entry.time);

  const [first, following]: readonly [number, number] = address.step;
  const recovery: number = address.recovery;
  const hold: number = props.hold ?? 0;
  const waggle: IAutoMovieMotionHumanRacket.IWaggle | undefined = tool?.waggle;
  const excursion: number = waggle?.seconds ?? 0;
  for (const [axis, value, minimum] of [
    ["address.step[0]", first, 0],
    ["address.step[1]", following, first],
    ["address.recovery", recovery, 0],
    ["hold", hold, 0],
    ...(waggle === undefined ? [] : [["address.tool.waggle.seconds", excursion, 0] as const]),
  ] as const) {
    const bound: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
      axis,
      value,
      {
        kind: "range",
        minimum,
        maximum: null,
        unit: "s",
        ...(axis === "hold" ? {} : { open: "minimum" }),
      },
    );
    if (!bound.success) return bound;
  }
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<string>> =
    AutoMovieMotionHumanPhases.sequenceResult(context, {
      ...(manner === undefined ? {} : { manner }),
      phases: [
        { name: "approach", length: first, fixed: true },
        { name: "firstFoot", length: following - first, fixed: true },
        { name: "ready", length: waggle === undefined ? hold : excursion, fixed: true },
        ...(waggle === undefined
          ? []
          : [
              { name: "waggleOut1", length: excursion, fixed: true },
              { name: "waggleBack1", length: excursion, fixed: true },
              { name: "waggleOut2", length: excursion, fixed: true },
              { name: "waggleBack2", length: hold, still: true },
            ]),
        { name: "relax", length: recovery, fixed: true },
      ],
    });
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<string> = clock.value;
  const { lean }: IAutoMovieMotionHumanRacket.IAddress = address;
  // Each operand is read only when the composition reaches it.
  const operands: IAutoMovieMotionHumanOperand<string>[] = [
    {
      type: "footwork",
      props: {
        start: "start",
        end: "end",
        steps: [
          {
            side: "left",
            target: address.feet.left,
            time: "firstFoot",
            point: "sole",
          },
          {
            side: "right",
            target: address.feet.right,
            time: "ready",
            point: "sole",
          },
        ],
      },
    },
  ];
  if (lean !== undefined)
    operands.push({
      type: "trunkLean",
      get props(): IAutoMovieMotionHumanPartTrunkLean<string>["props"] {
        return {
          start: "start",
          end: "end",
          rise: AutoMovieMotionHumanPhases.span(phases, "start", "ready"),
          fall: AutoMovieMotionHumanPhases.span(phases, "relax", "end"),
          toward: { type: "heading", azimuth: 0 },
          angle: lean,
          share: "hips",
        };
      },
    } satisfies IAutoMovieMotionHumanPartTrunkLean<string>);
  let mode: AddressMode = "bare";
  if (prop === undefined && hands !== undefined) {
    mode = "rehearse";
    for (const side of ["left", "right"] as const)
      operands.push({
        type: "reachArm",
        get props(): IAutoMovieMotionHumanPartReachArm<string>["props"] {
          return {
            side,
            start: "start",
            back: "end",
            shape: "fist",
            stages: [
              {
                type: "goal",
                start: "ready",
                end: "relax",
                goal: {
                  effector: { type: "hand", side, surface: "grip" },
                  target: hands[side],
                  align: "frame",
                },
              },
            ],
          };
        },
      } satisfies IAutoMovieMotionHumanPartReachArm<string>);
  } else if (prop !== undefined && tool !== undefined) {
    // The entry hold is admitted only after the stance and lean succeed.
    mode = "move";
    operands.push({
      type: "moveHeld",
      held: {
        context,
        prop,
        axis: "implement",
        ...(hand === undefined ? {} : { side: hand }),
      },
      get props(): IAutoMovieMotionHumanPartMoveHeld<string>["props"] {
        return {
          frame: tool.frame,
          path: [
            { time: "ready", pose: tool.pose },
            ...(waggle === undefined
              ? []
              : [
                  { time: "waggleOut1", pose: waggle.pose },
                  { time: "waggleBack1", pose: tool.pose },
                  { time: "waggleOut2", pose: waggle.pose },
                  { time: "waggleBack2", pose: tool.pose },
                ]),
          ],
          support: {
            site: tool.support,
            freedom: tool.freedom,
            start: "ready",
          },
          recourse: [],
        };
      },
    } satisfies IAutoMovieMotionHumanPartMoveHeld<string>);
  }
  const prepared: ReturnType<typeof prepareHumanSupportedAction> = readAddress(
    family,
    lean !== undefined,
    mode,
  )(context, {
    clocks: [phases],
    operands,
  });
  return clock.warnings === undefined
    ? prepared
    : {
        ...prepared,
        warnings: [...clock.warnings, ...(prepared.warnings ?? [])],
      };
}
