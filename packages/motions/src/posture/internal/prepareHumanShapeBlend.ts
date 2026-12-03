import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/*
 * Prepare the linear blend of two clinical joint maps (two hand shapes, or two
 * postures' or exercise keys' joints): every bone either map names, a bone a
 * map leaves out read as zero, each axis at `from + (to - from) * weight`. It
 * is the one owner of a linear joint-space blend; a joint blended as a rotation
 * is `blendHumanJoint`'s.
 * Parameter from: The first shape, clinical degrees by bone; read now.
 * Parameter to: The second shape in the same axes; read now.
 * Returns: The blend at a unitless weight, fresh tuples, without clipping or a
 * time profile.
 */
export function prepareHumanShapeBlend(
  from: Readonly<IAutoMovieMotionHumanPosture["joints"]>,
  to: Readonly<IAutoMovieMotionHumanPosture["joints"]>,
): (weight: number) => IAutoMovieMotionHumanPosture["joints"] {
  const keys: IKey[] = bonesOf(from, to).map((bone): IKey => {
    const a: readonly [number, number, number] = from[bone] ?? ZERO;
    const b: readonly [number, number, number] = to[bone] ?? ZERO;
    return {
      bone,
      origin: [a[0], a[1], a[2]],
      difference: difference(a, b),
    };
  });
  return (weight: number): IAutoMovieMotionHumanPosture["joints"] => {
    const out: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const { bone, origin, difference } of keys)
      out[bone] = blend(origin, difference[0], difference[1], difference[2], weight);
    return out;
  };
}

/*
 * Bind the source angles and output bone order for a moving target whose bone
 * names are known in preparation.
 */
export function prepareHumanShapeBlendTo(
  from: Readonly<IAutoMovieMotionHumanPosture["joints"]>,
  targetShape: Readonly<IAutoMovieMotionHumanPosture["joints"]>,
): (
  weight: number,
  to: Readonly<IAutoMovieMotionHumanPosture["joints"]>,
) => IAutoMovieMotionHumanPosture["joints"] {
  const origins: IOrigin[] = bonesOf(from, targetShape).map((bone): IOrigin => {
    const a: readonly [number, number, number] = from[bone] ?? ZERO;
    return { bone, origin: [a[0], a[1], a[2]] };
  });
  return (weight, to): IAutoMovieMotionHumanPosture["joints"] => {
    const out: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const { bone, origin } of origins) {
      const target: readonly [number, number, number] = to[bone] ?? ZERO;
      out[bone] = blend(
        origin,
        target[0] - origin[0],
        target[1] - origin[1],
        target[2] - origin[2],
        weight,
      );
    }
    return out;
  };
}

function bonesOf(
  from: Readonly<IAutoMovieMotionHumanPosture["joints"]>,
  to: Readonly<IAutoMovieMotionHumanPosture["joints"]>,
): AutoMovieHumanoidBone[] {
  return Object.keys({ ...from, ...to }) as AutoMovieHumanoidBone[];
}

function difference(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): readonly [number, number, number] {
  return [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
}

function blend(
  a: readonly [number, number, number],
  x: number,
  y: number,
  z: number,
  weight: number,
): readonly [number, number, number] {
  return [a[0] + x * weight, a[1] + y * weight, a[2] + z * weight];
}

/*
 * One bone's first-shape angles, clinical degrees.
 */
interface IOrigin {
  /*
   * The bone.
   */
  bone: AutoMovieHumanoidBone;

  /*
   * The first shape's three clinical angles.
   */
  origin: readonly [number, number, number];
}

/*
 * One bone's fixed blend operands, clinical degrees.
 */
interface IKey extends IOrigin {
  /*
   * The second shape's angles less the first's.
   */
  difference: readonly [number, number, number];
}

/*
 * The angles of a bone a shape leaves out.
 */
const ZERO: readonly [0, 0, 0] = [0, 0, 0];
