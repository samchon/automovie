import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieEffectParticle,
  IAutoMovieEffectRecipe,
  IAutoMovieQuaternion,
  IAutoMovieResolvedCamera,
} from "@automovie/interface";

/**
 * Bind a camera once, to write where a particle's shape stands: a column-major
 * matrix of 16 numbers that takes shares of its extent to the world.
 *
 * A particle with a rotation of its own keeps it. One that stands along its way
 * has its Y axis on its velocity and its face turned about that axis toward the
 * camera, and is longer by the way of `stretch` seconds. Any other faces the
 * camera, and so does one that stands still or flies along the sight line
 * (`side === 0`, falling back to the unstretched camera-facing basis).
 *
 * @reference [Akenine-Möller, Haines and Hoffman, "Real-Time Rendering"](https://www.realtimerendering.com/):
 *   screen-aligned and velocity-aligned axial billboarding
 */
export function prepareParticlePlacement(
  camera: IAutoMovieResolvedCamera,
  turn: IAutoMovieEffectRecipe.IParticle["turn"],
): (
  particle: IAutoMovieEffectParticle,
  target: { [index: number]: number },
  offset?: number,
) => void {
  const {
    xx: fx,
    xy: fxy,
    xz: fxz,
    yx: fyx,
    yy: fyy,
    yz: fyz,
    zx: fzx,
    zy: fzy,
    zz: fzz,
  }: IBasis = basisOf(camera.rotation);
  const stretch: number | null = turn?.type === "flight" ? turn.stretch : null;
  return (particle, target, offset = 0) => {
    const { position, velocity, size, rotation } = particle;
    let xx: number = fx;
    let xy: number = fxy;
    let xz: number = fxz;
    let yx: number = fyx;
    let yy: number = fyy;
    let yz: number = fyz;
    let zx: number = fzx;
    let zy: number = fzy;
    let zz: number = fzz;
    let length: number = size;
    if (rotation !== undefined) {
      const { x: qx, y: qy, z: qz, w: qw }: IAutoMovieQuaternion = rotation;
      const qxx: number = qx * qx;
      const qyy: number = qy * qy;
      const qzz: number = qz * qz;
      const qww: number = qw * qw;
      const qxy: number = 2 * qx * qy;
      const qxz: number = 2 * qx * qz;
      const qyz: number = 2 * qy * qz;
      const qwx: number = 2 * qw * qx;
      const qwy: number = 2 * qw * qy;
      const qwz: number = 2 * qw * qz;
      // Symmetric quadratic diagonal cancels equal quarter-turn components exactly.
      xx = (qww - qyy) + (qxx - qzz);
      xy = qxy + qwz;
      xz = qxz - qwy;
      yx = qxy - qwz;
      yy = (qww - qxx) + (qyy - qzz);
      yz = qyz + qwx;
      zx = qxz + qwy;
      zy = qyz - qwx;
      zz = (qww - qxx) + (qzz - qyy);
    } else if (stretch !== null) {
      const speed: number = AutoMovieGeometryMath.hypot(
        velocity.x,
        velocity.y,
        velocity.z,
      );
      const eyeX: number = camera.position.x - position.x;
      const eyeY: number = camera.position.y - position.y;
      const eyeZ: number = camera.position.z - position.z;
      const sideX: number = velocity.y * eyeZ - velocity.z * eyeY;
      const sideY: number = velocity.z * eyeX - velocity.x * eyeZ;
      const sideZ: number = velocity.x * eyeY - velocity.y * eyeX;
      const side: number = AutoMovieGeometryMath.hypot(sideX, sideY, sideZ);
      if (side > 0) {
        xx = sideX / side;
        xy = sideY / side;
        xz = sideZ / side;
        yx = velocity.x / speed;
        yy = velocity.y / speed;
        yz = velocity.z / speed;
        zx = xy * yz - xz * yy;
        zy = xz * yx - xx * yz;
        zz = xx * yy - xy * yx;
        length = size + stretch * speed;
      }
    }
    target[offset] = xx * size;
    target[offset + 1] = xy * size;
    target[offset + 2] = xz * size;
    target[offset + 3] = 0;
    target[offset + 4] = yx * length;
    target[offset + 5] = yy * length;
    target[offset + 6] = yz * length;
    target[offset + 7] = 0;
    target[offset + 8] = zx * size;
    target[offset + 9] = zy * size;
    target[offset + 10] = zz * size;
    target[offset + 11] = 0;
    target[offset + 12] = position.x;
    target[offset + 13] = position.y;
    target[offset + 14] = position.z;
    target[offset + 15] = 1;
  };
}

interface IBasis {
  readonly xx: number;
  readonly xy: number;
  readonly xz: number;
  readonly yx: number;
  readonly yy: number;
  readonly yz: number;
  readonly zx: number;
  readonly zy: number;
  readonly zz: number;
}

function basisOf({ x: qx, y: qy, z: qz, w: qw }: IAutoMovieQuaternion): IBasis {
  const qxx: number = qx * qx;
  const qyy: number = qy * qy;
  const qzz: number = qz * qz;
  const qww: number = qw * qw;
  const qxy: number = 2 * qx * qy;
  const qxz: number = 2 * qx * qz;
  const qyz: number = 2 * qy * qz;
  const qwx: number = 2 * qw * qx;
  const qwy: number = 2 * qw * qy;
  const qwz: number = 2 * qw * qz;
  return {
    xx: (qww - qyy) + (qxx - qzz),
    xy: qxy + qwz,
    xz: qxz - qwy,
    yx: qxy - qwz,
    yy: (qww - qxx) + (qyy - qzz),
    yz: qyz + qwx,
    zx: qxz + qwy,
    zy: qyz - qwx,
    zz: (qww - qxx) + (qzz - qyy),
  };
}
