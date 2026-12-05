import {
  AutoMovieEngineKinematics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanDigitGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareFitHumanDigits } from "../body-kinematics/prepareFitHumanDigits";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import type { Voicing as ResolvePianoScoreVoicingVoicing } from "./resolve-piano-score-voicing/Voicing";
import { prepareFrame as humanHandPrepareFrame } from "../hand-placement/human-hand/prepareFrame";
import type { Note as ResolvePianoScoreVoicingNote } from "./resolve-piano-score-voicing/Note";

/*
 * Fit a voicing's digits from the arms already placed at a scored boundary. An
 * undepressed fit supplies the resting shape for transport. At each checked
 * chord boundary every digit must reach from the same fitted wrist.
 * Parameter body: The seated performer's rig.
 * Parameter voicing: The scored targets and their common hand shape.
 * Returns: From the pose with both arm goals fitted at the boundary and whether
 * the keys are at the bottom of their travel, the fitted angles of this hand.
 */
export function prepareFitPianoScoreContact(
  body: IAutoMovieMotionHumanBody,
  voicing: ResolvePianoScoreVoicingVoicing,
): (
  arms: IAutoMoviePose,
  down: boolean,
) => IAutoMovieMotionHumanPosture["joints"] {
  const { notes, shape } = voicing;
  // Each digit's goals at the top of its travel and at the bottom, with the
  // fingertip surface that must reach them.
  const digits: IDigit[] = notes.map(
    ({ score, digit, points, normal }: (typeof notes)[number]): IDigit => ({
      score,
      digit,
      top: { point: points[0], normal, surface: "tip", contact: true },
      bottom: { point: points[1], normal, surface: "tip", contact: true },
      tip: humanHandPrepareFrame(
        body,
        score.hand,
        `${score.digit}Tip` as IAutoMovieMotionHumanHand.DigitSurface,
      ),
    }),
  );
  const fit: ReturnType<typeof prepareFitHumanDigits> =
    prepareFitHumanDigits(body);
  const clamp: ReturnType<typeof AutoMovieEngineKinematics.prepareClampPose> =
    AutoMovieEngineKinematics.prepareClampPose(body.skeleton);
  const placed: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const top: NonNullable<IAutoMovieMotionHumanPosture["digits"]> = {};
  const bottom: NonNullable<IAutoMovieMotionHumanPosture["digits"]> = {};
  for (const item of digits) {
    top[item.digit] = item.top;
    bottom[item.digit] = item.bottom;
  }
  return (
    arms: IAutoMoviePose,
    down: boolean,
  ): IAutoMovieMotionHumanPosture["joints"] => {
    const fingering: IAutoMoviePose = {
      ...arms,
      joints: arms.joints.map(
        (joint: IAutoMovieJointPose): IAutoMovieJointPose => {
          const angles: readonly [number, number, number] | undefined =
            shape[joint.bone];
          return angles === undefined
            ? joint
            : {
                ...joint,
                flexion: angles[0],
                abduction: angles[1],
                twist: angles[2],
              };
        },
      ),
    };
    const goals: NonNullable<IAutoMovieMotionHumanPosture["digits"]> = down
      ? bottom
      : top;
    const fitted: IAutoMoviePose = fit(clamp(fingering), goals);
    if (notes.length > 1) {
      const bones: IAutoMovieResolvedBones = placed(fitted);
      for (const { score, digit, tip: frame, top: reach, bottom: land } of digits) {
        const goal: IAutoMovieHumanDigitGoal = down ? land : reach;
        const tip: IAutoMovieVector3 = frame(bones).point;
        const miss: number = AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(tip, goal.point),
        );
        if (miss > PIANO_CONTACT_TOLERANCE)
          throw new AutoMovieMotionHumanRefusal({
            kind: "reach",
            axis: "notes.key",
            value: score.key,
            reason: `${digit} misses ${score.key} by ${miss.toFixed(4)} m from the shared wrist`,
            feasible: {
              kind: "range",
              minimum: 0,
              maximum: PIANO_CONTACT_TOLERANCE,
              unit: "m",
            },
            fix: "use a narrower chord or change the fingering or bench placement",
          });
      }
    }

    const out: IAutoMovieMotionHumanPosture["joints"] = { ...shape };
    for (const joint of fitted.joints)
      if (notes.some(({ digit }): boolean => joint.bone.startsWith(digit)))
        out[joint.bone] = [
          joint.flexion ?? 0,
          joint.abduction ?? 0,
          joint.twist ?? 0,
        ];
    return out;
  };
}

/*
 * One digit of a voicing: its note, its goals at the top of its key's travel
 * and at the bottom, and the fingertip surface that reaches them.
 */
interface IDigit {
  score: ResolvePianoScoreVoicingNote["score"];
  digit: ResolvePianoScoreVoicingNote["digit"];
  tip: ReturnType<typeof humanHandPrepareFrame>;
  top: IAutoMovieHumanDigitGoal;
  bottom: IAutoMovieHumanDigitGoal;
}

/*
 * Provisional 5 mm polygon-rig margin used by the piano score contact spec.
 */
const PIANO_CONTACT_TOLERANCE: number = 0.005;
