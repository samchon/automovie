import type {
  IAutoMovieSoftAerodynamics,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsWind } from "../../physics/dynamics/AutoMoviePhysicsWind";
import type { IGarmentTerm } from "../garment-newton/IGarmentTerm";
import { readWindElementForce } from "../wind/readWindElementForce";

/**
 * Let the air push and drag a cloth within an implicit step.
 *
 * The step reads each face's area, facing and relative speed once, where it begins. The
 * drag then stays proportional to the velocity that the step ends with, so it slows a
 * light cloth toward the air's own speed and never past it, whatever the interval.
 *
 * @reference Bullet d3afe76132fc (zlib), btSoftBody::addAeroForceToFace: drag and lift of a face.
 * @reference Godot 8bcb7986fa (MIT), GodotSoftBody3D::apply_forces: one sample at the
 * centroid, shared equally by the three corners.
 */
export function prepareGarmentWind(props: {
  indices: readonly number[];
  positions: Float64Array;
  velocities: Float64Array;
  aerodynamics: IAutoMovieSoftAerodynamics;
  field: AutoMoviePhysicsWind.IField;
  /** Seconds per step. */
  interval: number;
}): {
  /** Read the faces where the next step begins, in the air of an instant. */
  begin: (seconds: number) => void;
  term: IGarmentTerm;
} {
  const { indices, positions, velocities, field, interval } = props;
  const { drag, lift, twoSided } = props.aerodynamics;
  const faces: number = indices.length / 3;
  /** Drag per relative speed, scaled by the interval. */
  const hold: Float64Array = new Float64Array(faces);
  /** Where the air carries each centroid. */
  const aim: Float64Array = new Float64Array(3 * faces);
  /** Lift, scaled by the squared interval. */
  const rise: Float64Array = new Float64Array(3 * faces);
  const block: Float64Array = new Float64Array(9);

  const point = (rows: Float64Array, particle: number): IAutoMovieVector3 =>
    ({
      x: rows[3 * particle]!,
      y: rows[3 * particle + 1]!,
      z: rows[3 * particle + 2]!,
    });
  function middle(rows: Float64Array, face: number): IAutoMovieVector3 {
    const a: IAutoMovieVector3 = point(rows, indices[3 * face]!);
    const b: IAutoMovieVector3 = point(rows, indices[3 * face + 1]!);
    const c: IAutoMovieVector3 = point(rows, indices[3 * face + 2]!);
    return {
      x: (a.x + b.x + c.x) / 3,
      y: (a.y + b.y + c.y) / 3,
      z: (a.z + b.z + c.z) / 3,
    };
  }
  /** The way of a centroid that the air has not carried it. */
  function lag(face: number): [number, number, number] {
    const { x, y, z } = middle(positions, face);
    return [x - aim[3 * face]!, y - aim[3 * face + 1]!, z - aim[3 * face + 2]!];
  }

  return {
    begin: (seconds): void => {
      for (let f: number = 0; f < faces; ++f) {
        const a: IAutoMovieVector3 = point(positions, indices[3 * f]!);
        const b: IAutoMovieVector3 = point(positions, indices[3 * f + 1]!);
        const c: IAutoMovieVector3 = point(positions, indices[3 * f + 2]!);
        const [ux, uy, uz] = [b.x - a.x, b.y - a.y, b.z - a.z];
        const [vx, vy, vz] = [c.x - a.x, c.y - a.y, c.z - a.z];
        const nx: number = uy * vz - uz * vy;
        const ny: number = uz * vx - ux * vz;
        const nz: number = ux * vy - uy * vx;
        const twice: number = Math.hypot(nx, ny, nz);
        const centre: IAutoMovieVector3 = middle(positions, f);
        const air: IAutoMovieVector3 = field.at(centre, seconds);
        const velocity: IAutoMovieVector3 = middle(velocities, f);
        const speed: number = Math.hypot(velocity.x - air.x, velocity.y - air.y, velocity.z - air.z);
        hold[f] = 0;
        rise.fill(0, 3 * f, 3 * f + 3);
        aim[3 * f] = centre.x + interval * air.x;
        aim[3 * f + 1] = centre.y + interval * air.y;
        aim[3 * f + 2] = centre.z + interval * air.z;
        if (!twice || !speed) continue;
        const face = { area: twice / 2, normal: { x: nx / twice, y: ny / twice, z: nz / twice }, velocity, air, twoSided };
        const pull: IAutoMovieVector3 = readWindElementForce({ ...face, drag, lift: 0 });
        hold[f] = interval * Math.hypot(pull.x, pull.y, pull.z) / speed;
        const up: IAutoMovieVector3 = readWindElementForce({ ...face, drag: 0, lift });
        rise[3 * f] = interval * interval * up.x;
        rise[3 * f + 1] = interval * interval * up.y;
        rise[3 * f + 2] = interval * interval * up.z;
      }
    },
    term: {
      energy: (): number => {
        let sum: number = 0;
        for (let f: number = 0; f < faces; ++f) {
          const [x, y, z] = lag(f);
          sum += hold[f]! / 2 * (x * x + y * y + z * z);
          sum -= rise[3 * f]! * x + rise[3 * f + 1]! * y + rise[3 * f + 2]! * z;
        }
        return sum;
      },
      force: (gradient): void => {
        for (let f: number = 0; f < faces; ++f) {
          const way = lag(f);
          for (let axis: number = 0; axis < 3; ++axis) {
            const share: number = (hold[f]! * way[axis]! - rise[3 * f + axis]!) / 3;
            for (let k: number = 0; k < 3; ++k)
              gradient[3 * indices[3 * f + k]! + axis]! += share;
          }
        }
      },
      stiffen: (add): void => {
        for (let f: number = 0; f < faces; ++f) {
          if (!hold[f]) continue;
          for (let k: number = 0; k < 9; k += 4) block[k] = hold[f]! / 9;
          for (let i: number = 0; i < 3; ++i)
            for (let j: number = 0; j < 3; ++j) {
              const row: number = indices[3 * f + i]!;
              const column: number = indices[3 * f + j]!;
              if (row >= column) add(row, column, block);
            }
        }
      },
    },
  };
}
