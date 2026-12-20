import type {
  IAutoMovieSoftAerodynamics,
  IAutoMovieSoftBodyResolvedAnchor,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMoviePhysicsWind } from "../../physics/dynamics/AutoMoviePhysicsWind";
import { prepareWindField } from "../wind/prepareWindField";
import { readWindElementForce } from "../wind/readWindElementForce";

/**
 * Prepare the wind and lattice faces shared by all seeks.
 *
 * Godot 8bcb7986fa (MIT), `GodotSoftBody3D::apply_forces`, samples each face
 * at its centroid and divides the load equally among its nodes. The force
 * itself uses the Bullet drag and lift law through `AutoMoviePhysicsWind`.
 * Loads are accumulated before they change any vertex velocity, so adjacent
 * triangles see the same start-of-step motion.
 */
export function prepareSoftBodyAerodynamics(
  indices: readonly number[],
  particles: number,
  { wind, drag, lift, twoSided }: IAutoMovieSoftAerodynamics,
  dt: number,
): () => (
  t: number,
  position: Float64Array<ArrayBufferLike>,
  velocity: Float64Array<ArrayBufferLike>,
  inverseMass: Float64Array<ArrayBufferLike>,
  anchors: readonly (IAutoMovieSoftBodyResolvedAnchor | undefined)[] | null,
  carried: Float64Array<ArrayBufferLike>,
) => void {
  const prepared: ReturnType<typeof prepareWindField> =
    prepareWindField(wind);
  if (!prepared.success)
    throw new Error(`aerodynamics.wind.${prepared.axis}: ${prepared.fix}`);
  const field: AutoMoviePhysicsWind.IField = prepared.value;
  const triangles: [number, number, number][] = [];
  for (let i: number = 0; i < indices.length; i += 3)
    triangles.push([indices[i]!, indices[i + 1]!, indices[i + 2]!]);
  const share: number = dt / 3;
  return () => {
    const loads: Float64Array<ArrayBuffer> = new Float64Array(3 * particles);
    return (
      t: number,
      position: Float64Array<ArrayBufferLike>,
      velocity: Float64Array<ArrayBufferLike>,
      inverseMass: Float64Array<ArrayBufferLike>,
      anchors: readonly (IAutoMovieSoftBodyResolvedAnchor | undefined)[] | null,
      carried: Float64Array<ArrayBufferLike>,
    ): void => {
      loads.fill(0);
      function velocityBuffer(particle: number): Float64Array<ArrayBufferLike> {
        return inverseMass[particle] === 0 && anchors?.[particle] !== undefined
          ? carried
          : velocity;
      }
      for (const triangle of triangles) {
        const [a, b, c]: [number, number, number] = triangle;
        if (
          inverseMass[a] === 0 &&
          inverseMass[b] === 0 &&
          inverseMass[c] === 0
        )
          continue;
        const i: number = a * 3;
        const j: number = b * 3;
        const k: number = c * 3;
        const ax: number = position[i]!;
        const ay: number = position[i + 1]!;
        const az: number = position[i + 2]!;
        const bx: number = position[j]!;
        const by: number = position[j + 1]!;
        const bz: number = position[j + 2]!;
        const cx: number = position[k]!;
        const cy: number = position[k + 1]!;
        const cz: number = position[k + 2]!;
        const ux: number = bx - ax;
        const uy: number = by - ay;
        const uz: number = bz - az;
        const vx: number = cx - ax;
        const vy: number = cy - ay;
        const vz: number = cz - az;
        const nx: number = uy * vz - uz * vy;
        const ny: number = uz * vx - ux * vz;
        const nz: number = ux * vy - uy * vx;
        const twiceArea: number = Math.hypot(nx, ny, nz);
        if (twiceArea === 0) continue;
        const va: Float64Array<ArrayBufferLike> = velocityBuffer(a);
        const vb: Float64Array<ArrayBufferLike> = velocityBuffer(b);
        const vc: Float64Array<ArrayBufferLike> = velocityBuffer(c);
        const force: IAutoMovieVector3 = readWindElementForce({
          area: twiceArea / 2,
          normal: { x: nx / twiceArea, y: ny / twiceArea, z: nz / twiceArea },
          velocity: {
            x: (va[i]! + vb[j]! + vc[k]!) / 3,
            y: (va[i + 1]! + vb[j + 1]! + vc[k + 1]!) / 3,
            z: (va[i + 2]! + vb[j + 2]! + vc[k + 2]!) / 3,
          },
          air: field.at(
            {
              x: (ax + bx + cx) / 3,
              y: (ay + by + cy) / 3,
              z: (az + bz + cz) / 3,
            },
            t,
          ),
          drag,
          lift,
          twoSided,
        });
        for (const particle of triangle) {
          const base: number = particle * 3;
          loads[base] += force.x;
          loads[base + 1] += force.y;
          loads[base + 2] += force.z;
        }
      }
      for (let particle: number = 0; particle < particles; ++particle) {
        if (inverseMass[particle] === 0) continue;
        const scale: number = inverseMass[particle]! * share;
        const base: number = particle * 3;
        velocity[base] += loads[base]! * scale;
        velocity[base + 1] += loads[base + 1]! * scale;
        velocity[base + 2] += loads[base + 2]! * scale;
      }
    };
  };
}
