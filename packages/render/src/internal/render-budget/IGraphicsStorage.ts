import type { IAutoMovieRenderAllocations } from "../../renderBudgetPreflight/IAutoMovieRenderAllocations";
import type { IGraphicsImage } from "./IGraphicsImage";

/** Storage of one WebGL object. */
export interface IGraphicsStorage {
  /** Which of WebGL's objects it is. */
  readonly type: IAutoMovieRenderAllocations.IAllocation["type"];

  /** Images of a texture or renderbuffer by face and level. */
  readonly images: Map<string, IGraphicsImage>;

  /** Bytes of a buffer. */
  bytes: number;
}
