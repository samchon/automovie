/** On which side of an open surface the corners of a solid lie that cuts it. */
export interface ILooseSides {
  /** For each corner, whether the surface lies between it and the side from which the solid came. */
  readonly through: readonly boolean[];

  /** What the pair remembers of it. */
  readonly kept: ILooseSides.IKept;
}
export namespace ILooseSides {
  /** One corner whose side is known. */
  export interface IKept {
    /** Its number in the solid. */
    readonly corner: number;

    /** Its place in the frame of the surface, metres. */
    readonly foot: readonly [number, number, number];

    /** Whether it lies behind the surface. */
    readonly through: boolean;
  }
}
