import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigLink,
  IAutoMovieRigidTransform,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsFluidDrag } from "../../services/AutoMoviePhysicsFluidDrag";
import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { prepareInfluence } from "../influence/prepareInfluence";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

const WORLD: AutoMoviePhysicsInfluencePreparing.IFrameMoving = {
  type: "moves",
  move: {
    place: stand("place", [0, 0, 0]),
    attitude: stand("attitude", [0, 0, 0, 1]),
  },
};

/**
 * Measure the effective drag area `C_D · A` (m²) of links at rest under an
 * inviscid stream approaching from direction `out`, using the same fluid
 * influence law that simulations read.
 *
 * Follows the standard quadratic drag law `F_D = ½ ρ v² C_D A` (Munson,
 * Okiishi, Huebsch and Rothmayer, *Fundamentals of Fluid Mechanics*, 7th ed.,
 * ch. 9, eq. 9.21): evaluating each link under a unit-speed inviscid stream of
 * density `2 kg/m³` gives unit dynamic pressure (`½ ρ v² = 1 Pa`), so the
 * resulting drag force along the stream equals `C_D · A` in square metres.
 */
export function measureLinksDragArea(
  props: AutoMoviePhysicsFluidDrag.IMeasureProps,
): number {
  const { links, frames, out, flow } = props;
  const outLength: number = AutoMovieGeometryMath.hypot(out.x, out.y, out.z);
  if (!(outLength > 0) || !Number.isFinite(outLength)) return 0;
  const unitOut: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    out,
    1 / outLength,
  );

  return links.reduce(
    (
      sum: number,
      { id, solids }: Pick<IAutoMovieRigLink, "id" | "solids">,
    ): number => {
      if (solids.length === 0) return sum;
      const frame: IAutoMovieRigidTransform | undefined = frames.get(id);
      if (frame === undefined) return sum;
      const from: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
        AutoMovieGeometryQuaternion.inverse(frame.rotation),
        unitOut,
      );
      const { value } = prepareInfluence({
        body: {
          body: 0,
          links: [{ mass: 1, centre: ZERO, solids, flow, moves: null }],
        },
        laws: [
          {
            // Half of density 2 times unit speed squared equals 1.
            type: "fluid",
            statement: 0,
            during: { start: 0, end: 1 },
            size: null,
            on: [0],
            surface: WORLD,
            bounded: false,
            density: 2,
            viscosity: 0,
            flow: AutoMovieGeometryVector3.scale(from, -1),
          },
        ],
        gravity: ZERO,
        interval: { start: 0, end: 1 },
        tolerance: 1e-9,
      });
      const force: Float64Array = new Float64Array(6);
      value.read(
        0,
        Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0),
        force,
      );
      return sum - (force[0]! * from.x + force[1]! * from.y + force[2]! * from.z);
    },
    0,
  );
}

function stand(
  kind: "place" | "attitude",
  values: readonly number[],
): IAutoMovieStagedCurve {
  return {
    kind,
    width: values.length as 3 | 4,
    times: Float64Array.of(0, 1),
    coefficients: Float64Array.from(
      values.flatMap((value: number): readonly number[] => [value, 0, 0, 0]),
    ),
  };
}
