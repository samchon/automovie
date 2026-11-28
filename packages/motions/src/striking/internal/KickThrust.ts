import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { KickForm } from "./KickForm";

/*
 * A kicking leg as two segments from its hip, and the push kick's thrust: the
 * chamber with the knee lifted to the target's height and the ankle's straight
 * travel from it to the contact (`KickSwing` carries both by the body the leg
 * hangs from).
 */
export namespace KickThrust {
  /*
   * A leg from its hip: the thigh to the knee and the shank to the ankle, world
   * metres.
   */
  export interface ILeg {
    /*
     * From the hip joint to the knee joint.
     */
    thigh: IAutoMovieVector3;

    /*
     * From the knee joint to the ankle joint.
     */
    shank: IAutoMovieVector3;
  }

  /*
   * The leg a hip holds on a planted ankle: the two-segment triangle, its knee
   * on the side of the knee the plant was read with (ahead of the body when
   * that knee lies on the hip-to-ankle line). A hip farther from the ankle than
   * the leg is long gives the straight leg toward it, and the shank carries
   * what is missing, so the ankle is still the planted one.
   */
  export function planted(
    hip: IAutoMovieVector3,
    ankle: IAutoMovieVector3,
    knee: IAutoMovieVector3,
    lengths: readonly [number, number],
    forward: IAutoMovieVector3,
  ): ILeg {
    const [upper, lower]: readonly [number, number] = lengths;
    const reach: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      ankle,
      hip,
    );
    const distance: number = AutoMovieEngineVector3.length(reach);
    const axis: IAutoMovieVector3 =
      distance > 1e-9
        ? AutoMovieEngineVector3.scale(reach, 1 / distance)
        : { x: 0, y: -1, z: 0 };
    const span: number = Math.min(
      upper + lower,
      Math.max(Math.abs(upper - lower), distance, 1e-9),
    );
    const along: number =
      (upper * upper - lower * lower + span * span) / (2 * span);
    const out: number = Math.sqrt(Math.max(0, upper * upper - along * along));
    function side(toward: IAutoMovieVector3): IAutoMovieVector3 {
      return AutoMovieEngineVector3.subtract(
        toward,
        AutoMovieEngineVector3.scale(
          axis,
          AutoMovieEngineVector3.dot(toward, axis),
        ),
      );
    }
    const read: IAutoMovieVector3 = side(
      AutoMovieEngineVector3.subtract(knee, hip),
    );
    const bend: IAutoMovieVector3 =
      AutoMovieEngineVector3.length(read) > 1e-6 ? read : side(forward);
    const thigh: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(axis, along),
      AutoMovieEngineVector3.length(bend) > 1e-9
        ? AutoMovieEngineVector3.scale(
            bend,
            out / AutoMovieEngineVector3.length(bend),
          )
        : { x: 0, y: 0, z: 0 },
    );
    return { thigh, shank: AutoMovieEngineVector3.subtract(reach, thigh) };
  }

  /*
   * A thrust's chamber, drawn from its contact leg in the pelvis's frame: the
   * thigh raised in the vertical plane of the contact's reach until the knee
   * stands at the contact ankle's height, at most `KickForm.PUSH_RAISE_MOST`
   * above the level, and the shank folded under it by the chamber's flexion.
   * The foot then waits under the lifted knee, above whatever stands before the
   * shin, where a chamber that only folds the contact leg's knee hangs it ahead
   * of the knee at the height of an opponent's thigh (measured on the staged
   * lead push kick: the foot met the partner's lead thigh at the chamber key).
   */
  export function drawn(
    reached: ILeg,
    lengths: readonly [number, number],
    flexion: number,
    up: IAutoMovieVector3,
  ): ILeg {
    const reach: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      reached.thigh,
      reached.shank,
    );
    const height: number = AutoMovieEngineVector3.dot(reach, up);
    const level: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      reach,
      AutoMovieEngineVector3.scale(up, height),
    );
    const ahead: IAutoMovieVector3 =
      AutoMovieEngineVector3.length(level) > 1e-9
        ? AutoMovieEngineVector3.normalize(level)
        : AutoMovieEngineVector3.normalize(
            AutoMovieEngineVector3.cross({ x: 1, y: 0, z: 0 }, up),
          );
    const most: number =
      KickForm.PUSH_RAISE_MOST * AutoMovieEngineQuaternion.DEG2RAD;
    const raise: number = Math.min(
      most,
      Math.asin(Math.max(-1, Math.min(1, height / lengths[0]))),
    );
    const fold: number = raise - flexion * AutoMovieEngineQuaternion.DEG2RAD;
    function segment(length: number, angle: number): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(ahead, length * Math.cos(angle)),
        AutoMovieEngineVector3.scale(up, length * Math.sin(angle)),
      );
    }
    return {
      thigh: segment(lengths[0], raise),
      shank: segment(lengths[1], fold),
    };
  }

  /*
   * The turn of a thrust's foot from its contact rotation while its shank still
   * points elsewhere than at the contact: the shank's own turn less what the
   * ankle takes up, `KickForm.PUSH_ANKLE_GIVE`. The sole so faces the target
   * before the leg is straight and meets it on the ball, as a push kick is
   * coached with the toes pulled back. Carried rigidly by the shank, the foot
   * arrived toes first: measured on the staged lead push kick, the toe end of
   * the foot's capsule met the partner's trunk 13 ms before the contact, the
   * knee still folded 57.4 degrees.
   * Parameter reached: The contact leg's shank, in the pelvis's frame.
   * Parameter carried: The thrust's shank now, in the same frame.
   * Returns: The rotation to apply before the contact foot's rotation.
   */
  export function footed(
    reached: IAutoMovieVector3,
    carried: IAutoMovieVector3,
  ): IAutoMovieQuaternion {
    const from: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(reached);
    const to: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(carried);
    const angle: number =
      Math.acos(
        Math.max(-1, Math.min(1, AutoMovieEngineVector3.dot(from, to))),
      ) / AutoMovieEngineQuaternion.DEG2RAD;
    const none: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    return angle <= KickForm.PUSH_ANKLE_GIVE
      ? none
      : AutoMovieEngineQuaternion.slerp(
          none,
          AutoMovieEngineMath.rotationBetween(from, to),
          (angle - KickForm.PUSH_ANKLE_GIVE) / angle,
        );
  }

  /*
   * A thrust's leg at a share of its extension: the ankle on the straight line
   * from the chamber's to the contact's, past the contact as far as the least
   * flexion lets the leg reach, and the knee by the two-segment triangle on the
   * side the two ends' knees lie.
   */
  export function thrusting(
    from: ILeg,
    to: ILeg,
    lengths: readonly [number, number],
    least: number,
  ): (share: number) => ILeg {
    const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const start: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      from.thigh,
      from.shank,
    );
    const travel: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.add(to.thigh, to.shank),
      start,
    );
    const longest: number = Math.sqrt(
      lengths[0] ** 2 +
        lengths[1] ** 2 +
        2 *
          lengths[0] *
          lengths[1] *
          Math.cos(least * AutoMovieEngineQuaternion.DEG2RAD),
    );
    return (share: number): ILeg => {
      const at: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        start,
        AutoMovieEngineVector3.scale(travel, share),
      );
      const distance: number = AutoMovieEngineVector3.length(at);
      const within: number = Math.min(1, Math.max(0, share));
      return planted(
        origin,
        distance > longest
          ? AutoMovieEngineVector3.scale(at, longest / distance)
          : at,
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(from.thigh, 1 - within),
          AutoMovieEngineVector3.scale(to.thigh, within),
        ),
        lengths,
        from.thigh,
      );
    };
  }
}
