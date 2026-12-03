import type { AutoMovieHumanoidBone } from "@automovie/interface";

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

export type { IOrigin as IHumanShapeBlendOrigin };
