/** What the last blend of a pose found out about its rest points and rotations. */
export interface ISkinPoseReach {
  /** The least length of a blended rotation, 1 for a linear blend. */
  readonly shortest: number;

  /** Greatest distance of a morphed rest point from the origin of the mesh, metres. */
  readonly rest: number;

  /** Greatest side of the box of the morphed rest points, metres. */
  readonly side: number;
}
