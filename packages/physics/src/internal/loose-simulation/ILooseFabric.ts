/** The matter of one triangle of a sheet. */
export interface ILooseFabric {
  /** Id of its material. */
  readonly material: string;

  /** Dimensionless contact coefficient of this run, when it overrides the pair. */
  readonly friction?: number;

  /** Seconds by which its stress runs ahead of its strain. */
  readonly retardation: number;

  /** Metres. */
  readonly thickness: number;

  /** Kilograms per square metre. */
  readonly density: number;

  /** Newtons per metre of width along the first thread, or `null` when it cannot be stretched. */
  readonly stretch: number | null;

  /** The same across it. */
  readonly across: number | null;

  /** Newtons per metre of width against shear, or `null` when the angle between the threads stays. */
  readonly shear: number | null;

  /** Newton metres against a bend. */
  readonly bend: number;

  /** Share of a stretch by which it draws in across it, in matter that is alike in all directions. `null` for cloth of threads. */
  readonly contraction: number | null;
}
