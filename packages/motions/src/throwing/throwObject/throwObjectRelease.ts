import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanThrowObjectForm,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanHand } from "../../posture/internal/HumanHand";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { throwObjectForm } from "./throwObjectForm";
import { HUMAN_TRUNK_POSE_CHEST } from "../../compose/internal/HUMAN_TRUNK_POSE_CHEST";
import { humanTrunkPoseIncline } from "../../compose/internal/humanTrunkPoseIncline";
import { humanFramePoint } from "../../posture/internal/humanFramePoint";
import { humanFrameLocal } from "../../posture/internal/humanFrameLocal";

/*
 * The throw's trunk and its release place, read by `throwObject`.
 *
 * The trunk is a twist shared by the chest and the spine with a forward
 * inclination added through the spine and the chest alone (`humanTrunkPoseIncline`
 * with no pelvis share), so a throw performed over a carrier never claims the
 * pelvis. At release the trunk is square to the line and inclined by the
 * style's `throwObjectForm.TILT`, so the release is read from the throwing
 * shoulder of that pose, not of the standing one: where a study gives the
 * elbow's flexion at release (`throwObjectForm.ELBOW`) the wrist stands the
 * shoulder-to-wrist distance that flexion leaves (the law of cosines on the
 * upper arm and the forearm) along the place's direction and the grip the held
 * hand's grip offset beyond it; otherwise the place is the style's
 * `throwObjectForm.PLACES` release from that shoulder. An underarm throw
 * takes its release height from the throwing hip, so the grip passes the
 * same landmark on differently proportioned bodies.
 */
export namespace throwObjectRelease {
  /*
   * The trunk's joints for a twist and a forward inclination.
   * Parameter joints: The posture's joints.
   * Parameter twist: The trunk's twist, degrees; positive toward the performer's
   * left.
   * Parameter tilt: The forward inclination, degrees.
   * Returns: The joints with the chest and the spine written.
   */
  export function trunk(
    joints: IAutoMovieMotionHumanPosture["joints"],
    twist: number,
    tilt: number,
  ): IAutoMovieMotionHumanPosture["joints"] {
    return humanTrunkPoseIncline(
      {
        ...joints,
        chest: [0, 0, HUMAN_TRUNK_POSE_CHEST * twist],
        spine: [0, 0, (1 - HUMAN_TRUNK_POSE_CHEST) * twist],
      },
      tilt,
      0,
    ).joints;
  }

  /*
   * What the release place is read from.
   */
  export interface IProps {
    /*
     * The thrower.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The throwing hand.
     */
    side: AutoMovieHumanSide;

    /*
     * The style.
     */
    style: IAutoMovieMotionHumanThrowObjectForm.Style;

    /*
     * The standing posture the places are read on.
     */
    standing: IAutoMovieMotionHumanPosture;

    /*
     * The hand's world rotation at release.
     */
    held: IAutoMovieQuaternion;
  }

  /*
   * The grip's place at release.
   * Parameter props: The thrower, the hand, the style, the standing posture and the
   * held rotation.
   * Returns: World metres.
   */
  export function point(props: IProps): IAutoMovieVector3 {
    const { body, side, style, standing } = props;
    const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
    const frame: IAutoMovieMotionHumanFrame = {
      origin: standing.root,
      yaw: standing.yaw,
    };
    const upperArm: AutoMovieHumanoidBone = `${side}UpperArm`;
    const upperLeg: AutoMovieHumanoidBone = `${side}UpperLeg`;
    const requested: readonly AutoMovieHumanoidBone[] = (
      style === "underarm" ? [upperArm, upperLeg] : [upperArm]
    ).filter(
      (
        value: AutoMovieHumanoidBone,
        at: number,
        list: readonly AutoMovieHumanoidBone[],
      ): boolean => list.indexOf(value) === at,
    );
    const bones: IAutoMovieResolvedBones = poseBones(
      body,
      resolveHumanPosture(
        body,
        {
          ...standing,
          joints: trunk(standing.joints, 0, throwObjectForm.TILT[style]),
        },
        undefined,
        {},
        requested,
      ).pose,
      requested,
    );
    const shoulder: IAutoMovieVector3 = humanFrameLocal(
      frame,
      bones[AutoMovieEngineBoneIndex[upperArm]]!.worldPosition,
    );
    const outward: number = side === "left" ? 1 : -1;
    const share: IAutoMovieVector3 = throwObjectForm.PLACES[style].release;
    const flexion: number | undefined = throwObjectForm.ELBOW[style];
    if (flexion === undefined) {
      const arm: number = m.upperArm + m.forearm;
      const point: IAutoMovieVector3 = humanFramePoint(frame, {
        x: shoulder.x + outward * share.x * arm,
        y: shoulder.y + share.y * arm,
        z: shoulder.z + share.z * arm,
      });
      return style === "underarm"
        ? {
            ...point,
            y: bones[AutoMovieEngineBoneIndex[upperLeg]]!.worldPosition.y,
          }
        : point;
    }
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
      x: outward * share.x,
      y: share.y,
      z: share.z,
    });
    const bent: number = (flexion * Math.PI) / 180;
    const reach: number = Math.sqrt(
      m.upperArm ** 2 +
        m.forearm ** 2 +
        2 * m.upperArm * m.forearm * Math.cos(bent),
    );
    const wrist: IAutoMovieVector3 = humanFramePoint(
      frame,
      AutoMovieEngineVector3.add(
        shoulder,
        AutoMovieEngineVector3.scale(along, reach),
      ),
    );
    return AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.scale(wrist, 2),
      HumanHand.place(body, side, "grip", wrist, props.held, "relaxed").point,
    );
  }
}
