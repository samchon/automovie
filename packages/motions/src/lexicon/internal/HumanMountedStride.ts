import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { HumanMountedFrame } from "./HumanMountedFrame";
import type { HumanRideHands } from "./HumanRideHands";

/*
 * What a rider out of the saddle does once a stride: the pelvis rides the
 * carrier's path averaged over a stride instead of the back's every rise and
 * fall, the decoupling of the jockey's crouch (Pfau et al. 2009, Science
 * 325:289), and in a hand ride the hands push along the reins and back.
 */
export namespace HumanMountedStride {
  /*
   * Carrier readings averaged over a stride: eight, a reading every eighth of
   * the stride, which cancels every harmonic of the stride below the eighth.
   */
  export const SAMPLES: number = 8;

  /*
   * How far a hand ride pushes the hands along the reins from their hold,
   * forearm lengths each way (provisional).
   */
  export const PUSH: number = 0.25;

  /*
   * A point given in the carrier frame, carried by the carrier's frame averaged
   * over one stride centred on a film second.
   * Parameter carrier: The carrier frame reader.
   * Parameter stride: The stride, seconds.
   * Returns: A reader of a second and the point in the carrier frame, giving
   * the averaged world point, metres.
   */
  export function prepareLevel(
    carrier: HumanMountedFrame.Reader,
    stride: number,
  ): (t: number, point: IAutoMovieVector3) => IAutoMovieVector3 {
    const offsets: number[] = [];
    for (let k: number = 0; k < SAMPLES; ++k)
      offsets.push(((k + 0.5) / SAMPLES - 0.5) * stride);
    return (t: number, point: IAutoMovieVector3): IAutoMovieVector3 => {
      let sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      for (const offset of offsets) {
        const at: IAutoMovieRigidTransform = carrier(t + offset);
        sum = AutoMovieEngineVector3.add(
          sum,
          AutoMovieEngineVector3.add(at.position, AutoMovieEngineQuaternion.rotateVector(at.rotation, point)),
        );
      }
      return AutoMovieEngineVector3.scale(sum, 1 / SAMPLES);
    };
  }

  /*
   * A held grip moved along its own axis by a distance: toward what it leads
   * for a positive one, the hand taking a rein shorter.
   * Parameter grip: The grip where the carrier has it.
   * Parameter metres: How far along the axis.
   * Returns: The moved grip.
   */
  export function along(
    grip: HumanRideHands.IMaterialGrip,
    metres: number,
  ): HumanRideHands.IMaterialGrip {
    if (grip.axis === undefined || metres === 0) return grip;
    return {
      ...grip,
      point: AutoMovieEngineVector3.add(
        grip.point,
        AutoMovieEngineVector3.scale(grip.axis, metres),
      ),
    };
  }

  /*
   * A held grip moved along its own axis, toward what it leads and back, once a
   * stride: a jockey's hand ride along the reins.
   * Parameter stride: The stride, seconds.
   * Returns: A reader of the grip where the carrier has it, the seconds into
   * the stride clock and how far the hands go each way (metres), giving the
   * moved grip.
   */
  export function preparePush(
    stride: number,
  ): (
    grip: HumanRideHands.IMaterialGrip,
    t: number,
    reach: number,
  ) => HumanRideHands.IMaterialGrip {
    return (
      grip: HumanRideHands.IMaterialGrip,
      t: number,
      reach: number,
    ): HumanRideHands.IMaterialGrip => {
      if (grip.axis === undefined || reach === 0) return grip;
      return {
        ...grip,
        point: AutoMovieEngineVector3.add(
          grip.point,
          AutoMovieEngineVector3.scale(
            grip.axis,
            reach * Math.sin((2 * Math.PI * t) / stride),
          ),
        ),
      };
    };
  }
}
