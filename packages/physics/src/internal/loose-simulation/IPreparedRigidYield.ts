/** Precomputed inverse world inertia and centre of mass for one rigid body at one state. */
export interface IPreparedRigidYield {
  readonly invMass: number;
  readonly cx: number;
  readonly cy: number;
  readonly cz: number;
  readonly a0: number;
  readonly a1: number;
  readonly a2: number;
  readonly b1: number;
  readonly b2: number;
  readonly c2: number;
  readonly whole: number;
}
