import type {
  IAutoMovieSoftBodyHeldLoads,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  AutoMoviePhysicsSoftBody,
} from "../../soft/AutoMoviePhysicsSoftBody";
import {
  prepareSoftBodyDihedralGradient,
} from "../soft-body-bending/prepareSoftBodyDihedralGradient";
import type { ISoftBodyEdge } from "../soft-body-lattice/ISoftBodyEdge";
import type { IHeldBend } from "./IHeldBend";
import type { IHeldPull } from "./IHeldPull";

/** Bind held-particle loads to prepared distance edges and bend vertices. */
export function prepareHeldSoftBodyLoads(
  edges: readonly (readonly ISoftBodyEdge[])[],
  dt: number,
  vertices: ArrayLike<number>,
): (
  moment: AutoMoviePhysicsSoftBody.ISoftBodyHeldLoadsMoment,
) => readonly (IAutoMovieVector3 | undefined)[] {
  const scale: number = 1 / (dt * dt);
  const bends: IHeldBend[] = [];
  for (let at: number = 0; at * 4 < vertices.length; ++at)
    bends.push({
      vertices: [
        vertices[at * 4],
        vertices[at * 4 + 1],
        vertices[at * 4 + 2],
        vertices[at * 4 + 3],
      ],
      gradient: prepareSoftBodyDihedralGradient(
        vertices[at * 4],
        vertices[at * 4 + 1],
        vertices[at * 4 + 2],
        vertices[at * 4 + 3],
      ),
    });
  const gradientBuffer: Float64Array<ArrayBuffer> = new Float64Array(12);
  return (
    moment: AutoMoviePhysicsSoftBody.ISoftBodyHeldLoadsMoment,
  ): readonly (IAutoMovieVector3 | undefined)[] => {
    const { position, inverseMass }: typeof moment = moment;
    const pulls: IHeldPull[] = [];
    for (const [particle, around] of edges.entries())
      for (const { slot, other } of around) {
        if (other < particle) continue;
        const heldI: boolean = inverseMass[particle] === 0;
        const heldK: boolean = inverseMass[other] === 0;
        if (heldI === heldK) continue;
        const dx: number = position[particle * 3] - position[other * 3];
        const dy: number =
          position[particle * 3 + 1] - position[other * 3 + 1];
        const dz: number =
          position[particle * 3 + 2] - position[other * 3 + 2];
        const length: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (length === 0) continue;
        const f: number = (moment.lambda[slot] * scale) / length;

        // On i the force is +lambda n / dt^2, on k it is -lambda n / dt^2.
        pulls.push(
          heldI
            ? { particle, x: f * dx, y: f * dy, z: f * dz }
            : { particle: other, x: -f * dx, y: -f * dy, z: -f * dz },
        );
      }

    const tethers: IAutoMovieSoftBodyHeldLoads.ITethers | null =
      moment.tethers ?? null;
    if (tethers !== null)
      for (
        let particle: number = 0;
        particle < tethers.root.length;
        ++particle
      ) {
        const root: number = tethers.root[particle];
        // A particle a boundary held after the tethers were built bears no
        // tether, and an untouched tether has no multiplier.
        if (
          root < 0 ||
          inverseMass[particle] === 0 ||
          tethers.lambda[particle] === 0
        )
          continue;
        const dx: number = position[particle * 3] - position[root * 3];
        const dy: number =
          position[particle * 3 + 1] - position[root * 3 + 1];
        const dz: number =
          position[particle * 3 + 2] - position[root * 3 + 2];
        const length: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (length === 0) continue;
        const f: number = (-tethers.lambda[particle] * scale) / length;
        pulls.push({ particle: root, x: f * dx, y: f * dy, z: f * dz });
      }

    for (const [at, bend] of bends.entries()) {
      const lambda: number = moment.bendLambda[at];
      // As for an edge, a bend wholly free or wholly held ties no held
      // particle to the cloth.
      let held: number = 0;
      for (const vertex of bend.vertices) if (inverseMass[vertex] === 0) ++held;
      if (lambda === 0 || held === 0 || held === 4) continue;
      const gradient: ArrayLike<number> | null = bend.gradient(
        position,
        gradientBuffer,
      );
      if (gradient === null) continue;
      const f: number = lambda * scale;
      for (const [k, vertex] of bend.vertices.entries())
        if (inverseMass[vertex] === 0)
          pulls.push({
            particle: vertex,
            x: f * gradient[k * 3]!,
            y: f * gradient[k * 3 + 1]!,
            z: f * gradient[k * 3 + 2]!,
          });
    }

    const out: (IAutoMovieVector3 | undefined)[] = [];
    for (const { particle, x, y, z } of pulls) {
      const was: IAutoMovieVector3 = out[particle] ?? { x: 0, y: 0, z: 0 };
      out[particle] = { x: was.x + x, y: was.y + y, z: was.z + z };
    }
    return out;
  };
}
