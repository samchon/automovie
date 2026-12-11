import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanFloorStretch,
  IAutoMovieMotionHumanJoints,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanEntry } from "../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { SIDES } from "../reference-frames/SIDES";

/** Fold a seated body over the named extended limb supports. */
export function prepareFloorFold(
  context: IAutoMovieMotionHumanActionContext<
    IAutoMovieMotionHumanFloorStretch.IFold | IAutoMovieMotionHumanFloorStretch.IHurdler
  >,
): IAutoMovieMotionHumanPrepared {
  AutoMovieMotionHumanEntry.base(context, ["seated"]);
  const { enter, hold, release, bend } = context.params;
  const { above, least } = AutoMovieMotionHumanRefusal.Bound;
  above("enter", enter, 0, "s");
  above("hold", hold, 0, "s");
  above("release", release, 0, "s");
  least("bend[0]", bend[0], 0, "deg");
  const phases: IAutoMovieMotionHumanPhases<string> = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "enter", length: enter, fixed: true },
      { name: "reached", length: hold, fixed: true },
      { name: "release", length: release, fixed: true },
    ],
  });
  const { posture } = context.entry;
  const seated: IAutoMovieMotionHumanExerciseKey.IKey = {
    yaw: 0, pitch: posture.pitch, roll: posture.roll, lift: 0, joints: posture.joints,
  };
  const sides: readonly AutoMovieHumanSide[] = "side" in context.params ? [context.params.side] : SIDES;
  const foldedJoints: IAutoMovieMotionHumanJoints.Angles = {
    ...posture.joints,
    spine: [bend[1], 0, 0],
    chest: [bend[2], 0, 0],
  };
  const fold: IAutoMovieMotionHumanExerciseKey.IKey = { ...seated, pitch: bend[0], joints: foldedJoints };
  const contacts: IAutoMovieMotionHumanBase.ISupportContact<string>[] = [
    { effector: { type: "region", region: "seat" }, target: floor("seat") },
    ...sides.map((side: AutoMovieHumanSide): IAutoMovieMotionHumanBase.ISupportContact<string> => ({
      effector: { type: "foot", side, point: "heel" },
      target: floor(side === "left" ? "heelLeft" : "heelRight"),
    })),
  ];
  let bendLeg: IAutoMovieMotionHumanBase.ISelfSupportContact<string> | undefined;
  if ("side" in context.params) {
    const straight: AutoMovieHumanSide = context.params.side;
    const other: AutoMovieHumanSide = straight === "left" ? "right" : "left";
    const [open, turn, knee] = context.params.bent;
    foldedJoints[`${other}UpperLeg`] = [90 + bend[0], open, turn];
    foldedJoints[`${other}LowerLeg`] = [knee, 0, 0];
    const { bone, point, normal } = context.body.surfaces.regions[straight === "left" ? "thighInnerLeft" : "thighInnerRight"];
    bendLeg = {
      effector: { type: "foot", side: other, point: "sole" },
      on: { bone, point, normal },
      start: "reached", end: "release",
    };
  }
  for (const side of sides) {
    foldedJoints[`${side}UpperLeg`] = [90 + bend[0], 0, 0];
    foldedJoints[`${side}LowerLeg`] = [0, 0, 0];
  }
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.support(context, {
      phases, contacts, ends: "seated",
      ...(bendLeg === undefined ? {} : { selfContacts: [bendLeg] }),
      keys: [
        { time: "start", posture: seated },
        { time: "reached", posture: fold },
        { time: "release", posture: fold },
        { time: "end", posture: seated },
      ],
    }),
    parts: [],
    decisive: "reached",
  });

  function floor(site: string): IAutoMovieMotionFrameTarget {
    return {
      type: "surface",
      under: AutoMovieMotionHumanFrame.prepareAt(context, { target: { type: "site", site } })(0).position,
    };
  }
}
