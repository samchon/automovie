import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanRacket,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { prepareHumanSupportedAction } from "../base/prepareHumanSupportedAction";
import { AutoMovieMotionHumanCustody } from "../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import type { IImplementAddress } from "./IImplementAddress";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/** Place the feet, trunk and two hands of an authored sporting setup. */
export function prepareImplementAddress(
  context: IAutoMovieMotionHumanActionContext,
  props: IImplementAddress,
): ReturnType<typeof prepareHumanSupportedAction> {
  const { address, family, prop, hand, manner }: IImplementAddress = props;
  if (address === undefined)
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "address",
      value: address,
      reason: "this position needs the actor's sole frames, timing and hand or implement targets",
      fix: "supply the authored address for this actor and prop",
    });
  const { tool, hands }: IAutoMovieMotionHumanRacket.IAddress = address;
  if (prop === undefined && hands === undefined)
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "address.hands",
      value: undefined,
      reason: "a rehearsal needs both hand frames",
      fix: "author both hand frames or name the held implement",
    });
  if (prop !== undefined && tool === undefined)
    throw createHumanMotionAbort({
      kind: "parameter",
      axis: "address.tool",
      value: undefined,
      reason: "a held setup needs the implement pose and the supporting grip",
      fix: "author the held pose and support site",
    });

  const first: number = HumanMotionBound.above(
    "address.step[0]",
    address.step[0],
    0,
    "s",
  );
  const following: number = HumanMotionBound.above(
    "address.step[1]",
    address.step[1],
    first,
    "s",
  );
  const recovery: number = HumanMotionBound.above(
    "address.recovery",
    address.recovery,
    0,
    "s",
  );
  const hold: number = HumanMotionBound.least(
    "hold",
    props.hold ?? 0,
    0,
    "s",
  );
  const waggle: IAutoMovieMotionHumanRacket.IWaggle | undefined = tool?.waggle;
  const excursion: number =
    waggle === undefined
      ? 0
      : HumanMotionBound.above(
          "address.tool.waggle.seconds",
          waggle.seconds,
          0,
          "s",
        );
  const phases: IAutoMovieMotionHumanPhases<string> =
    AutoMovieMotionHumanPhases.sequence(context, {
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
  const support: ReturnType<typeof AutoMovieMotionHumanBase.footwork> = AutoMovieMotionHumanBase.footwork(context, {
      phases,
      start: "start",
      end: "end",
      steps: [
        { side: "left", target: address.feet.left, time: "firstFoot", point: "sole" },
        { side: "right", target: address.feet.right, time: "ready", point: "sole" },
      ],
    });
  return prepareHumanSupportedAction(context, phases, support, (base) => {
  const parts: IAutoMovieMotionHumanPreparedPart[] = [];
  let moved: ReturnType<typeof AutoMovieMotionHumanCustody.move> | undefined;
  if (address.lean !== undefined)
    parts.push(
      AutoMovieMotionHumanTrunk.lean(
        AutoMovieMotionHumanAuthoring.over(context, [base]),
        {
          phases,
          start: "start",
          end: "end",
          rise: AutoMovieMotionHumanPhases.span(phases, "start", "ready"),
          fall: AutoMovieMotionHumanPhases.span(phases, "relax", "end"),
          toward: { type: "heading", azimuth: 0 },
          angle: address.lean,
          share: "hips",
        },
      ),
    );
  const under: IAutoMovieMotionHumanActionContext =
    AutoMovieMotionHumanAuthoring.over(context, [base, ...parts]);
  if (prop === undefined && hands !== undefined) {
    for (const side of ["left", "right"] as const)
      parts.push(
        AutoMovieMotionHumanReach.arm(under, {
          phases,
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
        }),
      );
  } else if (prop !== undefined && tool !== undefined) {
    const lead: AutoMovieHumanSide = AutoMovieMotionHumanEntry.held(context, {
      prop,
      ...(hand === undefined ? {} : { side: hand }),
      axis: "implement",
    });
    moved = AutoMovieMotionHumanCustody.move(under, {
        phases,
        prop,
        lead,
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
          side: lead === "left" ? "right" : "left",
          site: tool.support,
          freedom: tool.freedom,
          start: "ready",
        },
        recourse: [],
    });
  }
  return AutoMovieMotionHumanAuthoring.prepareResult(context, {
    phases,
    base,
    parts: moved === undefined ? parts : [...parts, moved],
    family,
    decisive: "ready",
    yields: ["head"],
    interrupts: AutoMovieMotionHumanCut.table({
      rows: [
        { target: family, window: "fromRelax", blend: "deliberate" },
        { target: "stand", window: "fromRelax", blend: "deliberate" },
      ],
    }),
  });
  });
}
