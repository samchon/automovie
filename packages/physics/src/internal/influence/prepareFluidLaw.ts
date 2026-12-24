import type { IAutoMovieRigFlow } from "@automovie/interface";

import type { AutoMoviePhysicsInfluencePreparing } from "../../services/AutoMoviePhysicsInfluencePreparing";
import { FACE } from "./FACE";
import { FRAME } from "./FRAME";
import type { IFlowPush } from "./IFlowPush";
import type { IFlowSolid } from "./IFlowSolid";
import type { IFlowSunk } from "./IFlowSunk";
import type { IFlowSurface } from "./IFlowSurface";
import type { IFrameReader } from "./IFrameReader";
import type { IInfluenceLaw } from "./IInfluenceLaw";
import { addCarried } from "./addCarried";
import { addWrench } from "./addWrench";
import { listFrameSeconds } from "./listFrameSeconds";
import { prepareStream } from "./prepareStream";
import { pushSolid } from "./pushSolid";
import { readDepths } from "./readDepths";
import { readFlowSurface } from "./readFlowSurface";
import { readPoint } from "./readPoint";
import { readSize } from "./readSize";
import { readSunk } from "./readSunk";
import { turnInto } from "./turnInto";
import { turnVector } from "./turnVector";

/**
 * Prepare a fluid around the solids of one body.
 *
 * It bears by the volume that it surrounds, pushes by the speed of each surface against
 * its stream, and moves along with the body as a mass.
 *
 * @param solids The solids of the body that a fluid can meet.
 * @param bounds Readers of the surfaces that bound it with the time in which they do: its
 *   own, or those of other fluids that take its place.
 * @param pull Acceleration that acts on the fluid at a place.
 * @param width Metres of depth over which a face that lies level comes in at least, 0 where the
 *   second of its entry is a knot.
 */
export function prepareFluidLaw(
  law: AutoMoviePhysicsInfluencePreparing.ILaw.IFluid,
  body: number,
  { links: own }: AutoMoviePhysicsInfluencePreparing.IBody,
  solids: readonly IFlowSolid[],
  readCarrier: IFrameReader,
  bounds: readonly { readonly read: IFrameReader; readonly during: { readonly start: number; readonly end: number } }[],
  pull: (
    second: number,
    links: readonly Float64Array[],
    place: readonly number[],
  ) => [number, number, number],
  width: number,
): IInfluenceLaw {
  const { statement, during, size, flow, density, viscosity, bounded } = law;
  const vary = prepareStream(law);
  const length: number = Math.sqrt(
    flow.x * flow.x + flow.y * flow.y + flow.z * flow.z,
  );
  const carrier: Float64Array = new Float64Array(FRAME);
  const other: Float64Array = new Float64Array(FRAME);

  /** Read what a link meets, once for all of its solids. */
  function meet(second: number, all: readonly Float64Array[], link: number): {
    surfaces: readonly IFlowSurface[]; push: IFlowPush; drift: (
      x: number,
      y: number,
      z: number,
    ) => [number, number, number];
  } {
    const links: Float64Array = all[body];
    const surfaces: readonly IFlowSurface[] = bounds.flatMap(
      ({ read, during: time }) => {
        if (second < time.start || second >= time.end) return [];
        read(second, all, other);
        return [readFlowSurface(other, links, link)];
      },
    );
    const { normal, height, speed: [vx, vy, vz], turning } = readFlowSurface(
      carrier,
      links,
      link,
    );
    const at: number = FRAME * link;
    const [dx, dy, dz] = turnInto(
      links,
      at,
      ...turnVector(carrier, flow, readSize(size, second)),
    );
    const [ex, ey, ez] = length === 0
      ? [0, 0, 0]
      : turnInto(links, at, ...turnVector(carrier, flow, 1 / length));
    const way: number = length === 0
      ? 0
      : [0, 1, 2].reduce(
          (sum, axis) => sum + (links[at + axis] - carrier[axis]) * turnVector(carrier, flow, 1 / length)[axis],
          0,
        );
    const factor = (x: number, y: number, z: number): number => (vary
      ? vary(
          way + ex * x + ey * y + ez * z,
          height + normal[0] * x + normal[1] * y + normal[2] * z,
          second,
        )
      : 1);
    const { face, sides, round, spin }: IAutoMovieRigFlow = own[link].flow ??
      { face: FACE };
    const [wx, wy, wz] = turning;
    return {
      surfaces,
      push: {
        density, viscosity, face: { face, sides }, round: round ?? null, spin: spin !== false, turning, inside: bounded, width,
        bounds: surfaces.map((surface) => [...surface.normal, surface.height]),
        stream: (x, y, z, out): void => {
          const share: number = factor(x, y, z);
          out[0] = vx + wy * z - wz * y - share * dx;
          out[1] = vy + wz * x - wx * z - share * dy;
          out[2] = vz + wx * y - wy * x - share * dz;
        },
      },
      // The speed of the fluid itself, in world axes at the place.
      drift: (x, y, z): [number, number, number] => {
        const share: number = factor(x, y, z);
        const [px, py, pz] = readPoint(links, at, { x, y, z });
        const [rx, ry, rz]: [number, number, number] = [px - carrier[0], py - carrier[1], pz - carrier[2]];
        const [sx, sy, sz] = turnVector(carrier, flow, share * readSize(size, second));
        return [
          sx + carrier[12] + carrier[16] * rz - carrier[17] * ry,
          sy + carrier[13] + carrier[17] * rx - carrier[15] * rz,
          sz + carrier[14] + carrier[15] * ry - carrier[16] * rx,
        ];
      },
    };
  }

  const reached: readonly number[] = [
    ...new Set(solids.map(({ link }) => link)),
  ];
  const depths: readonly ((
    second: number,
    links: readonly Float64Array[],
  ) => [number, number])[] = bounds.flatMap(({ read }) =>
    solids.map(
      (solid) => (
        second: number,
        links: readonly Float64Array[],
      ): [number, number] => {
        read(second, links, other);
        const { normal, height } = readFlowSurface(
          other,
          links[body],
          solid.link,
        );
        return readDepths(solid, normal, height);
      },
    ),
  );
  return {
    statement, during, links: reached, even: false, parts: null, inside: null,
    doubts: reached.map((link) => solids.reduce((most, solid) => {
      const stated: boolean = own[link].flow !== null && !solid.rod && (solid.rounds.length === 0 || own[link].flow?.round !== undefined);
      return solid.link !== link || stated ? most : Math.max(most, solid.doubt);
    }, 0)),
    entry: bounded && depths.length > 0 ? (second, links): number => Math.min(...depths.map((
      read,
    ) => read(second, links)[0])) : null,
    seconds: [size, law.surface].flatMap(listFrameSeconds),
    signs: depths.flatMap((read) => [0, 1].map((end) => (
      second: number,
      links: readonly Float64Array[],
    ): number => read(second, links)[end])),
    act: (second, links, out): void => {
      readCarrier(second, links, carrier);
      const frames: Float64Array = links[body];
      for (const link of reached) {
        const { surfaces, push } = meet(second, links, link);
        const sum: Float64Array = new Float64Array(6);
        for (const solid of solids) {
          if (solid.link !== link) continue;
          const { share, volume, centre: [x, y, z] } = readSunk(solid, surfaces, bounded, width);
          if (share > 0 && volume > 0) {
            const place: [number, number, number] = readPoint(frames, FRAME * link, { x, y, z });
            const weight: number = -density * volume;
            addWrench(frames, link, place, pull(second, links, place).map((
              one,
            ) => weight * one), out);
          }
          pushSolid(solid, push, share, sum);
        }
        const at: number = FRAME * link;
        for (let part: number = 0; part < 6; part += 3)
          for (let row: number = 0; row < 3; ++row)
            out[6 * link + part + row] += frames[at + 3 + 3 * row] * sum[part] + frames[at + 4 + 3 * row] * sum[part + 1] + frames[at + 5 + 3 * row] * sum[part + 2];
      }
    },
    carry: (second, links, root, mass, driven, lost): void => {
      readCarrier(second, links, carrier);
      const frames: Float64Array = links[body];
      for (const link of reached) {
        const { surfaces, drift } = meet(second, links, link);
        const at: number = FRAME * link;
        for (const solid of solids) {
          if (solid.link !== link) continue;
          const { share, change }: IFlowSunk = readSunk(solid, surfaces, bounded, width);
          if (share <= 0) continue;
          const [x, y, z] = solid.centre;
          const place: [number, number, number] = readPoint(frames, at, { x, y, z });
          const lever: [number, number, number] = [place[0] - root[0], place[1] - root[1], place[2] - root[2]];
          const [lx, ly, lz]: [number, number, number] = [place[0] - frames[at], place[1] - frames[at + 1], place[2] - frames[at + 2]];
          const axes: Float64Array = new Float64Array(9);
          for (let row: number = 0; row < 3; ++row)
            for (let axis: number = 0; axis < 3; ++axis)
              axes[3 * row + axis] = frames[at + 3 + 3 * row] * solid.axes[axis] + frames[at + 4 + 3 * row] * solid.axes[3 + axis] + frames[at + 5 + 3 * row] * solid.axes[6 + axis];
          const [wx, wy, wz]: [number, number, number] = [frames[at + 15], frames[at + 16], frames[at + 17]];
          const speed: [number, number, number] = [
            frames[at + 12] + wy * lz - wz * ly, frames[at + 13] + wz * lx - wx * lz, frames[at + 14] + wx * ly - wy * lx,
          ];
          const stream: [number, number, number] = drift(x, y, z);
          const follows: readonly number[] = solid.ellipsoid.follows.map((
            one,
          ) => density * share * one);
          const turns: readonly number[] = solid.ellipsoid.turns.map((one) => density * share * one);
          const [ux, uy, uz]: [number, number, number] = [root[15], root[16], root[17]];
          if (mass || driven) addCarried(lever, axes, follows, turns, [
            speed[0] - root[12] - (uy * lever[2] - uz * lever[1]) - stream[0],
            speed[1] - root[13] - (uz * lever[0] - ux * lever[2]) - stream[1],
            speed[2] - root[14] - (ux * lever[1] - uy * lever[0]) - stream[2],
          ], [wx - ux - carrier[15], wy - uy - carrier[16], wz - uz - carrier[17]], mass, driven);
          if (!lost) continue;
          const carried: Float64Array = new Float64Array(6);
          addCarried(lever, axes, follows, turns, [speed[0] - stream[0], speed[1] - stream[1], speed[2] - stream[2]],
            [wx - carrier[15], wy - carrier[16], wz - carrier[17]], null, carried);
          // What a fluid carries along with its own stream wanders past the fixed place
          // about which a momentum counts.
          lost[3] += stream[1] * carried[2] - stream[2] * carried[1];
          lost[4] += stream[2] * carried[0] - stream[0] * carried[2];
          lost[5] += stream[0] * carried[1] - stream[1] * carried[0];
          // A fluid that is left behind keeps its momentum.
          if (change < 0)
            for (let k: number = 0; k < 6; ++k)
            lost[k] += (change / share) * carried[k];
        }
      }
    },
  };
}
