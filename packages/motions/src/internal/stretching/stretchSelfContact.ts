import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStretch,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFoot } from "../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanHand } from "../../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { prepareStretchStandingShift } from "./prepareStretchStandingShift";
import { prepareStretchSelfContactPose } from "./prepareStretchSelfContactPose";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { prepareHumanSupportedAction } from "../base/prepareHumanSupportedAction";

/** Shared instants; only the single-leg poses have the transfer events. */
type Instant = "start" | "enter" | "lift" | "reachEnd" | "release" | "returned" | "settled" | "end";

/** Hold own-body material points in the same solve as the bearing soles. */
export function stretchSelfContact(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStretch.IParams>,
  props: {
    kind: "crossBody" | "quadriceps" | "tree";
    side: AutoMovieHumanSide;
    enter: number;
    hold: number;
    share: number;
    uses: readonly IAutoMovieMotionHumanDefault.IUse[];
  },
): ReturnType<typeof prepareHumanSupportedAction> {
  const { entry } = context;
  if (entry.base.kind !== "standing" || !entry.feet.left.planted || !entry.feet.right.planted)
    return refuseHumanMotion({
      kind: "base",
      axis: "entry",
      value: entry.base.kind,
      reason: "the stretch begins by transferring weight from two planted soles",
      fix: "enter the stretch in a standing two-foot plant",
    });
  const { kind, side } = props;
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const single: boolean = kind !== "crossBody";
  const step: number = props.enter / 3;
  const phases: IAutoMovieMotionHumanPhases<Instant> = AutoMovieMotionHumanPhases.sequence(context, {
    ...(context.params.manner === undefined ? {} : { manner: context.params.manner }),
    phases: single
      ? [
          { name: "enter", length: step },
          { name: "lift", length: 2 * step },
          { name: "reachEnd", length: props.hold, still: true },
          { name: "release", length: 2 * step },
          { name: "returned", length: step },
          { name: "settled", length: 0.3, still: true },
        ]
      : [
          { name: "enter", length: props.enter },
          { name: "reachEnd", length: props.hold, still: true },
          { name: "release", length: props.enter },
        ],
  });
  const standing: IAutoMovieMotionHumanExerciseKey.IKey = {
    pitch: entry.posture.pitch,
    roll: entry.posture.roll,
    yaw: 0,
    lift: 0,
    joints: entry.posture.joints,
  };
  const shifted: IAutoMovieMotionHumanExerciseKey.IKey = single
    ? prepareStretchStandingShift(context, standing, other)
    : standing;
  const pose = prepareStretchSelfContactPose(context, { kind, side, other, share: props.share, shifted });
  const lifted = AutoMovieMotionHumanFoot.entryContact<Instant>(context, side);
  const holdKey = { posture: pose.key, stop: true, ...(pose.angles === undefined ? {} : { angles: pose.angles }) };
  const keys: IAutoMovieMotionHumanBase.ISupportKey<Instant>[] = [
    { time: "reachEnd", ...holdKey },
  ];
  if (phases.time("release") > phases.time("reachEnd"))
    keys.push({ time: "release", ...holdKey });
  if (single) {
    keys.unshift({ time: "lift", posture: shifted, stop: true });
    keys.push(
      { time: "returned", posture: shifted, stop: true },
      { time: "settled", posture: standing, stop: true },
    );
  } else keys.push({ time: "end", posture: standing, stop: true });
  const plan: IAutoMovieMotionHumanBase.ISupport<Instant> = {
    phases,
    contacts: [
      AutoMovieMotionHumanFoot.entryContact<Instant>(context, other),
      ...(single
        ? [{ ...lifted, end: "lift" as const }, { ...lifted, start: "returned" as const }]
        : [lifted]),
    ],
    selfContacts: pose.contacts.map((contact) => ({ ...contact, start: "reachEnd", end: "release" })),
    keys,
    balance: "static",
    ends: "standing",
  };
  return prepareHumanSupportedAction(
    context,
    phases,
    AutoMovieMotionHumanBase.support(context, plan),
    (base) => {
      const parts: IAutoMovieMotionHumanPreparedPart[] = [];
      if (kind === "quadriceps")
        parts.push(AutoMovieMotionHumanHand.close(AutoMovieMotionHumanAuthoring.over(context, [base]), {
          phases,
          side,
          target: { type: "site", site: side === "left" ? "calfLeft" : "calfRight" },
          start: "reachEnd",
          end: "release",
        }));
      return AutoMovieMotionHumanAuthoring.prepareResult(context, {
        decisive: "reachEnd",
        interrupts: AutoMovieMotionHumanCut.table({
          rows: [{ target: "any", window: single ? { start: "settled", end: 1 } : "anytime", blend: "smooth" }],
        }),
        phases,
        base: { ...base, defaults: [...base.defaults, ...props.uses] },
        parts,
      });
    },
  );
}
