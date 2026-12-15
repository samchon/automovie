import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanFloorStretch,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCut } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanFrame } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { admitHumanEntryBase } from "../action-entry/admitHumanEntryBase";
import { prepareHumanSupportedAction } from "../base/prepareHumanSupportedAction";
import { admitHumanNumericRange } from "../human-refusal-diagnostics/admitHumanNumericRange";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { SIDES } from "../reference-frames/SIDES";

/** Fold a seated body over the named extended limb supports. */
export function prepareFloorFold(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanFloorStretch.IFold | IAutoMovieMotionHumanFloorStretch.IHurdler
  >,
): ReturnType<typeof prepareHumanSupportedAction> {
  const seatedEntry: ReturnType<typeof admitHumanEntryBase> = admitHumanEntryBase(
    context,
    ["seated"],
  );
  if (!seatedEntry.success) return seatedEntry;
  const { enter, hold, release, bend }: typeof context.params = context.params;
  for (const [axis, value, unit] of [
    ["enter", enter, "s"],
    ["hold", hold, "s"],
    ["release", release, "s"],
  ] as const) {
    const admitted: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
      axis,
      value,
      {
        kind: "range",
        minimum: 0,
        maximum: null,
        unit,
        open: "minimum",
      },
    );
    if (!admitted.success) return admitted;
  }
  const angle: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "bend[0]",
    bend[0],
    {
      kind: "range",
      minimum: 0,
      maximum: null,
      unit: "deg",
    },
  );
  if (!angle.success) return angle;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<string>> = AutoMovieMotionHumanPhases.sequenceResult<string>(
    context,
    {
      phases: [
        { name: "enter", length: enter, fixed: true },
        { name: "reached", length: hold, fixed: true },
        { name: "release", length: release, fixed: true },
      ],
    },
  );
  if (!clock.success) return clock;
  const phases: IAutoMovieMotionHumanPhases<string> = clock.value;
  const { posture }: typeof context.entry = context.entry;
  const seated: IAutoMovieMotionHumanExerciseKey.IKey = {
    yaw: 0,
    pitch: posture.pitch,
    roll: posture.roll,
    lift: 0,
    joints: posture.joints,
  };
  const sides: readonly AutoMovieHumanSide[] = "side" in context.params
    ? [context.params.side]
    : SIDES;
  const foldedJoints: IAutoMovieMotionHumanJoints.Angles = {
    ...posture.joints,
    spine: [bend[1], 0, 0],
    chest: [bend[2], 0, 0],
  };
  const fold: IAutoMovieMotionHumanExerciseKey.IKey = {
    ...seated,
    pitch: bend[0],
    joints: foldedJoints,
  };
  const seat: ReturnType<typeof floor> = floor("seat");
  if (!seat.success) return withContactWarnings(seat, clock);
  const contacts: IAutoMovieMotionHumanBase.ISupportContact<string>[] = [
    { effector: { type: "region", region: "seat" }, target: seat.value },
  ];
  const warnings: IAutoMovieMotionError[] = [
    ...(clock.warnings ?? []),
    ...(seat.warnings ?? []),
  ];
  for (const side of sides) {
    const heel: ReturnType<typeof floor> = floor(
      side === "left" ? "heelLeft" : "heelRight",
    );
    if (!heel.success) return withContactWarnings(heel, { warnings });
    warnings.push(...(heel.warnings ?? []));
    contacts.push({
      effector: { type: "foot", side, point: "heel" },
      target: heel.value,
    });
  }
  let bendLeg: IAutoMovieMotionHumanBase.ISelfSupportContact<string> | undefined;
  if ("side" in context.params) {
    const straight: AutoMovieHumanSide = context.params.side;
    const other: AutoMovieHumanSide = straight === "left" ? "right" : "left";
    const [open, turn, knee] = context.params.bent;
    // In a seated hurdler stretch (Janu Sirsasana), the pelvis turns slightly
    // toward the bent-knee side so the extended thigh abducts cleanly (~20 deg)
    // while the seat and heel stay grounded, arms reach forward clear of the
    // floor, and the bent sole presses against the distal inner thigh (~78% of
    // femur length, matching the flexed-knee ankle-to-sole arc).
    fold.yaw = straight === "right" ? 15 : -15;
    foldedJoints.leftUpperArm = [50, 10, 0];
    foldedJoints.leftLowerArm = [15, 0, 0];
    foldedJoints.rightUpperArm = [50, 10, 0];
    foldedJoints.rightLowerArm = [15, 0, 0];
    foldedJoints[`${other}UpperLeg`] = [
      90 + bend[0],
      Math.max(open, 52),
      Math.max(turn, 70),
    ];
    foldedJoints[`${other}LowerLeg`] = [Math.max(knee, 138), 0, 0];
    foldedJoints[`${other}Foot`] = [-25, -10, 0];
    const { bone, point, normal } = context.body.surfaces.regions[straight === "left"
      ? "thighInnerLeft"
      : "thighInnerRight"];
    bendLeg = {
      effector: { type: "foot", side: other, point: "sole" },
      on: {
        bone,
        point: {
          x: point.x,
          y: -0.78 * context.body.measure.thigh,
          z: point.z,
        },
        normal,
      },
      start: "reached", end: "release",
    };
  }
  for (const side of sides) {
    foldedJoints[`${side}UpperLeg`] = "side" in context.params
      ? [93, 20, 0]
      : [90 + bend[0], 0, 0];
    foldedJoints[`${side}LowerLeg`] = [0, 0, 0];
  }
  return withContactWarnings(
    prepareHumanSupportedAction(
      context,
      phases,
      AutoMovieMotionHumanBase.support(context, {
        phases,
        contacts,
        ends: "seated",
        ...(bendLeg === undefined ? {} : { selfContacts: [bendLeg] }),
        keys: [
          { time: "start", posture: seated },
          { time: "reached", posture: fold },
          { time: "release", posture: fold },
          { time: "end", posture: seated },
        ],
      }),
      (base: IAutoMovieMotionHumanPreparedPart): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> =>
        AutoMovieMotionHumanAuthoring.prepareResult(context, {
          phases,
          base: base,
          parts: [],
          decisive: "reached",
          interrupts: {
            any: [
              {
                window: { start: "release", end: 1 },
                kind: "inertialize",
                entry: 0,
                blend: AutoMovieMotionHumanCut.blend("smooth"),
              },
            ],
          },
        }),
    ),
    { warnings },
  );

  function floor(site: string): IAutoMovieResult<IAutoMovieMotionFrameTarget, IAutoMovieMotionError, null> {
    const frame: ReturnType<ReturnType<typeof AutoMovieMotionHumanFrame.prepareAt>> =
      AutoMovieMotionHumanFrame.prepareAt(context, { target: { type: "site", site } })(
        0,
      );
    if (!frame.success) return frame;
    return {
      ...frame,
      value: { type: "surface", under: frame.value.position },
    };
  }
}
