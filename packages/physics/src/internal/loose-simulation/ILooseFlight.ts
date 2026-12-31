import type { IFindingReport } from "../findings/IFindingReport";
import type { IDrift } from "../free-flight/IDrift";
import type { IFlightWay } from "../free-flight/IFlightWay";

/** A trial kept only until the frame is accepted or discarded. */
export interface ILooseFlight {
  /** Movements of each rigid in request order. */
  readonly ways: readonly (readonly IFlightWay[])[];

  /** Stiff steps and limits seen along these movements. */
  readonly report: IFindingReport;

  /** Error carried to the next frame only on acceptance, and surface allowance over this trial in metres. */
  readonly drift: ReadonlyMap<number, {
    readonly gap: IDrift;
    readonly last: IFlightWay;
    readonly surface: number;
  }>;
}
