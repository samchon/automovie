import type { IAutoMoviePolylineFit } from "@automovie/interface";

import type {
  IAutoMovieRecoverySlabs,
} from "../reconstruction/IAutoMovieRecoverySlabs";
import type { AutoMovieRecoveryCurveData } from "./AutoMovieRecoveryCurveData";
import type {
  AutoMovieRecoveryCurveFormat,
} from "./AutoMovieRecoveryCurveFormat";
import type {
  IAutoMovieRecoveryContourResumePolicy,
} from "./IAutoMovieRecoveryContourResumePolicy";

/**
 * Additive failed-contour patches and opaque references to original artifacts.
 * Original source lineages retain their original publication addresses. A
 * successful target references this result's fits array instead. Consumers
 * commit the new patch bytes separately and resolve the two namespaces in an
 * explicit ledger; this result never overwrites an original curve collection.
 *
 * The recuts are bound by their raw addresses and by whether each contour is
 * closed. The original coefficients are neither supplied nor read. The caller
 * answers for the source bytes, the registration and the original policy.
 */
export interface IAutoMovieRecoveryContourResume<
  Format extends AutoMovieRecoveryCurveFormat = "bezier",
> {
  /** New acquisition/patch identity, distinct from the original artifact. */
  name: string;

  /** Caller-verified original source byte commitment; not hashed by this API. */
  sourceIdentity: string;

  /**
   * Caller-verified registration, selection and original triangle-ordinal
   * commitment.
   */
  sourceSelectionIdentity: string;

  /** Original caller axis before normalization. */
  axis: IAutoMovieRecoverySlabs["axis"];

  /** Original caller frame reference before projection. */
  reference: IAutoMovieRecoverySlabs["reference"];

  /** Actual normalized zero-origin physical frame shared by all recuts. */
  frame: IAutoMovieRecoverySlabs["frame"];

  /**
   * Verified recut sections in input order, with original publication addresses.
   */
  sections: IAutoMovieRecoverySlabs["sections"];

  /**
   * Untargeted original publications, retained as artifact references without
   * coefficient traversal.
   */
  preservedOriginals: Array<IAutoMovieRecoveryContourResume.IPreservedOriginal>;

  /**
   * New patch-local fits only, in successful-target order. Actual physical h
   * and derivative units are preserved by the official algebraic converter.
   */
  fits: AutoMovieRecoveryCurveData<IAutoMoviePolylineFit, Format>[];

  /**
   * Finished raw targets in input order. Complete means all requested patches
   * met their original tolerance.
   */
  targets: Array<IAutoMovieRecoveryContourResume.ITarget>;
}

/** Named shapes of `IAutoMovieRecoveryContourResume`. */
export namespace IAutoMovieRecoveryContourResume {
  /** The `preservedOriginals` of `IAutoMovieRecoveryContourResume`. */
  export interface IPreservedOriginal {
    /** Original signed physical plane coordinate, millimetres. */
    coordinateMm: number;

    /**
     * Original raw cutter ordinal, independent of loop/report and new patch
     * indices.
     */
    originalRawContourIndex: number;

    /**
     * Byte commitment of the untouched original coefficient artifact, verified
     * by the caller.
     */
    observationIdentity: string;

    /**
     * Original symbolic curve address or explicit failed/contact
     * classification.
     */
    publication: IAutoMovieRecoverySlabs["sections"][number]["sourceLineage"][number]["publication"];
  }

  /**
   * The success variant of `outcome` of `targets` of
   * `IAutoMovieRecoveryContourResume`.
   */
  export interface ITargetOutcomeFitted {
    /**
     * Closed representation discriminator selecting the corresponding
     * observation or result arm.
     */
    success: true;

    /**
     * Index of the newly fitted cubic within the returned patch coefficient
     * collection.
     */
    patchCurveIndex: number;

    /**
     * Declared material-side contour orientation: +1 or -1 in the saved plane
     * frame.
     */
    winding?: 1 | -1;

    /**
     * Observed admission failures and qualification limits in production order;
     * an empty array adds no extra certificate.
     */
    diagnostics: string[];
  }

  /**
   * The `success: false` variant of `outcome` of `targets` of
   * `IAutoMovieRecoveryContourResume`.
   */
  export interface ITargetOutcomeFailed {
    /**
     * Closed representation discriminator selecting the corresponding
     * observation or result arm.
     */
    success: false;
    /**
     * Reason this particular result is unavailable or qualified only within a
     * stated numerical scope.
     */
    diagnostic: string;
    /**
     * Observed admission failures and qualification limits in production order;
     * an empty array adds no extra certificate.
     */
    diagnostics: string[];
  }

  /** The `targets` of `IAutoMovieRecoveryContourResume`. */
  export interface ITarget {
    /** Original signed physical plane coordinate, millimetres. */
    coordinateMm: number;

    /** Original raw cutter ordinal; never a new coefficient index. */
    originalRawContourIndex: number;

    /** Caller-verified original artifact byte identity. */
    observationIdentity: string;

    /** Unchanged original failed-publication diagnostic. */
    previousFailureDiagnostic: string;

    /** Caller-attested actual policy used by the committed original artifact. */
    originalPolicy: IAutoMovieRecoveryContourResumePolicy;

    /** Actual raw cut closure, not inferred from its earlier failed fit. */
    closed: boolean;

    /** Raw point count N; closed cuts omit a repeated endpoint. */
    actualObservationCount: number;

    /**
     * Actual cutter edge count E, N for a closed cut and N minus one for a
     * nonempty open cut. Contacts have zero edges.
     */
    actualRawEdgeCount: number;

    /**
     * Distinct original triangles F that emitted this raw contour's exact
     * cutter edges or contacts.
     */
    exactSourceFaceCount: number;

    /**
     * Conservative preplan span bound 3F; broad endpoint-star incidence is not
     * used.
     */
    plannedSpanUpperBound: number;

    /** New adaptive budget E; zero means a degenerate target is not fitted. */
    maxSpans: number;

    /**
     * New patch address and material-side winding when fitted; otherwise the
     * explicit failure. Diagnostics retain unmet tolerance and open-domain
     * limitations.
     */
    outcome:
      | IAutoMovieRecoveryContourResume.ITargetOutcomeFitted
      | IAutoMovieRecoveryContourResume.ITargetOutcomeFailed;
  }
}
