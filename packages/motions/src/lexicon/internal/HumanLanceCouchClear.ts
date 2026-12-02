import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanLanceCouchCarriage } from "./HumanLanceCouchCarriage";

/*
 * Whether a carriage keeps its grip, the middle of its forearm and its elbow
 * clear of the horse's shapes by `CLEAR`.
 * Parameter horse: The horse's body.
 * Parameter laid: The carriage, in the seat frame.
 * Returns: Whether every point clears.
 */
export function prepareHumanLanceCouchClear(
  horse: HumanLanceCouchClear.IHorseBody,
): (laid: HumanLanceCouchCarriage.ICarriage) => boolean {
  const apart: (point: IAutoMovieVector3) => number = prepareApart(
    horse.shapes,
  );
  return (laid: HumanLanceCouchCarriage.ICarriage): boolean => {
    const points: IAutoMovieVector3[] = [
      laid.hand.point,
      AutoMovieEngineVector3.prepareLerp(laid.hand.point, laid.elbow)(0.5),
      laid.elbow,
    ];
    return points.every(
      (p: IAutoMovieVector3): boolean =>
        apart(AutoMovieEngineVector3.add(horse.seat, p)) >= CLEAR,
    );
  };
}

/*
 * `HumanLanceCouchClear` and its records.
 */
export namespace HumanLanceCouchClear {
  /*
   * The horse's body as a carriage keeps clear of it: its rest shapes, and
   * where the seat lies in its model.
   */
  export interface IHorseBody {
    /*
     * The horse's physical shapes in its model frame.
     */
    shapes: readonly IAutoMoviePhysicalShape[];

    /*
     * The seat contact's point in the horse's model frame, metres; the seat
     * frame's axes are the model's.
     */
    seat: IAutoMovieVector3;
  }
}

/*
 * How near the horse's shapes a hand, forearm or elbow may come, metres: half a
 * hand's thickness with the skin (provisional).
 */
const CLEAR: number = 0.06;

/*
 * A point's least signed distance from shapes in their common frame, metres:
 * exact for a sphere, a capsule and a box, and from a hull's bounding sphere
 * about its centroid, which never reads a hull nearer than it is.
 */
function prepareApart(
  shapes: readonly IAutoMoviePhysicalShape[],
): (point: IAutoMovieVector3) => number {
  // Each shape's way back into its own frame, and a hull's bounding sphere.
  const prepared: {
    shape: IAutoMoviePhysicalShape;
    back: IAutoMovieQuaternion;
    centre: IAutoMovieVector3 | undefined;
    radius: number | undefined;
  }[] = shapes.map(
    (
      shape: IAutoMoviePhysicalShape,
    ): {
      shape: IAutoMoviePhysicalShape;
      back: IAutoMovieQuaternion;
      centre: IAutoMovieVector3 | undefined;
      radius: number | undefined;
    } => {
      const back: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        shape.transform.rotation,
      );
      if (
        shape.kind === "sphere" ||
        shape.kind === "capsule" ||
        shape.kind === "box"
      )
        return { shape, back, centre: undefined, radius: undefined };
      const centre: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        shape.points.reduce(
          (sum: IAutoMovieVector3, v: IAutoMovieVector3): IAutoMovieVector3 =>
            AutoMovieEngineVector3.add(sum, v),
          { x: 0, y: 0, z: 0 },
        ),
        1 / shape.points.length,
      );
      const radius: number = Math.max(
        ...shape.points.map((v: IAutoMovieVector3): number =>
          AutoMovieEngineVector3.distance(v, centre),
        ),
      );
      return { shape, back, centre, radius };
    },
  );
  return (point: IAutoMovieVector3): number => {
    let least: number = Infinity;
    for (const { shape, back, centre, radius } of prepared) {
      const l: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        back,
        AutoMovieEngineVector3.subtract(point, shape.transform.position),
      );
      let d: number;
      if (shape.kind === "sphere")
        d = AutoMovieEngineVector3.length(l) - shape.radius;
      else if (shape.kind === "capsule")
        d =
          AutoMovieEngineVector3.length({
            x: l.x,
            y:
              l.y - Math.max(-shape.halfLength, Math.min(shape.halfLength, l.y)),
            z: l.z,
          }) - shape.radius;
      else if (shape.kind === "box") {
        const q: IAutoMovieVector3 = {
          x: Math.abs(l.x) - shape.halfExtents.x,
          y: Math.abs(l.y) - shape.halfExtents.y,
          z: Math.abs(l.z) - shape.halfExtents.z,
        };
        d =
          AutoMovieEngineVector3.length({
            x: Math.max(q.x, 0),
            y: Math.max(q.y, 0),
            z: Math.max(q.z, 0),
          }) + Math.min(Math.max(q.x, q.y, q.z), 0);
      } else d = AutoMovieEngineVector3.distance(l, centre!) - radius!;
      least = Math.min(least, d);
    }
    return least;
  };
}
