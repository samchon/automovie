import type { IFlowSolid } from "./IFlowSolid";
import type { IFluidSurface } from "./IFluidSurface";
import type { IInfluenceOther } from "./IInfluenceOther";

/** Another fluid that fills its place before the one that is read. */
export interface IFluidRival extends IInfluenceOther {
  /** Whether it ends at its surface. Otherwise it leaves nothing. */
  readonly bounded: boolean;

  readonly surface: IFluidSurface;

  /** The solids that it reaches. */
  readonly solids: ReadonlySet<IFlowSolid>;
}
