import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanGymMachine,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFoot } from "../../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanPhases } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { admitHumanEntryBase } from "../../action-entry/admitHumanEntryBase";
import { admitHumanEntryFreeHand } from "../../action-entry/admitHumanEntryFreeHand";
import { admitHumanEntryPlanted } from "../../action-entry/admitHumanEntryPlanted";
import { prepareHumanSupportedAction } from "../../base/prepareHumanSupportedAction";
import { MAT_POSES } from "../../exercise-floor/MAT_POSES";
import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { LEFT } from "../../reference-frames/LEFT";
import { ORIGIN } from "../../reference-frames/ORIGIN";
import { SIDES } from "../../reference-frames/SIDES";
import { UP } from "../../reference-frames/UP";
import { prepareHumanBeneathObservation } from "../../reference-frames/prepareHumanBeneathObservation";
import { prepareHumanFrame } from "../../reference-frames/prepareHumanFrame";
import { prepareBenchPressSupport } from "./prepareBenchPressSupport";

/** Place the actual bar on the two-hand path while the back bears on the bench. */
export function prepareBenchPress(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGymMachine.IBenchPress>,
): ReturnType<typeof prepareHumanSupportedAction> {
  const standing: ReturnType<typeof admitHumanEntryBase> = admitHumanEntryBase(
    context,
    ["standing"],
  );
  if (!standing.success) return standing;
  const planted: ReturnType<typeof admitHumanEntryPlanted> = admitHumanEntryPlanted(
    context,
  );
  if (!planted.success) return planted;
  const { count, on, prop, lead, supportGrip, frame, chest, lockout, enter, lower, hold, press } = context.params;
  const repetitions: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "count",
    count,
    {
      kind: "range",
      minimum: 1,
      maximum: Number.MAX_SAFE_INTEGER,
      whole: true,
      unit: "",
    },
  );
  if (!repetitions.success) return repetitions;
  for (const [name, seconds] of Object.entries({ enter, lower, hold, press })) {
    const duration: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
      name,
      seconds,
      {
        kind: "range",
        minimum: 0,
        maximum: null,
        open: "minimum",
        unit: "s",
      },
    );
    if (!duration.success) return duration;
  }
  const reps: number[] = Array.from(
    { length: repetitions.value },
    (_: unknown, index: number): number => index + 1,
  );
  const other: AutoMovieHumanSide = lead === "left" ? "right" : "left";
  const free: ReturnType<typeof admitHumanEntryFreeHand> = admitHumanEntryFreeHand(
    context,
    { side: other, axis: "supportGrip" },
  );
  if (!free.success) return free;
  const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<string>> = AutoMovieMotionHumanPhases.sequenceResult<string>(context, {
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
  if (!clock.success) return withContactWarnings(clock, free);
  const phases: IAutoMovieMotionHumanPhases<string> = clock.value;
  // Lying supine on an elevated bench with feet planted on the floor beneath
  // the knees: thighs lie nearly level along the bench rather than raised 45°
  // as in floor hook-lying, avoiding an asymmetric spine-buckling local minimum.
  const lying: IAutoMovieMotionHumanExerciseKey.IKey = {
    pitch: -90,
    roll: 0,
    yaw: 0,
    lift: 0,
    joints: {
      ...MAT_POSES.hook.joints,
      spine: [0, 0, 0],
      chest: [0, 0, 0],
      leftUpperLeg: [5, 10, 0],
      rightUpperLeg: [5, 10, 0],
      leftLowerLeg: [115, 0, 0],
      rightLowerLeg: [115, 0, 0],
      leftFoot: [15, 0, 0],
      rightFoot: [15, 0, 0],
    },
  };
  const target: IAutoMovieMotionHumanBase.ISupportContact<string> = {
    effector: { type: "back" },
    target: { type: "site", entity: on.subject, site: on.point ?? "surface" },
    start: "lower1",
  };
  return withContactWarnings(prepareHumanSupportedAction(
    context,
    phases,
    AutoMovieMotionHumanBase.support(context, {
      phases, ends: "lying", balance: "free",
      contacts: [...SIDES.map((side: AutoMovieHumanSide): ReturnType<typeof AutoMovieMotionHumanFoot.entryContact<string>> => AutoMovieMotionHumanFoot.entryContact<string>(context, side)), target],
      keys: [
        { time: "lower1", posture: lying },
        { time: "end", posture: lying },
      ],
    }),
    (base: IAutoMovieMotionHumanPreparedPart): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> => {
      const laid: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(context, [base]);
      const time: number = phases.time("lower1");
      const bar: IAutoMovieAffordance | undefined = context.prop(prop).prop.affordances?.find(({ id }: IAutoMovieAffordance): boolean => id === supportGrip);
      if (bar?.aperture === undefined) {
        const refused: ReturnType<typeof refuseHumanMotion> = refuseHumanMotion({
          kind: "affordance", axis: "supportGrip", value: supportGrip,
          reason: "the real shaft's diameter is required to place it at the bottom",
          fix: "name the supporting grip on a sized barbell shaft",
        }, context.offset + time);
        return refused;
      }
      const posture: ReturnType<ReturnType<typeof prepareHumanBeneathObservation>> =
        prepareHumanBeneathObservation(laid)(time);
      if (!posture.success) return posture;
      const posed: IAutoMovieMotionHumanPosture = posture.value;
      function beneath(): IAutoMovieMotionHumanPosture { return posed; }
      const localFrame: ReturnType<ReturnType<ReturnType<typeof prepareHumanFrame>>["at"]> =
        prepareHumanFrame(laid, frame)(beneath).at(time);
      if (!localFrame.success) return withContactWarnings(localFrame, posture);
      const chestFrame: ReturnType<ReturnType<ReturnType<typeof prepareHumanFrame>>["at"]> = prepareHumanFrame(laid, { type: "site", site: "sternum" })(beneath).at(time);
      if (!chestFrame.success) return withContactWarnings(chestFrame, posture, localFrame);
      const local: IAutoMovieRigidTransform = localFrame.value;
      const breast: IAutoMovieRigidTransform = chestFrame.value;
      const outward: ReturnType<typeof AutoMovieCoreQuaternion.rotateVector> = AutoMovieCoreQuaternion.rotateVector(breast.rotation, UP);
      const compose: ReturnType<typeof AutoMovieCoreRigidTransform.prepareCompose> = AutoMovieCoreRigidTransform.prepareCompose(local);
      const guess: IAutoMovieRigidTransform = compose(chest);
      const shaft: ReturnType<typeof AutoMovieCoreQuaternion.rotateVector> = AutoMovieCoreQuaternion.rotateVector(guess.rotation, AutoMovieCoreQuaternion.rotateVector(bar.frame.rotation, LEFT));
      if (Math.abs(AutoMovieCoreVector3.dot(shaft, outward)) > AutoMovieCoreFilmTolerance.SITE) {
        const refused: ReturnType<typeof refuseHumanMotion> = refuseHumanMotion({
          kind: "reach", axis: "chest.rotation", value: chest.rotation,
          reason: "the shaft must run along the sternum's contact plane",
          fix: "turn the bar across the chest, with both grip sites level",
        }, context.offset + time, breast.position);
        return withContactWarnings(refused, posture, localFrame, chestFrame);
      }
      const shaftOrigin: IAutoMovieRigidTransform["position"] = AutoMovieCoreRigidTransform.preparePoint(guess)(bar.frame.translation);
      const distance: number = AutoMovieCoreVector3.dot(AutoMovieCoreVector3.subtract(breast.position, shaftOrigin), shaft);
      const closest: ReturnType<typeof AutoMovieCoreVector3.addScaled> = AutoMovieCoreVector3.addScaled(shaftOrigin, shaft, distance);
      const placed: ReturnType<typeof AutoMovieCoreVector3.addScaled> = AutoMovieCoreVector3.addScaled(breast.position, outward, bar.aperture / 2);
      const down: IAutoMovieRigidTransform = {
        ...guess,
        position: AutoMovieCoreVector3.add(guess.position, AutoMovieCoreVector3.subtract(placed, closest)),
      };
      const up: IAutoMovieRigidTransform = compose(lockout);
      // A barbell shaft is cylindrically symmetric about its grip axis. If the
      // authored 0-deg shaft roll leaves the lead wrist outside ROM after the
      // standing pick-up hand frame lies supine, spin the bar rigidly about its
      // shaft centerline so both grip sites and sternum contact stay invariant.
      const barAxisLocal: ReturnType<typeof AutoMovieCoreQuaternion.rotateVector> =
        AutoMovieCoreQuaternion.rotateVector(bar.frame.rotation, LEFT);
      const barPivot: IAutoMovieRigidTransform["position"] = bar.frame.translation;
      const turnShaft: ReturnType<typeof AutoMovieCoreQuaternion.prepareAxisAngle> =
        AutoMovieCoreQuaternion.prepareAxisAngle(barAxisLocal);
      function spinAboutShaft(
        pose: IAutoMovieRigidTransform,
        degrees: number,
      ): IAutoMovieRigidTransform {
        if (degrees === 0) return pose;
        const spin: ReturnType<typeof turnShaft> = turnShaft(degrees);
        const rotation: ReturnType<typeof AutoMovieCoreQuaternion.normalize> =
          AutoMovieCoreQuaternion.normalize(
            AutoMovieCoreQuaternion.multiply(pose.rotation, spin),
          );
        const beforePivot: ReturnType<typeof AutoMovieCoreQuaternion.rotateVector> =
          AutoMovieCoreQuaternion.rotateVector(pose.rotation, barPivot);
        const afterPivot: ReturnType<typeof AutoMovieCoreQuaternion.rotateVector> =
          AutoMovieCoreQuaternion.rotateVector(rotation, barPivot);
        return {
          position: AutoMovieCoreVector3.add(
            pose.position,
            AutoMovieCoreVector3.subtract(beforePivot, afterPivot),
          ),
          rotation,
        };
      }
      const shaftRolls: readonly number[] = [0, -90, 180, 90, -45, 45, -135, 135];
      let firstResult: ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> | undefined;
      for (const rollDegrees of shaftRolls) {
        const rolledDown: IAutoMovieRigidTransform = spinAboutShaft(down, rollDegrees);
        const rolledUp: IAutoMovieRigidTransform = spinAboutShaft(up, rollDegrees);
        const path: readonly IAutoMovieMotionHumanCustody.IKey<string>[] = [
          { time: "lower1", pose: rolledUp },
          ...reps.flatMap((n: number): IAutoMovieMotionHumanCustody.IKey<string>[] => [
            { time: `chest${n}`, pose: rolledDown },
            { time: `press${n}`, pose: rolledDown },
            { time: n === count ? "locked" : `lower${n + 1}`, pose: rolledUp },
          ]),
        ];
        const attempt: ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> =
          withContactWarnings(prepareBenchPressSupport(context, {
            clocks: [phases],
            parts: [base],
            // The bar moves over the laid body, as it would beneath it.
            contexts: [laid],
            operands: [{
              type: "custodyMove",
              props: {
                prop, frame: { type: "world", transform: ORIGIN }, lead, path, recourse: [],
                support: { side: other, site: supportGrip, freedom: { type: "fixed" }, start: "lower1" },
              },
            }],
          }), posture, localFrame, chestFrame);
        if (attempt.success) return attempt;
        firstResult ??= attempt;
        if (!attempt.errors.some(({ kind }): boolean => kind === "reach"))
          return attempt;
      }
      return firstResult!;

    },
  ), free, clock);
}
