import { AutoMovieGeometrySkinKeys } from "@automovie/geometry";

import type { ISkinPose } from "./ISkinPose";
import type { ISkinPoseSkin } from "./ISkinPoseSkin";
import { SKIN_CANCELLED_LENGTH } from "./SKIN_CANCELLED_LENGTH";
import { SKIN_JOINT_STRIDE } from "./SKIN_JOINT_STRIDE";
import { boundSkinRounding } from "./boundSkinRounding";
import { isDualQuaternionSkeleton } from "./isDualQuaternionSkeleton";
import { measureSkinBody } from "./measureSkinBody";
import { measureSkinMorph } from "./measureSkinMorph";

/**
 * Write how far the shader may draw the posed vertices from the cache, and what the pose decides.
 *
 * The rounding of the shader depends on the matrices themselves. A mesh that moves together with
 * its joints keeps its posed vertices, but not this bound.
 *
 * The picture is decided where the bound holds and stays within the drawn share of the body. On a
 * plain skeleton the shader also has to find the side of each rotation as the CPU does. It reads
 * the side from the sign of one product, which its rounding can turn close to a half turn.
 *
 * The engine blends in binary64, whose roundings are 2^-29 of those of the shader. To its error
 * comes the storage of the cache in binary32, at most 2^-24 of a coordinate. The rounding of the
 * shader is no error of the body. The engine takes a narrower limit of cancellation, so
 * the body is undecided where a vertex follows one joint alone here and may be blended there.
 */
export function roundSkinPose(pose: ISkinPose, skin: ISkinPoseSkin): void {
  const { mesh, extent, matrices, reach }: ISkinPose = pose;
  const { used, widest }: ISkinPoseSkin = skin;
  pose.rounded = true;
  if (extent.isEmpty()) {
    pose.padding = 0;
    pose.bodyError = 0;
    pose.certain = { picture: true, body: true };
    return;
  }
  const dual: boolean = mesh.method === "dual-quaternion";
  const stated: boolean = isDualQuaternionSkeleton(mesh.skeleton);
  const stored: number = Math.max(
    Math.abs(extent.min.x),
    Math.abs(extent.min.y),
    Math.abs(extent.min.z),
    Math.abs(extent.max.x),
    Math.abs(extent.max.y),
    Math.abs(extent.max.z),
  );
  const { padding, settled }: boundSkinRounding.IResult = boundSkinRounding({
    matrices,
    joints: used.length,
    dual,
    stated,
    widest,
    shortest: reach.shortest,
    rest: reach.rest,
    morph: measureSkinMorph(pose),
    stored,
  });
  const share: number = AutoMovieGeometrySkinKeys.SIZE_SHARE;
  const drawn: number = share * reach.side;
  const picture: boolean =
    settled &&
    (!dual || stated || widest < 2 || leastTurn(pose.palette, used) > SIDE_ERROR);
  const body: boolean =
    reach.shortest > (Math.max(4, widest) + 1) * SKIN_CANCELLED_LENGTH;
  pose.padding = padding;
  pose.bodyError = padding * BINARY64_SHARE + stored / 16_777_216;
  if (padding <= drawn) {
    pose.certain = { picture, body };
    return;
  }
  // An unweighted bone can move without changing the palette. Only a decision
  // that depends on the rest of the body needs its live extent.
  pose.certain = {
    get picture(): boolean {
      return picture && padding <= share * measureSkinBody(mesh);
    },
    get body(): boolean {
      const error: number = padding * BINARY64_SHARE;
      return body && (error <= drawn || error <= share * measureSkinBody(mesh));
    },
  };
}

/** The product nearest to zero that gives a joint of a plain skeleton its side. */
function leastTurn(palette: Float64Array, used: Int32Array): number {
  let least: number = 1;
  for (let i: number = 0; i < used.length; ++i)
    least = Math.min(
      least,
      Math.abs(palette[used[i]! * SKIN_JOINT_STRIDE + 19]!),
    );
  return least;
}

/**
 * Bound of the error of that product in the shader: 140 steps of 2^-23. A rotation read from a matrix
 * is off by 25, so the turn of both binds by 2 * 25 + 8, and the product of the two by 25 + 58 + 4 = 87.
 */
const SIDE_ERROR: number = 140 / 8_388_608;

/** One rounding of binary64 over one of binary32. */
const BINARY64_SHARE: number = 1 / 536_870_912;
