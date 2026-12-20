import type { IAutoMovieResolveContactEvents } from "@automovie/interface";

import type { IContactImpactScan } from "./IContactImpactScan";

/**
 * The scan of one search from the bodies and the stops so far, unchanged
 * during the scan, and the search's start and end, with optional ascending
 * candidate body indices from swept-bounds broadphase culling.
 */
export type ContactImpactScanReader = (
  bodies: readonly IAutoMovieResolveContactEvents.IBody[],
  stops: IAutoMovieResolveContactEvents.IStops,
  start: number,
  end: number,
  candidates?: readonly number[],
) => IContactImpactScan;
