/** What a drawn part gives to the surface of its loose matter beside its form. */
export interface IPaint {
  /** Name of the attribute. */
  readonly name: string;

  /** Numbers for each point. */
  readonly size: number;

  /** The values of each point, for each side of the surface. */
  readonly sides: readonly Float32Array[];
}
