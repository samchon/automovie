import type { IFlowPush } from "./IFlowPush";
import type { IFlowSolid } from "./IFlowSolid";
import { faceToStream } from "./faceToStream";
import { liftSpin } from "./liftSpin";
import { pushFace } from "./pushFace";
import { pushRod } from "./pushRod";
import { pushRound } from "./pushRound";
import { rubSkin } from "./rubSkin";
import { shareTriangle } from "./shareTriangle";

/** Places and weights of Gauss for three places on a length of 2. */
const PLACES: readonly (readonly [place: number, weight: number])[] = [
  [-Math.sqrt(3 / 5), 5 / 9],
  [0, 8 / 9],
  [Math.sqrt(3 / 5), 5 / 9],
];

/**
 * Add the push of a fluid on one solid: on its faces, its round sides and its ends, along
 * its skin, against its slow movement and across its spin.
 *
 * Each element is read at its own speed against the stream, so a solid that turns is
 * braked without a law of its own.
 *
 * Near a surface every element is read by itself. A level face comes in over a width there, so it
 * may still be on its way when the volume of the solid is wholly in or wholly out.
 *
 * @param share Share of the solid that the fluid surrounds.
 * @param out Force and moment about the origin of the link, in the axes of the link.
 */
export function pushSolid(
  solid: IFlowSolid,
  push: IFlowPush,
  share: number,
  out: Float64Array,
): void {
  const { density, viscosity, bounds, inside, width, stream, turning } = push;
  const { axes, half, faces, squares, side, rod, rounds, ellipsoid, centre, middle, reach: extent } = solid;
  const near: boolean = bounds.some(
    ([nx, ny, nz, height]) => Math.abs(height + nx * middle[0] + ny * middle[1] + nz * middle[2]) <= extent + width,
  );
  if (!near && share <= 0) return;
  const u: Float64Array = new Float64Array(3);
  const add = (
    x: number,
    y: number,
    z: number,
    fx: number,
    fy: number,
    fz: number,
  ): void => {
    out[0] += fx;
    out[1] += fy;
    out[2] += fz;
    out[3] += y * fz - z * fy;
    out[4] += z * fx - x * fz;
    out[5] += x * fy - y * fx;
  };
  const rub = (x: number, y: number, z: number, speed: number): number => {
    if (viscosity === 0 || speed === 0) return 0;
    let long: number = 0;
    for (let axis: number = 0; axis < 3; ++axis)
      long +=
        2 * half[axis] * Math.abs(axes[axis] * x + axes[3 + axis] * y + axes[6 + axis] * z);
    return rubSkin(speed, long / speed, density, viscosity);
  };
  /** The share of an element that the fluid surrounds, from its share below each surface. */
  const wet = (
    read: (nx: number, ny: number, nz: number, height: number) => number,
  ): number => {
    if (!near) return 1;
    let sum: number = 0;
    for (const [nx, ny, nz, height] of bounds) sum += read(nx, ny, nz, height);
    return inside ? sum : 1 - sum;
  };

  for (let at: number = 0; at < faces.length; at += 13) {
    const part: number = wet((nx, ny, nz, height) =>
      shareTriangle(
        height + nx * faces[at] + ny * faces[at + 1] + nz * faces[at + 2],
        height + nx * faces[at + 3] + ny * faces[at + 4] + nz * faces[at + 5],
        height + nx * faces[at + 6] + ny * faces[at + 7] + nz * faces[at + 8],
        width,
      ),
    );
    if (part === 0) continue;
    const [nx, ny, nz]: [number, number, number] = [
      faces[at + 9],
      faces[at + 10],
      faces[at + 11],
    ];
    const area: number = (part * faces[at + 12]) / 3;
    for (let corner: number = 0; corner < 3; ++corner) {
      const [p, q]: [number, number] = [
        at + 3 * corner,
        at + 3 * ((corner + 1) % 3),
      ];
      const [x, y, z]: [number, number, number] = [
        (faces[p] + faces[q]) / 2,
        (faces[p + 1] + faces[q + 1]) / 2,
        (faces[p + 2] + faces[q + 2]) / 2,
      ];
      stream(x, y, z, u);
      const across: number = nx * u[0] + ny * u[1] + nz * u[2];
      const along: readonly [number, number, number] = [
        u[0] - across * nx,
        u[1] - across * ny,
        u[2] - across * nz,
      ];
      const speed: number = Math.sqrt(u[0] * u[0] + u[1] * u[1] + u[2] * u[2]);
      const force: number = pushFace(
        across,
        speed,
        0.5 * density * faceToStream(squares[at / 13], push.face, u[0], u[1], u[2], speed) * side * area,
      );
      // A surface without an inside has a skin on both sides.
      const skin: number = 2 *
        side *
        area *
        rub(...along, Math.sqrt(along[0] ** 2 + along[1] ** 2 + along[2] ** 2));
      add(
        x,
        y,
        z,
        force * nx - skin * along[0],
        force * ny - skin * along[1],
        force * nz - skin * along[2],
      );
    }
  }

  if (rod) {
    const { way: [ax, ay, az], half: length, radius } = rod;
    for (const [place, weight] of PLACES) {
      const [x, y, z]: [number, number, number] = [
        solid.middle[0] + place * length * ax,
        solid.middle[1] + place * length * ay,
        solid.middle[2] + place * length * az,
      ];
      const part: number = weight * length * wet((nx, ny, nz, height) => {
        const lean: number = Math.abs(nx * ax + ny * ay + nz * az);
        const reach: number = (weight * length * lean) / 2 + radius * Math.sqrt(Math.max(0, 1 - lean * lean));
        return Math.min(1, Math.max(0, 1 / 2 - (height + nx * x + ny * y + nz * z) / (2 * reach)));
      });
      if (part === 0) continue;
      stream(x, y, z, u);
      const along: number = u[0] * ax + u[1] * ay + u[2] * az;
      const across: readonly [number, number, number] = [
        u[0] - along * ax,
        u[1] - along * ay,
        u[2] - along * az,
      ];
      const force: number = part *
        pushRod(Math.sqrt(across[0] ** 2 + across[1] ** 2 + across[2] ** 2), 2 * radius, density, viscosity);
      const skin: number = 2 *
        Math.PI *
        radius *
        part *
        along *
        rub(along * ax, along * ay, along * az, Math.abs(along));
      add(
        x,
        y,
        z,
        -force * across[0] - skin * ax,
        -force * across[1] - skin * ay,
        -force * across[2] - skin * az,
      );
    }
  }

  for (const { place: [x, y, z], radius, share: portion } of rounds) {
    const part: number = portion * wet((nx, ny, nz, height) => {
      const deep: number = Math.min(1, Math.max(0, 1 / 2 - (height + nx * x + ny * y + nz * z) / (2 * radius)));
      return deep * deep * (3 - 2 * deep);
    });
    if (part === 0) continue;
    stream(x, y, z, u);
    const speed: number = Math.sqrt(u[0] * u[0] + u[1] * u[1] + u[2] * u[2]);
    const force: number = part *
      pushRound(speed, radius, density, viscosity, push.round);
    add(x, y, z, -force * u[0], -force * u[1], -force * u[2]);
    if (!push.spin || portion < 1) continue;
    const [wx, wy, wz] = turning;
    const spin: number = Math.sqrt(wx * wx + wy * wy + wz * wz);
    if (spin === 0) continue;
    const lift: number = part * liftSpin(speed, spin, radius, density);
    add(
      x,
      y,
      z,
      lift * (wy * u[2] - wz * u[1]),
      lift * (wz * u[0] - wx * u[2]),
      lift * (wx * u[1] - wy * u[0]),
    );
  }

  if (viscosity === 0) return;
  stream(...centre, u);
  for (let axis: number = 0; axis < 3; ++axis) {
    const [ax, ay, az]: [number, number, number] = [
      axes[axis],
      axes[3 + axis],
      axes[6 + axis],
    ];
    const force: number = -viscosity *
      share *
      ellipsoid.resists[axis] *
      (u[0] * ax +
      u[1] * ay +
      u[2] * az);
    const brake: number = -viscosity *
      share *
      ellipsoid.brakes[axis] *
      (turning[0] * ax +
      turning[1] * ay +
      turning[2] * az);
    add(...centre, force * ax, force * ay, force * az);
    out[3] += brake * ax;
    out[4] += brake * ay;
    out[5] += brake * az;
  }
}
