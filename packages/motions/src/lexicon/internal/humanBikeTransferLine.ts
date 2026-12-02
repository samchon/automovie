import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBikeTransfer,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFrameTurn } from "../../posture/internal/humanFrameTurn";

/*
 * The race line a bicycle transfer meets (World Triathlon Competition Rules
 * §7.1(h, j)): a mount counts a sole wholly on the floor, within `FLOOR`, past
 * the mount line along its heading; a dismount one wholly on the floor short of
 * the dismount line.
 * Parameter line: The line's place and heading on the trajectory.
 * Parameter mount: Whether the transfer mounts.
 * Returns: Whether a sole's points qualify.
 */
export function prepareHumanBikeTransferLine(
  line: IAutoMovieMotionHumanBikeTransfer["line"],
  mount: boolean,
): (sole: readonly IAutoMovieVector3[]) => boolean {
  const onward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    humanFrameTurn(line.heading),
    { x: 0, y: 0, z: 1 },
  );
  const origin: IAutoMovieVector3 = { x: line.x, y: 0, z: line.z };
  const sign: number = mount ? 1 : -1;
  return (sole: readonly IAutoMovieVector3[]): boolean =>
    sole.every(
      (point: IAutoMovieVector3): boolean =>
        Math.abs(point.y) <= humanBikeTransferLine.FLOOR &&
        sign *
          AutoMovieEngineVector3.dot(AutoMovieEngineVector3.subtract(point, origin), onward) >
          0,
    );
}

/*
 * The race line and the stopped bicycle.
 */
export namespace humanBikeTransferLine {
  /*
   * Contact tolerance in metres for the stage's floor.
   */
  export const FLOOR: number = 0.01;

  /*
   * Frame comparison tolerance during the stopped transfer, in metres or
   * unit-vector length.
   */
  export const STILL: number = 1e-6;

  /*
   * Two independent axes exposed by the bicycle's rigid frame.
   */
  export const AXES: readonly IAutoMovieVector3[] = [
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: 1 },
  ];

  /*
   * Prepare whether the bicycle still stands as it stopped: its frame's place
   * and two axes, and both pedals, within `STILL` of the stop.
   * Parameter stopped: The frame at the stop.
   * Parameter from: The pedals at the stop.
   * Returns: The reader of whether nothing has moved, from the frame now and
   * the pedals now; a missing pedal is not still.
   */
  export function prepareStill(
    stopped: IAutoMovieRigidTransform,
    from: Readonly<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
  ): (
    frame: IAutoMovieRigidTransform,
    now: Readonly<Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>>,
  ) => boolean {
    const axes: readonly IAxis[] = AXES.map(
      (axis: IAutoMovieVector3): IAxis => ({
        axis,
        stopped: AutoMovieEngineQuaternion.rotateVector(stopped.rotation, axis),
      }),
    );
    const near = (
      pedal: IAutoMovieVector3 | undefined,
      at: IAutoMovieVector3,
    ): boolean =>
      pedal !== undefined &&
      AutoMovieEngineVector3.length(AutoMovieEngineVector3.subtract(pedal, at)) <=
        STILL;
    return (
      frame: IAutoMovieRigidTransform,
      now: Readonly<Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>>,
    ): boolean =>
      AutoMovieEngineVector3.length(AutoMovieEngineVector3.subtract(frame.position, stopped.position)) <=
        STILL &&
      axes.every(
        ({ axis, stopped: held }: IAxis): boolean =>
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(
              AutoMovieEngineQuaternion.rotateVector(frame.rotation, axis),
              held,
            ),
          ) <= STILL,
      ) &&
      near(now.left, from.left) &&
      near(now.right, from.right);
  }

  /*
   * An axis of the frame and where the stopped frame turns it.
   */
  interface IAxis {
    axis: IAutoMovieVector3;
    stopped: IAutoMovieVector3;
  }
}
