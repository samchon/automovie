import type {
  IHumanDigitColliderShape as IDigitShape,
} from "./IHumanDigitColliderShape";

interface IDigitSegmentRead {
  left: boolean;
  right: boolean;
  shapes: readonly IDigitShape[];
}

export type { IDigitSegmentRead as IHumanDigitSegmentRead };
