/** What the page says about a person and what a visitor may ask for. */
export interface IFigure {
  readonly sex: "female" | "male";

  /** Whole years. */
  readonly age: number;

  /** Whole centimetres. */
  readonly height: number;

  /** Whole kilograms. */
  readonly weight: number;
}

/** A person whom the build finished. */
export interface IPerson extends IFigure {
  readonly id: string;
  readonly name: string;
}
