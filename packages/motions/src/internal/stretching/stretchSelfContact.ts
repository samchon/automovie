import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartSupport,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanStretch,
} from "@automovie/interface";

import { AutoMovieMotionHumanFoot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import type { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { SELF_CONTACTS } from "./SELF_CONTACTS";
import type { SelfContactInstant } from "./SelfContactInstant";
import { prepareStretchSelfContactPose } from "./prepareStretchSelfContactPose";
import { prepareStretchStandingShift } from "./prepareStretchStandingShift";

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
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
  const { entry }: typeof context = context;
  if (
    entry.base.kind !== "standing" ||
    !entry.feet.left.planted ||
    !entry.feet.right.planted
  )
    return refuseHumanMotion({
      kind: "base",
      axis: "entry",
      value: entry.base.kind,
      reason: "the stretch begins by transferring weight from two planted soles",
      fix: "enter the stretch in a standing two-foot plant",
    });
  const { kind, side }: typeof props = props;
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const single: boolean = kind !== "crossBody";
  const step: number = props.enter / 3;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<SelfContactInstant>> = AutoMovieMotionHumanPhases.sequenceResult<SelfContactInstant>(
    context,
    {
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
    },
  );
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<SelfContactInstant> = clock.value;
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
  const placed: ReturnType<typeof prepareStretchSelfContactPose> = prepareStretchSelfContactPose(
    context,
    { kind, side, other, share: props.share, shifted },
  );
  if (!placed.success) return withContactWarnings(placed, clock);
  const pose: typeof placed.value = placed.value;
  const lifted: IAutoMovieMotionHumanBase.ISupportContact<SelfContactInstant> = AutoMovieMotionHumanFoot.entryContact<SelfContactInstant>(
    context,
    side,
  );
  const holdKey: Omit<IAutoMovieMotionHumanBase.ISupportKey<SelfContactInstant>, "time"> = {
    posture: pose.key,
    stop: true,
    ...(pose.angles === undefined ? {} : { angles: pose.angles }),
  };
  const keys: IAutoMovieMotionHumanBase.ISupportKey<SelfContactInstant>[] = [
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
  const plan: IAutoMovieMotionHumanPartSupport<SelfContactInstant>["props"] = {
    contacts: [
      AutoMovieMotionHumanFoot.entryContact<SelfContactInstant>(context, other),
      ...(single
        ? [{ ...lifted, end: "lift" as const }, { ...lifted, start: "returned" as const }]
        : [lifted]),
    ],
    selfContacts: pose.contacts.map((
      contact: (typeof pose.contacts)[number],
    ): NonNullable<IAutoMovieMotionHumanBase.ISupport<SelfContactInstant>["selfContacts"]>[number] => ({ ...contact, start: "reachEnd", end: "release" })),
    keys,
    balance: "static",
    ends: "standing",
  };
  const operands: IAutoMovieMotionHumanOperand<SelfContactInstant | "start" | "end">[] = [
    { type: "support", props: plan },
  ];
  if (kind === "quadriceps")
    operands.push({
      type: "handClose",
      props: {
        side,
        target: { type: "site", site: side === "left" ? "calfLeft" : "calfRight" },
        start: "reachEnd",
        end: "release",
      },
    });
  return withContactWarnings(
    SELF_CONTACTS[kind](context, {
      clocks: [phases],
      operands,
      // Read only once the support succeeds.
      get parts(): [ReturnType<typeof prepareHumanPart>] {
        return [prepareHumanPart({ defaults: props.uses })];
      },
    }),
    clock,
    placed,
  );
}
