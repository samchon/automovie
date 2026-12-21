import type { IAutoMovieSubjectBox } from "@automovie/interface";

/** A bounded item with a deterministic tie-break key and conservative margin. */
export interface ISweptBoundedItem {
  readonly key: string;
  readonly bounds: IAutoMovieSubjectBox;
  readonly margin: number;
}
