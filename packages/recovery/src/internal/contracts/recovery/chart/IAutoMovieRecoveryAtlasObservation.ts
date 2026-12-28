import type { IAutoMovieBicubicAtlasGeometry } from "@automovie/interface";

import type {
  IAutoMovieRecoveryError,
} from "../../errors/IAutoMovieRecoveryError";
import type {
  IAutoMovieRecoveryEventRegion,
} from "../reconstruction/IAutoMovieRecoveryEventRegion";
import type {
  IAutoMovieRecoveryScalarIntervalsSelection,
} from "../reconstruction/IAutoMovieRecoveryScalarIntervalsSelection";
import type {
  IAutoMovieRecoveryChartAssembly,
} from "./IAutoMovieRecoveryChartAssembly";
import type {
  IAutoMovieRecoveryChartBoundary,
} from "./IAutoMovieRecoveryChartBoundary";
import type {
  IAutoMovieRecoveryChartInventory,
} from "./IAutoMovieRecoveryChartInventory";
import type {
  IAutoMovieRecoveryChartSurface,
} from "./IAutoMovieRecoveryChartSurface";

/**
 * Coefficient atlas and the observer's per-chart, coverage and private ledger
 * reports.
 */
export interface IAutoMovieRecoveryAtlasObservation {
  /** Generated coefficient geometry in the engine's metre-based atlas contract. */
  geometry: IAutoMovieBicubicAtlasGeometry;

  /** Per-chart fitting and qualification reports in deterministic observation order. */
  charts: IAutoMovieRecoveryAtlasObservation.IChartReport[];

  /** Selected-domain and whole-input coverage accounting. */
  coverage: IAutoMovieRecoveryAtlasObservation.ICoverage;

  /**
   * Private source-observation ledger, kept separate from generation
   * coefficients.
   */
  privateLedger: IAutoMovieRecoveryAtlasObservation.ILedgerEntry[];

  /** Settings that had no meaning, each with the value assumed for it. Absent when all had one. */
  findings?: readonly IAutoMovieRecoveryError.IAdmission[];
}

/** Concrete report types of {@link IAutoMovieRecoveryAtlasObservation}. */
export namespace IAutoMovieRecoveryAtlasObservation {
  /** One chart's fitted boundary authority and residual summary. */
  export interface IChartBoundaryReport {
    /** Canonical shared boundary identifier. */
    authorityId: string;
    /** Whether this chart traverses the shared boundary in reverse. */
    reversed: boolean;
    /** Corner identities at the two ends of the boundary. */
    cornerIds: IAutoMovieRecoveryChartBoundary.IFittedBoundary["corners"];
    /** Fitted boundary curve representation. */
    curve: IAutoMovieRecoveryChartSurface.IFitResult["boundary"][number]["curve"];
    /** Whether the fitted boundary stayed within its tolerance. */
    toleranceMet: boolean;
    /** Maximum sampled boundary discrepancy, in millimetres. */
    sampleMaximumMm: number;
    /** Upper estimate of polyline boundary discrepancy, in millimetres. */
    polylineUpperEstimateMm: number;
  }

  /** Summary of a chart's parameterization map qualification. */
  export interface IChartMapReport {
    /** Whether the parameterization map passed qualification. */
    qualified: boolean;
    /** Residual summary of the parameterization map. */
    residual: IAutoMovieRecoveryChartSurface.IFitResult["map"]["residual"];
    /** Number of triangles that failed map qualification. */
    failedTriangles: number;
  }

  /** Element and observation counts recorded for one fitted chart. */
  export interface IChartCounts {
    /** Number of private observation vertices. */
    privateObservationVertices: number;
    /** Number of private observation triangles. */
    privateObservationTriangles: number;
    /** Number of fitted control coefficients. */
    coefficients: number;
    /** Number of bicubic patches in the chart. */
    patches: number;
    /** Number of boundary observation points across all sides. */
    boundaryObservations: number;
    /** Number of fitted boundary curve spans across all sides. */
    boundarySpans: number;
  }

  /** Shared boundary-network qualification status for one fitted chart. */
  export interface IChartBoundaryNetworkReport {
    /** Whether the chart lay on the shared boundary network. */
    succeeded: boolean;
    /** Largest measured point change from canonical boundary reconciliation, in millimetres. */
    networkMeasuredPointChangeMm: number | null;
    /** Boundary-network diagnostics recorded for this chart. */
    diagnostics: string[];
  }

  /** Fitting and qualification report for one represented chart. */
  export interface IChartReport {
    /** Stable chart identifier. */
    id: string;
    /** Scalar interval ordinal owning this chart. */
    interval: number;
    /** Lower physical interval plane, in millimetres. */
    beforeMm: number;
    /** Upper physical interval plane, in millimetres. */
    afterMm: number;
    /** Whether the chart fit passed qualification. */
    qualified: boolean;
    /** Patch identifiers belonging to this chart. */
    patches: string[];
    /** Joint solve result for the chart's patches. */
    joint: IAutoMovieRecoveryChartSurface.IFitResult["joint"];
    /** Area quadrature observation summary. */
    areaObservation: IAutoMovieRecoveryChartSurface.IFitResult["areaObservation"];
    /** Residual refinement summary. */
    refinement: IAutoMovieRecoveryChartSurface.IFitResult["refinement"];
    /** Warnings reported while fitting this chart. */
    warnings?: readonly IAutoMovieRecoveryError[];
    /** Parameterization map qualification summary. */
    map: IChartMapReport;
    /** Leaf partition layout of the chart. */
    partition: IAutoMovieRecoveryChartSurface.IFitResult["partition"];
    /** Global normalized bounds of each leaf patch. */
    leafBounds: number[][];
    /** Observation and output element counts. */
    counts: IChartCounts;
    /** Stable origin label of the prepared chart. */
    sourceChart: string;
    /** Optional disk-parameterization construction metadata. */
    diskConstruction: object | null;
    /** Common boundary-network status and diagnostics. */
    commonBoundaryNetwork: IChartBoundaryNetworkReport;
    /** Physical gradient weight length used during fitting, in millimetres. */
    physicalGradientLengthMm: number;
    /** Whether every chart border lies on the shared boundary network within tolerance. */
    externalBoundaryAuthorityQualified: boolean;
    /** Per-side boundary authority reports. */
    boundary: IChartBoundaryReport[];
  }

  /** Failed canonical boundary assembly report. */
  export interface IAssemblyFailure {
    /** Assembly diagnostics explaining why canonical assembly failed. */
    diagnostics: string[];
    /** Discriminant marking canonical assembly failure. */
    failed: true;
    /** Admission findings from the failed assembly pass. */
    findings: readonly IAutoMovieRecoveryError.IAdmission[];
  }

  /** Selected-domain and whole-input coverage accounting. */
  export interface ICoverage {
    /** Whether every selected interval, component and source face was represented. */
    complete: boolean;
    /** Whether the pass ran in inventory-only mode without fitting. */
    inventoryOnly: boolean;
    /** Candidate chart inventory items collected in inventory-only mode. */
    inventoryCandidates: IAutoMovieRecoveryChartInventory[];
    /** Count of candidate charts collected in inventory-only mode. */
    inventoryCandidateCharts: number;
    /** Number of scalar intervals planned for observation. */
    plannedIntervals: number;
    /** Total number of source scalar intervals. */
    sourceIntervals: number;
    /** Number of intervals excluded by the scalar window. */
    excludedIntervalsByWindow: number;
    /** Active scalar window bounds in millimetres, or null. */
    scalarWindowMm: IAutoMovieRecoveryScalarIntervalsSelection.IResult["windowMm"];
    /** Whole-slab bounds for the planned intervals in millimetres, or null. */
    plannedWholeSlabBoundsMm: IAutoMovieRecoveryScalarIntervalsSelection.IResult["wholeSlabBoundsMm"];
    /** Number of scalar intervals visited. */
    visitedIntervals: number;
    /** Number of planned scalar intervals left unvisited. */
    unvisitedIntervals: number;
    /** Number of source components visited. */
    visitedComponents: number;
    /** Number of fitted charts represented in the output atlas. */
    representedCharts: number;
    /** Number of charts prepared for fitting. */
    preparedCharts: number;
    /** Physical gradient weight length in millimetres. */
    physicalGradientLengthMm: number;
    /** Count of unsupported components. */
    unsupportedComponents: number;
    /** Count of source faces encountered in visited intervals. */
    encounteredSourceFaces: number;
    /** Count of source faces represented by fitted charts. */
    representedSourceFaces: number;
    /** Total number of source faces in the input mesh. */
    sourceFaces: number;
    /** Total source triangle area in square millimetres. */
    sourceAreaMm2: number;
    /** Number of shared boundaries registered in the boundary owner. */
    sharedBoundaries: number;
    /** Canonical boundary assembly outcome. */
    boundaryAssembly:
      | Omit<IAutoMovieRecoveryChartAssembly.IResult, "controlsMm" | "patches">
      | IAssemblyFailure;
    /** Source area per represented chart, in square millimetres. */
    chartAreasMm2: (number | null)[];
    /** Width of each visited scalar interval, in millimetres. */
    intervalWidthsMm: number[];
    /** Ordinals of visited scalar intervals. */
    visitedIntervalIds: number[];
    /** Ordinals of planned scalar intervals not visited. */
    unvisitedIntervalIds: number[];
  }

  /** Plane ownership entry assigning a face-plane occurrence to one interval. */
  export interface IPlaneOwnership {
    /** Stable `<face>:<coordinateMm>` identity. */
    identity: string;
    /** First scalar interval ordinal that claimed this plane occurrence. */
    ownerInterval: number;
    /** Local cell or halfedge occurrence identifier. */
    localOccurrence: string;
  }

  /** Private per-interval source observation ledger entry. */
  export interface ILedgerEntry {
    /** Scalar interval ordinal. */
    interval: number;
    /** Lower physical interval plane, in millimetres. */
    beforeMm: number;
    /** Upper physical interval plane, in millimetres. */
    afterMm: number;
    /** Candidate source face ordinals inspected in this interval. */
    candidates: number[];
    /** Clipped source cells observed in this interval. */
    cells: IAutoMovieRecoveryEventRegion.IResult["cells"];
    /** Distinct clipped source nodes observed in this interval. */
    nodes: IAutoMovieRecoveryEventRegion.IResult["nodes"];
    /** Directed halfedge occurrences observed in this interval. */
    occurrences: IAutoMovieRecoveryEventRegion.IResult["occurrences"];
    /** Raw-to-canonical node aliases observed in this interval. */
    aliases: IAutoMovieRecoveryEventRegion.IResult["aliases"];
    /** Edge-connected components observed in this interval. */
    components: IAutoMovieRecoveryEventRegion.IResult["components"];
    /** Lower-dimensional contacts observed in this interval. */
    contacts: IAutoMovieRecoveryEventRegion.IResult["contacts"];
    /** Source topology issues observed in this interval. */
    issues: IAutoMovieRecoveryEventRegion.IResult["issues"];
    /** Plane ownership assignments recorded for this interval. */
    planeOwnership: IPlaneOwnership[];
    /** Per-component observation and refusal outcomes. */
    outcomes: object[];
  }
}
