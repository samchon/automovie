import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanGymMachine,
  IAutoMovieMotionHumanPhases,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanCustody } from "../../../authoring/AutoMovieMotionHumanCustody";
import { AutoMovieMotionHumanEntry } from "../../../authoring/AutoMovieMotionHumanEntry";
import { AutoMovieMotionHumanFoot } from "../../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanPhases } from "../../../authoring/AutoMovieMotionHumanPhases";
import { MAT_POSES } from "../../exercise-floor/MAT_POSES";
import { SIDES } from "../../reference-frames/SIDES";
import { LEFT } from "../../reference-frames/LEFT";
import { ORIGIN } from "../../reference-frames/ORIGIN";
import { UP } from "../../reference-frames/UP";
import { prepareHumanBeneath } from "../../reference-frames/prepareHumanBeneath";
import { prepareHumanFrame } from "../../reference-frames/prepareHumanFrame";
import { admitHumanEntryBase } from "../../action-entry/requireHumanEntryBase";
import { admitHumanEntryPlanted } from "../../action-entry/requireHumanEntryPlanted";
import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { prepareHumanSupportedAction } from "../../base/prepareHumanSupportedAction";

/** Place the actual bar on the two-hand path while the back bears on the bench. */
export function prepareBenchPress(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGymMachine.IBenchPress>,
): ReturnType<typeof prepareHumanSupportedAction> {
  const standing: ReturnType<typeof admitHumanEntryBase> = admitHumanEntryBase(context, ["standing"]);
  if (!standing.success) return standing;
  const planted: ReturnType<typeof admitHumanEntryPlanted> = admitHumanEntryPlanted(context);
  if (!planted.success) return planted;
  const { count, on, prop, lead, supportGrip, frame, chest, lockout, enter, lower, hold, press } = context.params;
  const repetitions: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange("count", count, {
    kind: "range", minimum: 1, maximum: Number.MAX_SAFE_INTEGER, whole: true, unit: "",
  });
  if (!repetitions.success) return repetitions;
  for (const [name, seconds] of Object.entries({ enter, lower, hold, press })) {
    const duration: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(name, seconds, {
      kind: "range", minimum: 0, maximum: null, open: "minimum", unit: "s",
    });
    if (!duration.success) return duration;
  }
  const reps: number[] = Array.from({ length: repetitions.value }, (_, index: number): number => index + 1);
  const other = lead === "left" ? "right" : "left";
  AutoMovieMotionHumanEntry.free(context, { side: other, axis: "supportGrip" });
  const phases: IAutoMovieMotionHumanPhases<string> = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "prepare", length: enter, fixed: true },
      ...reps.flatMap((n: number): IAutoMovieMotionHumanPhases.IPhase[] => [
        { name: `lower${n}`, length: lower, fixed: true },
        { name: `chest${n}`, length: hold, fixed: true },
        { name: `press${n}`, length: press, fixed: true },
      ]),
      { name: "locked", length: 0, fixed: true },
    ],
  });
  const lying: IAutoMovieMotionHumanExerciseKey.IKey = { ...MAT_POSES.hook, yaw: 0, lift: 0 };
  const target: IAutoMovieMotionHumanBase.ISupportContact<string> = {
    effector: { type: "back" },
    target: { type: "site", entity: on.subject, site: on.point ?? "surface" },
    start: "lower1",
  };
  return prepareHumanSupportedAction(
    context,
    phases,
    AutoMovieMotionHumanBase.support(context, {
      phases, ends: "lying", balance: "free",
      contacts: [...SIDES.map((side) => AutoMovieMotionHumanFoot.entryContact<string>(context, side)), target],
      keys: [
        { time: "lower1", posture: lying },
        { time: "end", posture: lying },
      ],
    }),
    (base) => {
      const laid: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(context, [base]);
      const time: number = phases.time("lower1");
      const bar: IAutoMovieAffordance | undefined = context.prop(prop).prop.affordances?.find(({ id }) => id === supportGrip);
      if (bar?.aperture === undefined) {
        const refused: ReturnType<typeof refuseHumanMotion> = refuseHumanMotion({
          kind: "affordance", axis: "supportGrip", value: supportGrip,
          reason: "the real shaft's diameter is required to place it at the bottom",
          fix: "name the supporting grip on a sized barbell shaft",
        }, context.offset + time);
        return refused;
      }
      const beneath: ReturnType<typeof prepareHumanBeneath> = prepareHumanBeneath(laid);
      const local: IAutoMovieRigidTransform = prepareHumanFrame(laid, frame)(beneath).at(time);
      const breast: IAutoMovieRigidTransform = prepareHumanFrame(laid, { type: "site", site: "sternum" })(beneath).at(time);
      const outward: ReturnType<typeof AutoMovieEngineQuaternion.rotateVector> = AutoMovieEngineQuaternion.rotateVector(breast.rotation, UP);
      const compose = AutoMovieEngineRigidTransform.prepareCompose(local);
      const guess: IAutoMovieRigidTransform = compose(chest);
      const shaft: ReturnType<typeof AutoMovieEngineQuaternion.rotateVector> = AutoMovieEngineQuaternion.rotateVector(guess.rotation, AutoMovieEngineQuaternion.rotateVector(bar.frame.rotation, LEFT));
      if (Math.abs(AutoMovieEngineVector3.dot(shaft, outward)) > AutoMovieEngineFilmTolerance.SITE) {
        const refused: ReturnType<typeof refuseHumanMotion> = refuseHumanMotion({
          kind: "reach", axis: "chest.rotation", value: chest.rotation,
          reason: "the shaft must run along the sternum's contact plane",
          fix: "turn the bar across the chest, with both grip sites level",
        }, context.offset + time, breast.position);
        return refused;
      }
      const shaftOrigin = AutoMovieEngineRigidTransform.preparePoint(guess)(bar.frame.translation);
      const distance: number = AutoMovieEngineVector3.dot(AutoMovieEngineVector3.subtract(breast.position, shaftOrigin), shaft);
      const closest: ReturnType<typeof AutoMovieEngineVector3.addScaled> = AutoMovieEngineVector3.addScaled(shaftOrigin, shaft, distance);
      const placed: ReturnType<typeof AutoMovieEngineVector3.addScaled> = AutoMovieEngineVector3.addScaled(breast.position, outward, bar.aperture / 2);
      const down: IAutoMovieRigidTransform = {
        ...guess,
        position: AutoMovieEngineVector3.add(guess.position, AutoMovieEngineVector3.subtract(placed, closest)),
      };
      const up: IAutoMovieRigidTransform = compose(lockout);
      const path: readonly IAutoMovieMotionHumanCustody.IKey<string>[] = [
        { time: "lower1", pose: up },
        ...reps.flatMap((n: number): IAutoMovieMotionHumanCustody.IKey<string>[] => [
          { time: `chest${n}`, pose: down },
          { time: `press${n}`, pose: down },
          { time: n === count ? "locked" : `lower${n + 1}`, pose: up },
        ]),
      ];
      return AutoMovieMotionHumanAuthoring.prepareResult(context, {
        phases, base,
        parts: [AutoMovieMotionHumanCustody.move(laid, {
          phases, prop, frame: { type: "world", transform: ORIGIN }, lead, path, recourse: [],
          support: { side: other, site: supportGrip, freedom: { type: "fixed" }, start: "lower1" },
        })],
        decisive: "locked",
      });

    },
  );
}
