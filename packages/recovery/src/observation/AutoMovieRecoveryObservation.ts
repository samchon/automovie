import {
  AutoMovieEngineBernsteinSubdivision64,
  AutoMovieEngineMath,
  AutoMovieEngineText,
} from "@automovie/engine";
import type {
  AutoMovieCubicBezierControls3,
  AutoMovieDiagnosticNumber,
  AutoMovieRecoveryCurveData,
  AutoMovieRecoveryCurveFormat,
  AutoMovieRecoverySourceTopologyIssueCode,
  AutoMovieVector3Tuple,
  IAutoMovieAffineBoxBound,
  IAutoMovieBicubicAtlasGeometry,
  IAutoMovieBinary64Dyadic,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieMeshPlaneContour,
  IAutoMoviePlaneFrame,
  IAutoMoviePolylineFit,
  IAutoMoviePolylineFitInput,
  IAutoMovieRecoveryAnnularChartPreparation,
  IAutoMovieRecoveryAtlasObservation,
  IAutoMovieRecoveryAtlasObservationChart,
  IAutoMovieRecoveryAtlasObservationCreases,
  IAutoMovieRecoveryAtlasObservationFeatures,
  IAutoMovieRecoveryAtlasObservationInput,
  IAutoMovieRecoveryAtlasObservationPublish,
  IAutoMovieRecoveryAtlasObservationSource,
  IAutoMovieRecoveryBoundaryCut,
  IAutoMovieRecoveryCameraBudget,
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryCameraMapEstimate,
  IAutoMovieRecoveryCameraMapInput,
  IAutoMovieRecoveryCameraPairEstimate,
  IAutoMovieRecoveryCameraPairInput,
  IAutoMovieRecoveryCameraPolicy,
  IAutoMovieRecoveryCameraSceneEstimate,
  IAutoMovieRecoveryCameraSceneInput,
  IAutoMovieRecoveryCameraSetObservation,
  IAutoMovieRecoveryCameraView,
  IAutoMovieRecoveryChartAreaObservations,
  IAutoMovieRecoveryChartAssembly,
  IAutoMovieRecoveryChartBatch,
  IAutoMovieRecoveryChartBoundary,
  IAutoMovieRecoveryChartBoundaryChordsRefinement,
  IAutoMovieRecoveryChartBoundaryNetwork,
  IAutoMovieRecoveryChartBoundaryNetworkRegistry,
  IAutoMovieRecoveryChartBoxSolve,
  IAutoMovieRecoveryChartCollar,
  IAutoMovieRecoveryChartControlRelations,
  IAutoMovieRecoveryChartFit,
  IAutoMovieRecoveryChartFitPrepare,
  IAutoMovieRecoveryChartFitRows,
  IAutoMovieRecoveryChartFitSolve,
  IAutoMovieRecoveryChartFitSystem,
  IAutoMovieRecoveryChartInventory,
  IAutoMovieRecoveryChartLeafAssembly,
  IAutoMovieRecoveryChartLeafControls,
  IAutoMovieRecoveryChartLeafFit,
  IAutoMovieRecoveryChartPhysicalJet,
  IAutoMovieRecoveryChartRefinementClosure,
  IAutoMovieRecoveryContourResume,
  IAutoMovieRecoveryContourResumeInput,
  IAutoMovieRecoveryContourResumePolicy,
  IAutoMovieRecoveryDefaultObservationOptions,
  IAutoMovieRecoveryDirectedEdgeIncidence,
  IAutoMovieRecoveryDiskBoundaryPreparation,
  IAutoMovieRecoveryDiskChart,
  IAutoMovieRecoveryEventRegion,
  IAutoMovieRecoveryEventRegionCells,
  IAutoMovieRecoveryEventRegionSource,
  IAutoMovieRecoveryEventRegionTopology,
  IAutoMovieRecoveryFeatureChartCuts,
  IAutoMovieRecoveryFeatureChartCutsSeams,
  IAutoMovieRecoveryFeatureChartCutsSubdivide,
  IAutoMovieRecoveryFeatureChartPreparation,
  IAutoMovieRecoveryImageFeaturesExtraction,
  IAutoMovieRecoveryImageInput,
  IAutoMovieRecoveryImageObservation,
  IAutoMovieRecoveryIndexedCrease,
  IAutoMovieRecoveryInput,
  IAutoMovieRecoveryMapObservation,
  IAutoMovieRecoveryMeshIncidencePreparation,
  IAutoMovieRecoveryMeshSections,
  IAutoMovieRecoveryMultiBoundaryChart,
  IAutoMovieRecoveryMultiBoundarySurfaceAnalysis,
  IAutoMovieRecoveryObservationAnchor,
  IAutoMovieRecoveryObservationChart,
  IAutoMovieRecoveryObservationChartSeed,
  IAutoMovieRecoveryObservationEntry,
  IAutoMovieRecoveryObservationOptions,
  IAutoMovieRecoveryObservationProvenance,
  IAutoMovieRecoveryObservationTangents,
  IAutoMovieRecoveryObservationTransport,
  IAutoMovieRecoveryObservationTransportRefused,
  IAutoMovieRecoveryObservedMeshTopology,
  IAutoMovieRecoveryOptions,
  IAutoMovieRecoveryPendingChartObservation,
  IAutoMovieRecoveryPreparedInput,
  IAutoMovieRecoveryRegisteredInput,
  IAutoMovieRecoveryRegistration,
  IAutoMovieRecoveryResult,
  IAutoMovieRecoverySavedSection,
  IAutoMovieRecoverySavedSectionCutsBinding,
  IAutoMovieRecoveryScalarIndex,
  IAutoMovieRecoveryScalarIntervalsSelection,
  IAutoMovieRecoverySectionObservation,
  IAutoMovieRecoverySections,
  IAutoMovieRecoverySectionsInput,
  IAutoMovieRecoverySlabObservation,
  IAutoMovieRecoverySlabPair,
  IAutoMovieRecoverySlabs,
  IAutoMovieRecoverySlabsInput,
  IAutoMovieRecoverySourceCellNode,
  IAutoMovieRecoverySourceComponent,
  IAutoMovieRecoverySourceCrease,
  IAutoMovieRecoverySourceHalfedge,
  IAutoMovieRecoverySourceLineage,
  IAutoMovieRecoverySourceTerminal,
  IAutoMovieRecoverySourceTerminalsObservation,
  IAutoMovieRecoveryTerminalSeed,
  IAutoMovieRecoveryTrackLinkage,
  IAutoMovieRecoveryTrackPair,
} from "@automovie/interface";

import { AutoMovieRecoveryCurveConversion } from "../curves/AutoMovieRecoveryCurveConversion";
import { AutoMovieRecoveryBezierFit } from "../fitting/AutoMovieRecoveryBezierFit";
import { AutoMovieRecoveryChartFit } from "../fitting/AutoMovieRecoveryChartFit";
import { AutoMovieRecoveryProfileFitting } from "../fitting/AutoMovieRecoveryProfileFitting";
import { AutoMovieRecoveryGeometry } from "../geometry/AutoMovieRecoveryGeometry";
import { AutoMovieRecoveryScalarIndex } from "../geometry/AutoMovieRecoveryScalarIndex";
import { AutoMovieRecoveryShape } from "../geometry/AutoMovieRecoveryShape";
import { measureRecoveryChartFace } from "../geometry/internal/measureRecoveryChartFace";
import { prepareRecoveryChartIncidence } from "../geometry/internal/prepareRecoveryChartIncidence";
import type { IRecoveryCancellation } from "../internal/IRecoveryCancellation";
import { RecoveryFeatureChartCutsFans } from "../internal/RecoveryFeatureChartCutsFans";
import { prepareCutExact } from "../internal/mesh-observations/prepareCutExact";
import { pollRecoveryCancellation } from "../internal/pollRecoveryCancellation";
import { AutoMovieRecoveryTrackLineage } from "./AutoMovieRecoveryTrackLineage";
import { RecoveryChartBatch } from "./internal/RecoveryChartBatch";
import { RecoveryChartFitRows } from "./internal/RecoveryChartFitRows";
import { countRecoveryImageDescriptorComparisons } from "./internal/countRecoveryImageDescriptorComparisons";
import { estimateRecoveryCameraMap } from "./internal/estimateRecoveryCameraMap";
import { estimateRecoveryCameraPair } from "./internal/estimateRecoveryCameraPair";
import { estimateRecoveryCameraScene } from "./internal/estimateRecoveryCameraScene";
import { observeRecovery } from "./internal/observeRecovery";
import { observeRecoveryImages } from "./internal/observeRecoveryImages";
import { observeRecoverySlabs } from "./internal/observeRecoverySlabs";

/** Public camera, mesh, image and contour observation operations. */
export namespace AutoMovieRecoveryObservation {
  /**
   * Detect multiscale Harris features in one admitted resident RGB8 chart.
   * Positions use the original image's pixel-centre coordinates. Orientations
   * are in radians and descriptors are owned normalized 128-bin arrays.
   * Candidate overflow throws. The selected-feature limit is applied before
   * descriptor support checks, so the returned population can be smaller.
   */
  export function extractImageFeatures(
    view: IAutoMovieRecoveryCameraPairInput["views"][number],
    policy: IAutoMovieRecoveryCameraPairInput["policy"],
    budget: IAutoMovieRecoveryCameraPairInput["budget"],
  ): IAutoMovieRecoveryImageFeaturesExtraction.IResult {
    /*
     * Observe bounded multiscale Harris points and oriented gradient histograms.
     * Harris derivative sigma 1, integration 1.5 and average-gradient orientation
     * sigma 4.5 follow Brown, Szeliski and Winder (2005):
     * https://www.microsoft.com/en-us/research/wp-content/uploads/2005/06/cvpr05.pdf
     * A 4_4_8 trilinear histogram, unit normalization and .2 clipping follow Lowe's
     * descriptor construction, while this remains a Harris detector, not full SIFT:
     * https://www.cs.ubc.ca/~lowe/papers/ijcv04.pdf The 35-pixel oriented window,
     * 10-pixel bins and Gaussian sigma 20 define the declared experimental
     * descriptor chart. All positions return in original integer-pixel-centre
     * coordinates; no point is a verified material identity.
     */
    const pyramid: IExtractRecoveryImageFeaturesPyramidItem[] = [];
    let gray: Float64Array = new Float64Array(view.width * view.height);
    for (let pixel: number = 0; pixel < gray.length; pixel++)
      // Integer BT.601 grayscale, including Pillow's L24 rounding convention:
      // https://github.com/python-pillow/Pillow/blob/main/src/libImaging/Convert.c
      gray[pixel] = Math.floor(
        (19595 * view.rgb8[3 * pixel]! +
          38470 * view.rgb8[3 * pixel + 1]! +
          7471 * view.rgb8[3 * pixel + 2]! +
          32768) /
          65536,
      );
    let width: number = view.width,
      height: number = view.height;
    const candidates: IExtractRecoveryImageFeaturesCandidate[] = [];
    let rawCorners: number = 0;
    function sample(data: Float64Array, w: number, x: number, y: number): number {
      const x0: number = Math.floor(x),
        y0: number = Math.floor(y);
      const x1: number = Math.min(w - 1, x0 + 1);
      const y1: number = Math.min(data.length / w - 1, y0 + 1);
      const tx: number = x - x0,
        ty: number = y - y0;
      return (
        (1 - ty) * ((1 - tx) * data[y0 * w + x0]! + tx * data[y0 * w + x1]!) +
        ty * ((1 - tx) * data[y1 * w + x0]! + tx * data[y1 * w + x1]!)
      );
    }
    for (
      let level: number = 0;
      level < budget.maxPyramidLevels && Math.min(width, height) >= 40;
      level++
    ) {
      const dx: Float64Array = AutoMovieRecoveryObservation.filterImageGaussian(
        gray,
        width,
        height,
        1,
        "x",
      );
      const dy: Float64Array = AutoMovieRecoveryObservation.filterImageGaussian(
        gray,
        width,
        height,
        1,
        "y",
      );
      pyramid.push({ width, height, dx, dy });
      const xx: Float64Array = new Float64Array(gray.length);
      const yy: Float64Array = new Float64Array(gray.length);
      const xy: Float64Array = new Float64Array(gray.length);
      for (let at: number = 0; at < gray.length; at++) {
        xx[at] = dx[at]! * dx[at]!;
        yy[at] = dy[at]! * dy[at]!;
        xy[at] = dx[at]! * dy[at]!;
      }
      const a: Float64Array = AutoMovieRecoveryObservation.filterImageGaussian(
        xx,
        width,
        height,
        1.5,
      );
      const b: Float64Array = AutoMovieRecoveryObservation.filterImageGaussian(
        yy,
        width,
        height,
        1.5,
      );
      const c: Float64Array = AutoMovieRecoveryObservation.filterImageGaussian(
        xy,
        width,
        height,
        1.5,
      );
      const response: Float64Array = new Float64Array(gray.length);
      for (let at: number = 0; at < gray.length; at++) {
        const trace: number = a[at]! + b[at]!;
        response[at] =
          trace > 0 ? (a[at]! * b[at]! - c[at]! * c[at]!) / trace : 0;
      }
      const ox: Float64Array = AutoMovieRecoveryObservation.filterImageGaussian(
        gray,
        width,
        height,
        4.5,
        "x",
      );
      const oy: Float64Array = AutoMovieRecoveryObservation.filterImageGaussian(
        gray,
        width,
        height,
        4.5,
        "y",
      );
      for (let y: number = 2; y < height - 2; y++) {
        for (let x: number = 2; x < width - 2; x++) {
          const at: number = y * width + x;
          const value: number = response[at]!;
          if (value <= policy.minimumCornerResponse) continue;
          let maximum: boolean = true;
          for (let oyAt: number = -1; oyAt <= 1; oyAt++)
            for (let oxAt: number = -1; oxAt <= 1; oxAt++)
              if (response[at + oyAt * width + oxAt]! > value) maximum = false;
          if (!maximum) continue;
          rawCorners++;
          const gx: number = (response[at + 1]! - response[at - 1]!) / 2;
          const gy: number = (response[at + width]! - response[at - width]!) / 2;
          const hxx: number = response[at + 1]! - 2 * value + response[at - 1]!;
          const hyy: number =
            response[at + width]! - 2 * value + response[at - width]!;
          const hxy: number =
            (response[at + width + 1]! -
              response[at + width - 1]! -
              response[at - width + 1]! +
              response[at - width - 1]!) /
            4;
          const determinant: number = hxx * hyy - hxy * hxy;
          if (hxx >= 0 || determinant <= 0) continue;
          const rx: number = (hxy * gy - hyy * gx) / determinant;
          const ry: number = (hxy * gx - hxx * gy) / determinant;
          if (Math.max(Math.abs(rx), Math.abs(ry)) > 1) continue;
          const px: number = x + rx,
            py: number = y + ry;
          const orientationX: number = sample(ox, width, px, py);
          const orientationY: number = sample(oy, width, px, py);
          if (Math.hypot(orientationX, orientationY) < 1e-12) continue;
          const angle: number = Math.atan2(orientationY, orientationX);
          const cosine: number = Math.cos(angle),
            sine: number = Math.sin(angle);
          // The rotated square's extreme axis offsets are 17.5*(|cos|+|sin|).
          const extent: number = 17.5 * (Math.abs(cosine) + Math.abs(sine));
          if (
            px - extent < 0 ||
            py - extent < 0 ||
            px + extent > width - 1 ||
            py + extent > height - 1
          )
            continue;
          if (candidates.length === budget.maxCandidates)
            throw new Error("camera-features: valid candidate budget exhausted");
          candidates.push({
            x: px * 2 ** level,
            y: py * 2 ** level,
            response: value,
            level,
            angle,
            radiusSquared: Infinity,
          });
        }
      }
      if (level + 1 < budget.maxPyramidLevels) {
        const blurred: Float64Array = AutoMovieRecoveryObservation.filterImageGaussian(
          gray,
          width,
          height,
          1,
        );
        const nextWidth: number = Math.ceil(width / 2),
          nextHeight: number = Math.ceil(height / 2);
        const next: Float64Array = new Float64Array(nextWidth * nextHeight);
        for (let y: number = 0; y < nextHeight; y++)
          for (let x: number = 0; x < nextWidth; x++)
            next[y * nextWidth + x] = blurred[2 * y * width + 2 * x]!;
        gray = next;
        width = nextWidth;
        height = nextHeight;
      }
    }
    for (const candidate of candidates) {
      for (const other of candidates) {
        if (other.response > candidate.response / policy.suppressionRobustness)
          candidate.radiusSquared = Math.min(
            candidate.radiusSquared,
            (candidate.x - other.x) ** 2 + (candidate.y - other.y) ** 2,
          );
      }
    }
    candidates.sort(
      (a: (typeof candidates)[number], b: (typeof candidates)[number]): number =>
        (a.radiusSquared === b.radiusSquared
          ? 0
          : b.radiusSquared - a.radiusSquared) ||
        b.response - a.response ||
        a.level - b.level ||
        a.y - b.y ||
        a.x - b.x,
    );
    const selected: typeof candidates = candidates.slice(0, budget.maxFeatures);
    const points: IAutoMovieRecoveryImageFeaturesExtraction.IResult["points"] =
      [];
    let zeroDescriptors: number = 0;
    let invalidSupportDescriptors: number = 0;
    for (const candidate of selected) {
      const chart: (typeof pyramid)[number] = pyramid[candidate.level]!;
      const px: number = candidate.x / 2 ** candidate.level;
      const py: number = candidate.y / 2 ** candidate.level;
      const cosine: number = Math.cos(candidate.angle),
        sine: number = Math.sin(candidate.angle);
      const descriptor: Float64Array = new Float64Array(128);
      let validSupport: boolean = true;
      descriptorSamples: for (let y: number = 0; y < 16; y++) {
        for (let x: number = 0; x < 16; x++) {
          const u: number = (x - 7.5) * (35 / 15),
            v: number = (y - 7.5) * (35 / 15);
          const sx: number = px + cosine * u - sine * v;
          const sy: number = py + sine * u + cosine * v;
          if (sx < 0 || sy < 0 || sx > chart.width - 1 || sy > chart.height - 1) {
            validSupport = false;
            break descriptorSamples;
          }
          const gx: number = sample(chart.dx, chart.width, sx, sy);
          const gy: number = sample(chart.dy, chart.width, sx, sy);
          const magnitude: number =
            Math.hypot(gx, gy) * Math.exp(-(u * u + v * v) / 800);
          const orientation: number =
            (((((Math.atan2(gy, gx) - candidate.angle) % (2 * Math.PI)) +
              2 * Math.PI) %
              (2 * Math.PI)) *
              8) /
            (2 * Math.PI);
          const bx: number = u / 10 + 1.5,
            by: number = v / 10 + 1.5;
          const ix: number = Math.floor(bx),
            iy: number = Math.floor(by),
            io: number = Math.floor(orientation);
          const fx: number = bx - ix,
            fy: number = by - iy,
            fo: number = orientation - io;
          for (let ax: number = 0; ax <= 1; ax++) {
            for (let ay: number = 0; ay <= 1; ay++) {
              for (let ao: number = 0; ao <= 1; ao++) {
                const hx: number = ix + ax,
                  hy: number = iy + ay;
                if (hx < 0 || hx >= 4 || hy < 0 || hy >= 4) continue;
                descriptor[(hy * 4 + hx) * 8 + ((io + ao) % 8)] +=
                  magnitude *
                  (ax ? fx : 1 - fx) *
                  (ay ? fy : 1 - fy) *
                  (ao ? fo : 1 - fo);
              }
            }
          }
        }
      }
      if (!validSupport) {
        invalidSupportDescriptors++;
        continue;
      }
      let norm: number = 0;
      for (const value of descriptor) norm = Math.hypot(norm, value);
      if (norm <= 1e-12) {
        zeroDescriptors++;
        continue;
      }
      for (let at: number = 0; at < descriptor.length; at++)
        descriptor[at] = Math.min(descriptor[at]! / norm, 0.2);
      norm = 0;
      for (const value of descriptor) norm = Math.hypot(norm, value);
      for (let at: number = 0; at < descriptor.length; at++)
        descriptor[at] /= norm;
      points.push({
        point: [candidate.x, candidate.y],
        scale: 2 ** candidate.level,
        orientationRadians: candidate.angle,
        response: candidate.response,
        descriptor,
      });
    }
    return {
      points,
      rawCorners,
      validCandidates: candidates.length,
      selectedBeforeDescriptor: selected.length,
      zeroDescriptors,
      invalidSupportDescriptors,
    };
  }

  /**
   * Link reciprocal appearance matches into tracks in source view order. Supply
   * precomputed feature populations and paired view matches from the same
   * admitted set. A component with two observations from one view is a
   * conflict. The returned tracks keep original view and feature indices.
   * Exceeding the linked-observation or track ceiling throws.
   */
  export function linkCameraTracks(
    features: readonly IAutoMovieRecoveryImageFeaturesExtraction.IResult[],
    pairs: readonly IAutoMovieRecoveryTrackPair[],
    budget: IAutoMovieRecoveryCameraMapBudget,
  ): IAutoMovieRecoveryTrackLinkage {
    const offsets: number[] = [0];
    for (const feature of features)
      offsets.push(offsets[offsets.length - 1]! + feature.points.length);
    const parent: number[] = Array.from(
      { length: offsets[offsets.length - 1]! },
      (_: unknown, at: number): number => at,
    );
    const linked: Set<number> = new Set<number>();
    function find(at: number): number {
      let root: number = at;
      while (parent[root] !== root) root = parent[root]!;
      while (parent[at] !== at) {
        const next: number = parent[at]!;
        parent[at] = root;
        at = next;
      }
      return root;
    }
    let intersectionMatches: number = 0;
    for (const pair of pairs) {
      const reverse: Set<string> = new Set(
        pair.reverse.map(
          (match: (typeof pair.reverse)[number]): string =>
            `${match.secondIndex}:${match.firstIndex}`,
        ),
      );
      for (const match of pair.forward)
        if (reverse.has(`${match.firstIndex}:${match.secondIndex}`)) {
          const a: number = offsets[pair.first]! + match.firstIndex,
            b: number = offsets[pair.second]! + match.secondIndex;
          const first: number = find(a),
            second: number = find(b);
          parent[Math.max(first, second)] = Math.min(first, second);
          linked.add(a);
          linked.add(b);
          intersectionMatches++;
          if (linked.size > budget.maxObservations)
            throw new Error("camera-map: linked observation budget exhausted");
        }
    }
    const grouped: Map<number, IAutoMovieRecoveryMapObservation[]> = new Map();
    for (const node of [...linked].sort(
      (a: number, b: number): number => a - b,
    )) {
      const root: number = find(node);
      let view: number = 0;
      while (node >= offsets[view + 1]!) view++;
      const featureIndex: number = node - offsets[view]!;
      const observations: IAutoMovieRecoveryMapObservation[] =
        grouped.get(root) ?? [];
      observations.push({
        viewIndex: view,
        featureIndex,
        pixel: [...features[view]!.points[featureIndex]!.point],
      });
      grouped.set(root, observations);
      if (grouped.size > budget.maxTracks)
        throw new Error("camera-map: linked track budget exhausted");
    }
    const tracks: IAutoMovieRecoveryTrackLinkage["tracks"] = [];
    let conflictingComponents: number = 0;
    for (const [id, observations] of grouped) {
      if (
        new Set(
          observations.map(
            (observation: IAutoMovieRecoveryMapObservation): number =>
              observation.viewIndex,
          ),
        ).size !== observations.length
      )
        conflictingComponents++;
      else tracks.push({ id, observations });
    }
    return {
      tracks,
      linkedObservations: linked.size,
      components: grouped.size,
      conflictingComponents,
      intersectionMatches,
    };
  }

  /**
   * Extract features from every admitted resident RGB8 view and match every
   * view pair in both directions. A direction with fewer than two targets needs
   * no descriptor comparisons. Check the total directed work before matching.
   * The checkpoint reports completed views and pairs, and a thrown checkpoint
   * aborts the call.
   */
  export function observeCameraSet(
    views: readonly IAutoMovieRecoveryCameraView[],
    policy: IAutoMovieRecoveryCameraPolicy,
    budget: IAutoMovieRecoveryCameraBudget,
    maximumComparisons: number,
    checkpoint: (phase: string, completed: number, total: number) => void,
  ): IAutoMovieRecoveryCameraSetObservation {
    const features: IAutoMovieRecoveryImageFeaturesExtraction.IResult[] = [];
    for (const view of views) {
      checkpoint("image-features", features.length, views.length);
      features.push(
        AutoMovieRecoveryObservation.extractImageFeatures(view, policy, budget),
      );
    }
    checkpoint("image-features", views.length, views.length);
    let descriptorComparisons: number = 0;
    for (let first: number = 0; first < views.length; first++)
      for (let second: number = first + 1; second < views.length; second++) {
        const firstCount: number = features[first]!.points.length,
          secondCount: number = features[second]!.points.length;
        descriptorComparisons +=
          countRecoveryImageDescriptorComparisons(firstCount, secondCount) +
          countRecoveryImageDescriptorComparisons(secondCount, firstCount);
      }
    const pairCount: number = (views.length * (views.length - 1)) / 2;
    if (descriptorComparisons > maximumComparisons)
      throw new Error("camera-map: aggregate descriptor pair budget exhausted");
    const pairs: IAutoMovieRecoveryCameraSetObservation["pairs"] = [];
    for (let first: number = 0; first < views.length; first++)
      for (let second: number = first + 1; second < views.length; second++) {
        checkpoint("descriptor-matching", pairs.length, pairCount);
        pairs.push({
          first,
          second,
          forward: AutoMovieRecoveryTrackLineage.matchImageFeatures(
            features[first]!.points,
            features[second]!.points,
            policy.descriptorDistanceRatio,
            budget.maxDescriptorPairs,
          ),
          reverse: AutoMovieRecoveryTrackLineage.matchImageFeatures(
            features[second]!.points,
            features[first]!.points,
            policy.descriptorDistanceRatio,
            budget.maxDescriptorPairs,
          ),
        });
      }
    checkpoint("descriptor-matching", pairCount, pairCount);
    return { features, pairs, descriptorComparisons };
  }
  /**
   * Observe three fixed RGB8 views under supplied corrected pinhole
   * calibration. Views zero and one form the seed for the third view. The
   * completed observation returns `partial` with an accepted sparse map, a
   * seed-only map or a refusal. Its coordinates use the first-view
   * unit-baseline gauge. Keep resident bytes unchanged until return. Admission,
   * callback failure and cooperative cancellation return diagnostics without a
   * map.
   */
  export function estimateCameraMap(
    input: IAutoMovieRecoveryCameraMapInput,
    options: Pick<IAutoMovieRecoveryOptions, "cancelled" | "onProgress"> = {},
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryCameraMapEstimate> {
    return estimateRecoveryCameraMap(input, options);
  }

  /**
   * Observe two corrected RGB8 images of one fixed scene and qualify their
   * relative pose under the supplied calibration, policy and work limits.
   *
   * A completed observation returns `partial`. Its value carries either an
   * accepted unit-baseline pose or the reasons it was refused. Borrow the
   * resident pixel bytes unchanged until the call returns. Cancellation is
   * cooperative at progress checkpoints. Admission, cancellation and execution
   * failures return diagnostics without an observation.
   */
  export function estimateCameraPair(
    input: IAutoMovieRecoveryCameraPairInput,
    options: Pick<IAutoMovieRecoveryOptions, "cancelled" | "onProgress"> = {},
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryCameraPairEstimate> {
    return estimateRecoveryCameraPair(input, options);
  }

  /**
   * Observe one sparse component from an admitted set of fixed RGB8 views with
   * supplied corrected pinhole charts. Views zero and one form the seed. A
   * completed observation returns `partial`; inspect `registeredViews`, null
   * poses and `stopReason` for its coverage. Coordinates use one unit seed
   * baseline. Keep resident bytes unchanged until return. Cancellation is
   * cooperative, and cancellation, admission refusal and callback failure
   * publish diagnostics without a value.
   */
  export function estimateCameraScene(
    input: IAutoMovieRecoveryCameraSceneInput,
    options: Pick<IAutoMovieRecoveryOptions, "cancelled" | "onProgress"> = {},
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryCameraSceneEstimate> {
    return estimateRecoveryCameraScene(input, options);
  }

  /**
   * Observe a registered mesh as cubic sections, incidence and local
   * diagnostics. Omitted curve format uses Bernstein coefficients. Request
   * Hermite to retain the same physical span widths with endpoint derivatives.
   * Supply evaluated geometry in the registered millimetre frame and keep
   * source arrays unchanged until return. Local omissions produce `partial`.
   * Observer failure or cooperative cancellation transfers diagnostics without
   * coefficients.
   */
  export function observeMesh<Format extends AutoMovieRecoveryCurveFormat>(
    input: IAutoMovieRecoveryInput,
    options: IAutoMovieRecoveryObservationOptions<Format>,
  ): IAutoMovieRecoveryResult<
    AutoMovieRecoveryCurveData<IAutoMovieRecoveryMeshSections, Format>
  >;
  /**
   * Observe a registered mesh and return Bernstein coefficients. Omit options
   * to use the observation policy supplied with the mesh.
   */
  export function observeMesh(
    input: IAutoMovieRecoveryInput,
    options?: IAutoMovieRecoveryDefaultObservationOptions,
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryMeshSections>;
  /**
   * Observe a registered mesh with a cubic basis selected at runtime. The
   * result can carry either admitted coefficient format.
   */
  export function observeMesh(
    input: IAutoMovieRecoveryInput,
    options: IAutoMovieRecoveryOptions,
  ): IAutoMovieRecoveryResult<
    AutoMovieRecoveryCurveData<
      IAutoMovieRecoveryMeshSections,
      AutoMovieRecoveryCurveFormat
    >
  >;
  /**
   * Observe a registered mesh and delegate basis conversion to the section
   * operation.
   */
  export function observeMesh(
    input: IAutoMovieRecoveryInput,
    options: IAutoMovieRecoveryOptions = {},
  ): IAutoMovieRecoveryResult<unknown> {
    return observeRecovery(input, options);
  }

  /**
   * Fit the selected registered source interval domain as private charts with
   * shared physical boundaries. A scalar window selects complete intersecting
   * intervals before the work prefix. Keep source geometry and selection
   * records unchanged throughout the call. The returned coefficients retain
   * source coverage, fitted-chart counts and local omissions. Invalid source
   * admission throws, and chart diagnostics qualify continuity or fit
   * separately.
   */
  export function observeAtlas(
    input: IAutoMovieRecoveryAtlasObservationInput,
    observe?: ((record: object) => void) | undefined,
  ): IAutoMovieRecoveryAtlasObservation {
    const {
      order,
      selection,
      heights,
      region,
      index,
    }: IAutoMovieRecoveryAtlasObservationSource.IResult =
      AutoMovieRecoveryObservation.prepareAtlasObservationSource(input);
    const controls: IAutoMovieBicubicAtlasGeometry["controls"] = [],
      patches: IAutoMovieBicubicAtlasGeometry["patches"] = [],
      charts: object[] = [],
      privateLedger: object[] = [];
    const boundaryOwner: IAutoMovieRecoveryChartBoundary.IResult =
      AutoMovieRecoveryObservation.createChartBoundary({
        toleranceMm: input.toleranceMm,
        maxSpans: input.maxSpans,
        cornerDegrees: input.cornerDegrees,
      });
    const fittedCharts: IAutoMovieRecoveryChartAssembly.ICharts[number][] = [];
    const pending: IAutoMovieRecoveryPendingChartObservation[] = [],
      failedSelectedComponents: Set<string> = new Set();
    const inventory: IObserveRecoveryAtlasInventoryItem[] = [];
    if (input.cornerDegrees <= 0 || input.cornerDegrees >= 180)
      throw new Error("A source crease/corner threshold in degrees is required");
    const sourceNormals: number[][] = AutoMovieRecoveryObservation.computeAtlasObservationNormals(
      input,
    );
    let visitedIntervals: number = 0,
      visitedComponents: number = 0,
      unsupportedComponents: number = 0;
    const visitedIntervalIds: number[] = [];
    const representedFaces: Set<number> = new Set(),
      encounteredFaces: Set<number> = new Set();
    const planeOwners: Map<string, number> = new Map();
    const priorityFaces: Set<number> = new Set(input.priorityFaces ?? []);
    for (const face of priorityFaces)
      if (face < 0 || face >= input.triangles.length)
        throw new Error(
          "Private work priorities must address original source faces",
        );
    for (const interval of selection.intervals) {
      if (
        visitedIntervals >= input.maxIntervals ||
        pending.length >= input.maxCharts
      )
        break;
      const beforeMm: number = input.levelsMm[interval]!,
        afterMm: number = input.levelsMm[interval + 1]!;
      const candidates: number[] = [
        ...new Set([
          ...index.slab(beforeMm, afterMm),
          ...index.cut(beforeMm),
          ...index.cut(afterMm),
        ]),
      ].sort((a: number, b: number): number => a - b);
      const observed: IAutoMovieRecoveryEventRegion.IResult = region({
        beforeMm,
        afterMm,
        candidates,
        ports: [],
      });
      visitedIntervals++;
      visitedIntervalIds.push(interval);
      const byRaw: Map<string, string> = new Map(
        observed.nodes.map(
          (node: (typeof observed.nodes)[number]): [string, string] => [
            node.id,
            node.incidenceId,
          ],
        ),
      );
      const nodes: Map<string, (typeof observed.nodes)[number]> = new Map(),
        occurrences: Map<string, (typeof observed.occurrences)[number]> = new Map(
          observed.occurrences.map(
            (
              row: (typeof observed.occurrences)[number],
            ): [string, (typeof observed.occurrences)[number]] => [row.id, row],
          ),
        );
      for (const node of observed.nodes)
        if (!nodes.has(node.incidenceId)) nodes.set(node.incidenceId, node);
      for (const cell of observed.cells) encounteredFaces.add(cell.face);
      const outcomes: object[] = [];
      const componentOrder: (typeof observed.components)[number][] = [
        ...observed.components,
      ].sort(
        (
          a: (typeof observed.components)[number],
          b: (typeof observed.components)[number],
        ): number =>
          Number(
            b.faces.some((face: number): boolean => priorityFaces.has(face)),
          ) -
            Number(
              a.faces.some((face: number): boolean => priorityFaces.has(face)),
            ) || a.id - b.id,
      );
      for (const component of componentOrder) {
        visitedComponents++;
        const name: string = `chart.${interval}.${component.id}`;
        let reason: string | null = null;
        const reasons: string[] = [];
        function mark(value: string): void {
          reasons.push(value);
          reason ??= value;
        }
        const supportedTopology: boolean =
          component.topology.manifold &&
          component.topology.orientable === true &&
          component.cycles.length > 0 &&
          component.topology.euler === 2 - component.cycles.length &&
          component.cycles.every(
            (cycle: (typeof component.cycles)[number]): boolean =>
              cycle.orientation === "coherent",
          );
        const cycleSides: string[] = component.cycles.map(
          (cycle: (typeof component.cycles)[number]): string => {
            const labels: Set<string> = new Set(
              cycle.occurrences.map(
                (row: (typeof cycle.occurrences)[number]): string =>
                  occurrences.get(row.id)!.side,
              ),
            );
            return labels.size === 1 ? [...labels][0]! : "mixed";
          },
        );
        const annular: boolean =
          supportedTopology &&
          component.cycles.length === 2 &&
          cycleSides.includes("before") &&
          cycleSides.includes("after");
        let generalDisk: boolean =
          supportedTopology && !annular && component.cycles.length > 1;
        if (pending.length >= input.maxCharts)
          mark("chart-work-prefix-exhausted");
        else if (!supportedTopology)
          mark(
            "component-is-not-a-qualified-orientable-genus-zero-surface-with-boundary",
          );
        else if (
          component.cells.some(
            (id: number): boolean =>
              observed.cells[id]!.stratum.kind === "plane" ||
              observed.cells[id]!.sourceGeometryRank !== 2,
          )
        )
          mark(
            "plane-stratum-or-degenerate-source-cell-needs-separate-chart-owner",
          );
        const {
          creaseFaces,
          featureEdges,
        }: IAutoMovieRecoveryAtlasObservationCreases.IResult =
          AutoMovieRecoveryObservation.observeAtlasCreases({
            input,
            observed,
            component,
            sourceNormals,
            byRaw,
            mark,
            reason,
          });
        const cycle: (typeof component.cycles)[number] | undefined =
          component.cycles[0];
        type Run = { side: "before" | "after" | "physical"; nodes: string[] };
        const runs: Run[] = [];
        if (!reason && cycle && !annular && component.cycles.length === 1) {
          const sides: ("before" | "after" | "physical")[] =
            cycle.occurrences.map(
              (
                item: (typeof cycle.occurrences)[number],
              ): "before" | "after" | "physical" =>
                occurrences.get(item.id)!.side,
            );
          const start: number = sides.findIndex(
            (side: string, i: number): boolean =>
              side !== sides[(i + sides.length - 1) % sides.length],
          );
          if (start < 0) generalDisk = true;
          else
            for (let k: number = 0; k < sides.length; k++) {
              const i: number = (start + k) % sides.length,
                side: Run["side"] = sides[i]!,
                a: string = cycle.nodes[i]!,
                b: string = cycle.nodes[(i + 1) % sides.length]!;
              if (!runs.length || runs.at(-1)!.side !== side)
                runs.push({ side, nodes: [a, b] });
              else runs.at(-1)!.nodes.push(b);
              if (
                side === "physical" &&
                !occurrences.get(cycle.occurrences[i]!.id)!.physicalBoundary
              )
                mark("boundary-path-lacks-physical-source-incidence");
            }
          if (
            runs.length !== 4 ||
            runs.filter((run: Run): boolean => run.side === "before").length !==
              1 ||
            runs.filter((run: Run): boolean => run.side === "after").length !==
              1 ||
            runs.filter((run: Run): boolean => run.side === "physical").length !==
              2
          )
            generalDisk = true;
        }
        if (!reason)
          try {
            const start: number = runs.findIndex(
              (run: Run): boolean => run.side === "before",
            ),
              ordered: Run[] =
                annular || generalDisk
                  ? []
                  : Array.from(
                      { length: 4 },
                      (_: unknown, i: number): Run => runs[(start + i) % 4]!,
                    );
            if (!annular && !generalDisk && ordered[2]!.side !== "after")
              generalDisk = true;
            const vertexIds: string[] = [
              ...new Set(
                component.cells.flatMap((id: number): string[] =>
                  observed.cells[id]!.nodes.map(
                    (raw: string): string => byRaw.get(raw)!,
                  ),
                ),
              ),
            ];
            const slots: Map<string, number> = new Map(
              vertexIds.map((id: string, i: number): [string, number] => [
                id,
                i,
              ]),
            );
            const positions: Readonly<AutoMovieVector3Tuple>[] = vertexIds.map(
              (id: string): Readonly<AutoMovieVector3Tuple> => {
                const node: (typeof observed.nodes)[number] = nodes.get(id)!;
                if (node.vertices.length === 1)
                  return input.verticesMm[node.vertices[0]!]!;
                const a: number = node.vertices[0]!,
                  b: number = node.vertices[1]!,
                  t: number =
                    (node.scalar - heights[a]!) / (heights[b]! - heights[a]!);
                const from: Readonly<AutoMovieVector3Tuple> =
                    input.verticesMm[a]!,
                  to: Readonly<AutoMovieVector3Tuple> = input.verticesMm[b]!;
                return [
                  from[0] + (to[0] - from[0]) * t,
                  from[1] + (to[1] - from[1]) * t,
                  from[2] + (to[2] - from[2]) * t,
                ];
              },
            );
            const triangles: [number, number, number][] = [];
            const triangleSourceFaces: number[] = [];
            for (const id of component.cells) {
              const cell: (typeof observed.cells)[number] = observed.cells[id]!,
                polygon: number[] = cell.nodes.map(
                  (raw: string): number => slots.get(byRaw.get(raw)!)!,
                );
              if (cell.orientationFlip) polygon.reverse();
              for (let k: number = 1; k + 1 < polygon.length; k++) {
                triangles.push([polygon[0]!, polygon[k]!, polygon[k + 1]!]);
                triangleSourceFaces.push(cell.face);
              }
            }
            if (featureEdges.length) {
              AutoMovieRecoveryObservation.observeAtlasFeatures({
                input,
                name,
                positions,
                triangles,
                vertexIds,
                slots,
                component,
                interval,
                beforeMm,
                afterMm,
                pending,
                inventory,
                outcomes,
                triangleSourceFaces,
                featureEdges,
                failedSelectedComponents,
                incrementUnsupported: (): void => {
                  unsupportedComponents++;
                },
              });
              continue;
            }
            AutoMovieRecoveryObservation.observeAtlasChart({
              occurrences,
              input,
              name,
              positions,
              triangles,
              vertexIds,
              slots,
              component,
              interval,
              beforeMm,
              afterMm,
              pending,
              inventory,
              outcomes,
              annular,
              generalDisk,
              ordered,
            });
            continue;
          } catch (error) {
            mark(
              `chart-correspondence-or-fit: ${error instanceof Error ? error.message : String(error)}`,
            );
          }
        if (reason) {
          unsupportedComponents++;
          outcomes.push({
            component: component.id,
            sourceFaces: component.faces,
            chart: null,
            reason,
            reasons: [...new Set(reasons)],
            creaseWitnessFaces: [...new Set(creaseFaces)],
          });
        }
      }
      const planeOwnership: IObserveRecoveryAtlasPlaneOwnershipItem[] = [];
      function plane(
        face: number,
        coordinateMm: number,
        localOccurrence: string,
      ): void {
        const identity: string = `${face}:${coordinateMm}`;
        if (!planeOwners.has(identity)) planeOwners.set(identity, interval);
        planeOwnership.push({
          identity,
          ownerInterval: planeOwners.get(identity)!,
          localOccurrence,
        });
      }
      for (const cell of observed.cells)
        if (cell.stratum.kind === "plane")
          plane(cell.face, cell.stratum.coordinateMm, `cell:${cell.id}`);
      for (const occurrence of observed.occurrences)
        if (occurrence.side !== "physical")
          plane(
            occurrence.face,
            occurrence.side === "before" ? beforeMm : afterMm,
            `halfedge:${occurrence.id}`,
          );
      privateLedger.push({
        interval,
        beforeMm,
        afterMm,
        candidates,
        cells: observed.cells,
        nodes: observed.nodes,
        occurrences: observed.occurrences,
        aliases: observed.aliases,
        components: observed.components,
        contacts: observed.contacts,
        issues: observed.issues,
        planeOwnership,
        outcomes,
      });
      observe?.({
        phase: "event-chart-observation",
        interval,
        visitedIntervals,
        visitedComponents,
        charts: charts.length,
        patches: patches.length,
        unsupportedComponents,
      });
    }
    return AutoMovieRecoveryObservation.publishAtlasObservation({
      input,
      pending,
      boundaryOwner,
      fittedCharts,
      controls,
      patches,
      charts,
      privateLedger,
      representedFaces,
      encounteredFaces,
      failedSelectedComponents,
      sourceNormals,
      inventory,
      order,
      selection,
      visitedIntervalIds,
      visitedIntervals,
      visitedComponents,
      incrementUnsupported: (): void => {
        unsupportedComponents++;
      },
      unsupportedCount: (): number => unsupportedComponents,
      observe,
    });
  }

  /**
   * Measures ordered silhouette supports from resident calibrated RGB8 views.
   *
   * Supply one asserted fixed object, a named metric frame and unique view
   * identities. Each view needs its supplied finite horizontal camera and
   * exactly three bytes per pixel. A byte reference color and a threshold in
   * (0, 255] classify a pixel as foreground when any channel reaches the
   * threshold. Dimensions and all three budget counts are positive safe
   * integers.
   *
   * Complete observations own their rows in millimetres and camera data.
   * Clipped, holed or disconnected foreground, malformed admission, and
   * exhausted budgets return refusals with diagnostics. Cancellation is checked
   * before admission, between scans and before publication. A callback
   * exception returns failure. Measured support is conditional on supplied
   * calibration and segmentation.
   */
  export function observeImages(
    input: IAutoMovieRecoveryImageInput,
    options: IAutoMovieRecoveryOptions = {},
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryImageObservation> {
    return observeRecoveryImages(input, options);
  }

  /**
   * Fit one named, ordered millimetre polyline using its declared corners and
   * closure. Choose Bernstein or Hermite in the required options. Returns
   * `partial` with an admitted fit when sampled tolerance remains unresolved.
   * An empty name refuses; invalid fit inputs and callback exceptions fail.
   * Cancellation is checked before fitting and publication.
   */
  export function observePolyline<
    Format extends AutoMovieRecoveryCurveFormat,
  >(
    input: IAutoMoviePolylineFitInput,
    options: Pick<
      IAutoMovieRecoveryObservationOptions<Format>,
      "curveFormat" | "cancelled" | "onProgress"
    >,
  ): IAutoMovieRecoveryResult<
    AutoMovieRecoveryCurveData<IAutoMoviePolylineFit, Format>
  > {
    const operator: IAutoMovieRecoveryResult<never>["operator"] =
      "ordered-polyline-v1";
    const cancellation: IRecoveryCancellation = {
      probe: options.cancelled,
      requested: false,
      callback: false,
    };
    try {
      if (pollRecoveryCancellation(cancellation))
        return {
          operator,
          success: false,
          type: "cancelled",
          diagnostics: ["Cancelled before fitting"],
        };
      if (!input.name.trim())
        return {
          operator,
          success: false,
          type: "refused",
          diagnostics: [
            "A named ordered physical polyline, declared closure/corners and supported coefficient basis are required",
          ],
        };

      options.onProgress?.("polyline-fit", 0, 1);
      if (pollRecoveryCancellation(cancellation))
        return {
          operator,
          success: false,
          type: "cancelled",
          diagnostics: ["Cancelled before fitting"],
        };
      const fit: IAutoMoviePolylineFit = AutoMovieRecoveryBezierFit.fit(input);
      const value: AutoMovieRecoveryCurveData<IAutoMoviePolylineFit, Format> =
        AutoMovieRecoveryCurveConversion.convertBundle(
          fit,
          options.curveFormat,
        );
      if (pollRecoveryCancellation(cancellation))
        return {
          operator,
          success: false,
          type: "cancelled",
          diagnostics: ["Cancelled before coefficient return"],
        };
      options.onProgress?.("polyline-fit", 1, 1);
      if (pollRecoveryCancellation(cancellation))
        return {
          operator,
          success: false,
          type: "cancelled",
          diagnostics: ["Cancelled before coefficient return"],
        };
      return {
        operator,
        success: true,
        type: fit.toleranceMet ? "complete" : "partial",
        value,
        diagnostics: fit.toleranceMet
          ? []
          : ["The requested finite-polyline tolerance remains unresolved"],
      };
    } catch (error) {
      return {
        operator,
        success: false,
        type: cancellation.requested ? "cancelled" : "failed",
        diagnostics: [error instanceof Error ? error.message : String(error)],
      };
    }
  }

  /**
   * Cut the requested distinct physical planes through registered millimetre
   * triangles. Results retain requested plane order, the normalized physical
   * frame and curves in the requested basis. Explicit terminal observations can
   * append probe cuts. Optional lineage and slab callbacks receive source
   * evidence. Open contacts, local failures and unsupported terminal or slab
   * evidence produce `partial`. Admission, execution and cancellation failures
   * publish diagnostics without sections.
   */
  export function observeSections<
    Format extends AutoMovieRecoveryCurveFormat,
  >(
    input: IAutoMovieRecoverySectionsInput,
    options: Pick<
      IAutoMovieRecoveryObservationOptions<Format>,
      | "curveFormat"
      | "cancelled"
      | "onProgress"
      | "onSourceLineage"
      | "onSourceSlab"
    >,
  ): IAutoMovieRecoveryResult<
    AutoMovieRecoveryCurveData<IAutoMovieRecoverySections, Format>
  > {
    const operator: IAutoMovieRecoveryResult<never>["operator"] =
      "physical-sections-v1";
    const cancellation: IRecoveryCancellation = {
      probe: options.cancelled,
      requested: false,
      callback: false,
    };
    try {
      if (pollRecoveryCancellation(cancellation))
        return {
          operator,
          success: false,
          type: "cancelled",
          diagnostics: ["Cancelled before section observation"],
        };
      if (
        input.coordinatesMm.length === 0 ||
        new Set(input.coordinatesMm).size !== input.coordinatesMm.length ||
        input.verticesMm.length === 0 ||
        input.triangles.length === 0 ||
        !Array.from(input.triangles).every((t: number[]): boolean =>
          [0, 1, 2].every(
            (i: number): boolean => t[i]! >= 0 && t[i]! < input.verticesMm.length,
          ),
        ) ||
        input.toleranceMm <= 0 ||
        input.maxSpans < 1 ||
        input.cornerDegrees <= 0 ||
        input.cornerDegrees >= 180 ||
        (input.terminalSeeds !== undefined &&
          !Array.from(input.terminalSeeds).every(
            (seed: IAutoMovieRecoveryTerminalSeed): boolean =>
              input.coordinatesMm.includes(seed.coordinateMm) &&
              seed.loopIndex >= 0,
          )) ||
        (input.slabPairs !== undefined &&
          !Array.from(input.slabPairs).every(
            (pair: IAutoMovieRecoverySlabPair): boolean =>
              pair.beforeMm < pair.afterMm &&
              input.coordinatesMm.includes(pair.beforeMm) &&
              input.coordinatesMm.includes(pair.afterMm),
          ))
      )
        return {
          operator,
          success: false,
          type: "refused",
          diagnostics: [
            "Named distinct plane coordinates, registered triangles, physical frame, supported basis and valid fit policy are required",
          ],
        };

      const frame: IAutoMoviePlaneFrame = AutoMovieRecoveryGeometry.planeFrame(
        [0, 0, 0],
        input.axis,
        input.reference,
      );
      if (
        ![frame.n, frame.u, frame.v].every(
          (axis: [number, number, number]): boolean => Math.hypot(...axis) > 0,
        )
      )
        throw new Error("Section frame has no nonzero axis");
      options.onProgress?.("fixed-sections", 0, input.coordinatesMm.length);
      if (pollRecoveryCancellation(cancellation))
        throw new Error("Section observation cancelled");
      const prepared: IAutoMovieRecoveryMeshIncidencePreparation.IResult =
        AutoMovieRecoveryShape.prepareMeshIncidence(input, input.verticesMm);
      const heights: number[] = input.verticesMm.map(
        (p: [number, number, number]): number =>
          p[0] * frame.n[0] + p[1] * frame.n[1] + p[2] * frame.n[2],
      );
      const index: IAutoMovieRecoveryScalarIndex.ICreateResult =
        AutoMovieRecoveryScalarIndex.create(input.triangles, heights);
      const slice: (
        plane: IAutoMoviePlaneFrame,
        level: number,
        candidates?: readonly number[],
        select?: (triangle: number) => boolean,
      ) => IAutoMovieMeshPlaneContour[] = prepareCutExact(
        prepared.mesh,
        heights,
        input.includeExactSourceLineage === true ||
          (input.slabPairs?.length ?? 0) > 0,
      );
      const orientation: (
        plane: IAutoMoviePlaneFrame,
        polyline: IAutoMovieMeshPlaneContour,
      ) => number = AutoMovieRecoveryGeometry.sourceOrientation(
        prepared.mesh,
        input.sourceOrientationSign,
      );
      const sections: IAutoMovieRecoverySections["sections"] = [];
      const reports: IAutoMovieRecoverySections["reports"] = [];
      const seedObservations: IAutoMovieRecoverySourceTerminalsObservation.IInput["seeds"][number][] =
        [];
      const publications: IAutoMovieRecoverySourceLineage[] = [];
      let observations: number = 0,
        spans: number = 0;
      const coordinates: number[] = [...input.coordinatesMm];
      let terminals: IAutoMovieRecoverySourceTerminal[] | undefined;
      for (
        let planeIndex: number = 0;
        planeIndex < coordinates.length;
        planeIndex++
      ) {
        const coordinateMm: number = coordinates[planeIndex]!;
        if (pollRecoveryCancellation(cancellation))
          throw new Error("Section observation cancelled");
        const plane: IAutoMoviePlaneFrame = {
          ...frame,
          origin: [
            frame.n[0] * coordinateMm,
            frame.n[1] * coordinateMm,
            frame.n[2] * coordinateMm,
          ],
        };
        const observed: IAutoMovieRecoverySectionObservation.IResult =
          AutoMovieRecoveryShape.observeSection({
            coordinateMm,
            plane,
            contours: slice(plane, coordinateMm, index.cut(coordinateMm)),
            faceEdges: prepared.faceEdges,
            vertexFaces: prepared.vertexFaces,
            orientation,
            policy: input,
            name: input.name,
            onSourceLineage:
              options.onSourceLineage === undefined &&
              input.slabPairs === undefined
                ? undefined
                : (record: IAutoMovieRecoverySourceLineage): void => {
                    if (pollRecoveryCancellation(cancellation))
                      throw new Error("Section observation cancelled");
                    if (input.slabPairs !== undefined)
                      publications.push({
                        ...record,
                        sourceTriangleIds: [...record.sourceTriangleIds],
                        ...(record.exactSourceTriangleIds === undefined
                          ? {}
                          : {
                              exactSourceTriangleIds: [
                                ...record.exactSourceTriangleIds,
                              ],
                            }),
                        publication: { ...record.publication },
                      });
                    options.onSourceLineage?.(record);
                    if (pollRecoveryCancellation(cancellation))
                      throw new Error("Section observation cancelled");
                  },
          });
        sections.push(observed.section);
        reports.push(observed.report);
        observations += observed.observations;
        spans += observed.spans;
        for (const seed of input.terminalSeeds ?? [])
          if (seed.coordinateMm === coordinateMm) {
            const loop: (typeof observed.section.loops)[number] | undefined =
              observed.section.loops[seed.loopIndex];
            if (!loop)
              throw new Error(
                "Terminal seed refers to no published closed source loop",
              );
            seedObservations.push({
              coordinateMm,
              loopIndex: seed.loopIndex,
              curveName: loop.curve.name,
              faces: observed.faces[seed.loopIndex]!,
            });
          }
        options.onProgress?.(
          "fixed-sections",
          sections.length,
          coordinates.length,
        );
        if (
          input.terminalSeeds !== undefined &&
          planeIndex === input.coordinatesMm.length - 1
        ) {
          terminals = AutoMovieRecoveryShape.observeSourceTerminals({
            prepared,
            heights,
            axis: frame.n,
            seeds: seedObservations,
            checkpoint: (): void => {
              if (pollRecoveryCancellation(cancellation))
                throw new Error("Terminal observation cancelled");
            },
          });
          const present: Set<number> = new Set(coordinates);
          const extra: number[] = [];
          for (const terminal of terminals)
            for (const coordinate of terminal.coordinatesMm)
              if (!present.has(coordinate)) {
                present.add(coordinate);
                extra.push(coordinate);
              }
          extra.sort((a: number, b: number): number => a - b);
          coordinates.push(...extra);
        }
      }
      let slabPartial: boolean = false;
      if (input.slabPairs !== undefined) {
        AutoMovieRecoveryShape.observeSourceSlabs({
          prepared,
          heights,
          axis: frame.n,
          exactCoordinateAliases: input.exactCoordinateAliases,
          index,
          pairs: input.slabPairs,
          sectionCoordinatesMm: coordinates,
          publications,
          checkpoint: (): void => {
            if (pollRecoveryCancellation(cancellation))
              throw new Error("Source slab observation cancelled");
          },
          observe: (slab: IAutoMovieRecoverySlabObservation): void => {
            if (pollRecoveryCancellation(cancellation))
              throw new Error("Source slab observation cancelled");
            slabPartial ||=
              slab.issues.length > 0 ||
              slab.events.some(
                (event: (typeof slab.events)[number]): boolean =>
                  !event.qualified,
              ) ||
              slab.ports.some(
                (port: (typeof slab.ports)[number]): boolean =>
                  port.status === "missing" || port.status === "ambiguous",
              ) ||
              slab.components.some(
                (component: (typeof slab.components)[number]): boolean =>
                  !component.topology.manifold ||
                  component.topology.orientable !== true,
              );
            options.onSourceSlab?.(slab);
            if (pollRecoveryCancellation(cancellation))
              throw new Error("Source slab observation cancelled");
          },
        });
      }
      if (pollRecoveryCancellation(cancellation))
        throw new Error("Section observation cancelled");
      const partial: boolean =
        slabPartial ||
        reports.some(
          (report: IAutoMovieRecoverySections["reports"][number]): boolean =>
            report.open.length > 0 ||
            report.isolatedContactsMm.length > 0 ||
            report.diagnostics.length > 0,
        ) ||
        (terminals?.some(
          (terminal: IAutoMovieRecoverySourceTerminal): boolean =>
            !terminal.singleTipQualified,
        ) ??
          false);
      const value: IAutoMovieRecoverySections = {
        name: input.name,
        axis: [...input.axis],
        reference: [...input.reference],
        frame: {
          originMm: [...frame.origin],
          n: [...frame.n],
          u: [...frame.u],
          v: [...frame.v],
        },
        sections,
        reports,
        policy: {
          toleranceMm: input.toleranceMm,
          maxSpans: input.maxSpans,
          exactCoordinateAliases: input.exactCoordinateAliases,
          sourceOrientationSign: input.sourceOrientationSign,
          cornerDegrees: input.cornerDegrees,
        },
        summary: { sections: sections.length, observations, spans },
        ...(terminals === undefined ? {} : { terminals }),
      };
      return {
        operator,
        success: true,
        type: partial ? "partial" : "complete",
        value: AutoMovieRecoveryCurveConversion.convertBundle(value, options.curveFormat),
        diagnostics: [
          "Selected plane observations only; no intervening topology, source surface fidelity or anatomical correspondence is established",
          ...reports.flatMap(
            (report: IAutoMovieRecoverySections["reports"][number]): string[] =>
              report.diagnostics,
          ),
          ...(terminals?.flatMap(
            (terminal: IAutoMovieRecoverySourceTerminal): string[] =>
              terminal.diagnostics,
          ) ?? []),
        ],
      };
    } catch (error: unknown) {
      return {
        operator,
        success: false,
        type: cancellation.requested ? "cancelled" : "failed",
        diagnostics: [error instanceof Error ? error.message : String(error)],
      };
    }
  }

  /**
   * Observe explicitly requested slabs between saved sections of one registered
   * millimetre source. Supply source and selection identities, a matching
   * physical frame and original section addresses. Saved publication
   * associations bind by exact raw cut ordinal and closure. Unqualified
   * coverage returns `partial`; invalid requests, observer failure or
   * cancellation publish diagnostics without slab results.
   */
  export function observeSlabs(
    input: IAutoMovieRecoverySlabsInput,
    options: Pick<
      IAutoMovieRecoveryOptions,
      "cancelled" | "onProgress" | "onSourceSlab"
    > = {},
  ): IAutoMovieRecoveryResult<IAutoMovieRecoverySlabs> {
    return observeRecoverySlabs(input, options);
  }

  /**
   * Borrow an already evaluated triangle mesh with its declared applied
   * registration and observation policy. The complete result refers to the
   * supplied input and geometry arrays. Load, transform and verify the asset
   * before calling.
   */
  export function prepareInput(
    input: IAutoMovieRecoveryRegisteredInput,
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryPreparedInput> {
    const operator: IAutoMovieRecoveryResult<never>["operator"] =
      "registered-triangles-v1";
    const registration: IAutoMovieRecoveryRegistration = input.registration;
    return {
      operator,
      success: true,
      type: "complete",
      value: {
        observation: {
          ...input.policy,
          verticesMm: input.verticesMm,
          triangles: input.triangles,
        },
        registration,
      },
      diagnostics: registration.uncertainty.slice(),
    };
  }

  /**
   * Refit selected failed raw contours against their saved section addresses,
   * using the original registered millimetre source and explicitly selected
   * patch budgets. Choose the output basis for the new fits. The result
   * preserves external original-artifact references and gives new patch indices
   * only for successful targets. Check `partial` for failed targets or
   * unqualified patch tolerance. Invalid bindings, observer errors and
   * cancellation publish diagnostics without a patch.
   */
  export function resumeContours<
    Format extends AutoMovieRecoveryCurveFormat,
  >(
    input: IAutoMovieRecoveryContourResumeInput,
    options: Pick<
      IAutoMovieRecoveryObservationOptions<Format>,
      "curveFormat" | "cancelled" | "onProgress"
    >,
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryContourResume<Format>> {
    const operator: IAutoMovieRecoveryResult<never>["operator"] =
      "contour-resume-v1";
    const cancellation: IRecoveryCancellation = {
      probe: options.cancelled,
      requested: false,
      callback: false,
    };
    try {
      if (pollRecoveryCancellation(cancellation))
        return {
          operator,
          success: false,
          type: "cancelled",
          diagnostics: ["Cancelled before contour resume"],
        };

      function checkpoint(): void {
        if (pollRecoveryCancellation(cancellation))
          throw new Error("Contour resume cancelled");
      }
      function progress(phase: string, done: number, total: number): void {
        checkpoint();
        options.onProgress?.(phase, done, total);
        checkpoint();
      }
      const frame: IAutoMoviePlaneFrame = AutoMovieRecoveryGeometry.planeFrame(
        [0, 0, 0],
        input.axis,
        input.reference,
      );
      if (
        ![frame.n, frame.u, frame.v].every(
          (axis: [number, number, number]): boolean => Math.hypot(...axis) > 0,
        )
      )
        return {
          operator,
          success: false,
          type: "refused",
          diagnostics: ["Contour resume frame is unresolved"],
        };
      const physicalFrame: IAutoMovieRecoveryContourResume["frame"] = {
        originMm: [...frame.origin],
        n: [...frame.n],
        u: [...frame.u],
        v: [...frame.v],
      };
      for (const saved of input.savedSections)
        if (
          saved.sourceIdentity !== input.sourceIdentity ||
          saved.sourceSelectionIdentity !== input.sourceSelectionIdentity ||
          saved.exactCoordinateAliases !== input.exactCoordinateAliases ||
          !sameFrame(saved.frame, physicalFrame)
        )
          return {
            operator,
            success: false,
            type: "refused",
            diagnostics: [
              `Saved section ${saved.coordinateMm} has a different caller source, selection, exact-alias policy or physical frame`,
            ],
          };
      progress("contour-resume-cuts", 0, input.savedSections.length);
      const prepared: IAutoMovieRecoveryMeshIncidencePreparation.IResult =
        AutoMovieRecoveryShape.prepareMeshIncidence(input, input.verticesMm);
      const heights: number[] = input.verticesMm.map(
        (point: [number, number, number]): number =>
          point[0] * frame.n[0] + point[1] * frame.n[1] + point[2] * frame.n[2],
      );
      const index: IAutoMovieRecoveryScalarIndex.ICreateResult =
        AutoMovieRecoveryScalarIndex.create(input.triangles, heights);
      const cut: (
        plane: IAutoMoviePlaneFrame,
        level: number,
        candidates?: readonly number[],
        select?: (triangle: number) => boolean,
      ) => IAutoMovieMeshPlaneContour[] = prepareCutExact(
        prepared.mesh,
        heights,
        true,
      );
      const cuts: Map<number, IAutoMovieMeshPlaneContour[]> = new Map();
      const sections: IAutoMovieRecoveryContourResume["sections"] = [];
      for (const [sectionIndex, saved] of input.savedSections.entries()) {
        checkpoint();
        const origin: [number, number, number] = [
          frame.n[0] * saved.coordinateMm,
          frame.n[1] * saved.coordinateMm,
          frame.n[2] * saved.coordinateMm,
        ];
        const contours: IAutoMovieMeshPlaneContour[] = cut(
          { ...frame, origin },
          saved.coordinateMm,
          index.cut(saved.coordinateMm),
        );
        const bound: IAutoMovieRecoverySavedSectionCutsBinding.IResult =
          AutoMovieRecoveryShape.bindSavedSectionCuts({
            saved,
            contours,
            prepared,
            checkpoint,
          });
        if (!bound.success)
          return {
            operator,
            success: false,
            type: "refused",
            diagnostics: [bound.diagnostic],
          };
        cuts.set(saved.coordinateMm, contours);
        sections.push(bound.value);
        progress(
          "contour-resume-cuts",
          sectionIndex + 1,
          input.savedSections.length,
        );
      }
      const sectionMap: Map<number, (typeof sections)[number]> = new Map(
        sections.map(
          (section: (typeof sections)[number]): [number, typeof section] => [
            section.coordinateMm,
            section,
          ],
        ),
      );
      const policies: Map<string, IAutoMovieRecoveryContourResumePolicy> =
        new Map(
          input.fitPolicies.map(
            (
              policy: IAutoMovieRecoveryContourResumePolicy,
            ): [string, IAutoMovieRecoveryContourResumePolicy] => [
              policy.observationIdentity,
              policy,
            ],
          ),
        );
      const targets: IAutoMovieRecoveryContourResume["targets"] = [];
      const selected: Set<string> = new Set();
      const usedPolicies: Set<string> = new Set();
      for (const request of input.targets) {
        const section: (typeof sections)[number] | undefined = sectionMap.get(
          request.coordinateMm,
        );
        const lineage:
          | (typeof sections)[number]["sourceLineage"][number]
          | undefined = section?.sourceLineage[request.contourIndex];
        if (
          !section ||
          !lineage ||
          lineage.publication.success ||
          lineage.publication.type !== "failed"
        )
          return {
            operator,
            success: false,
            type: "refused",
            diagnostics: [
              `Target ${request.coordinateMm}/${request.contourIndex} is not an original failed raw contour`,
            ],
          };
        const policy: IAutoMovieRecoveryContourResumePolicy | undefined =
          policies.get(section.observationIdentity);
        if (!policy)
          return {
            operator,
            success: false,
            type: "refused",
            diagnostics: [
              `Target artifact ${section.observationIdentity} has no caller-bound actual original policy`,
            ],
          };
        const raw: IAutoMovieMeshPlaneContour = cuts.get(request.coordinateMm)![
          request.contourIndex
        ]!;
        const edges: number = raw.closed
          ? raw.pts.length
          : Math.max(0, raw.pts.length - 1);
        const faces: number = lineage.exactSourceTriangleIds!.length;
        const upper: number = 3 * faces;
        if (edges > upper)
          throw new Error(
            "Exact cut edge count exceeds its source-triangle emission bound",
          );
        targets.push({
          coordinateMm: request.coordinateMm,
          originalRawContourIndex: request.contourIndex,
          observationIdentity: section.observationIdentity,
          previousFailureDiagnostic: lineage.publication.diagnostic,
          originalPolicy: { ...policy },
          closed: raw.closed,
          actualObservationCount: raw.pts.length,
          actualRawEdgeCount: edges,
          exactSourceFaceCount: faces,
          plannedSpanUpperBound: upper,
          maxSpans: edges,
          outcome: {
            success: false,
            diagnostic: "Target has not been fitted",
            diagnostics: [],
          },
        });
        selected.add(address(request.coordinateMm, request.contourIndex));
        usedPolicies.add(policy.observationIdentity);
      }
      if (usedPolicies.size !== policies.size)
        return {
          operator,
          success: false,
          type: "refused",
          diagnostics: ["Unused original artifact policies are not admitted"],
        };
      const preservedOriginals: IAutoMovieRecoveryContourResume["preservedOriginals"] =
        sections.flatMap(
          (
            section: (typeof sections)[number],
          ): IAutoMovieRecoveryContourResume["preservedOriginals"] =>
            section.sourceLineage
              .filter(
                (record: (typeof section.sourceLineage)[number]): boolean =>
                  !selected.has(
                    address(section.coordinateMm, record.contourIndex),
                  ),
              )
              .map(
                (
                  record: (typeof section.sourceLineage)[number],
                ): IAutoMovieRecoveryContourResume["preservedOriginals"][number] => ({
                  coordinateMm: section.coordinateMm,
                  originalRawContourIndex: record.contourIndex,
                  observationIdentity: section.observationIdentity,
                  publication: { ...record.publication },
                }),
              ),
        );
      const fits: IAutoMovieRecoveryContourResume<Format>["fits"] = [];
      const orientations: Map<
        1 | -1,
        (
          plane: IAutoMoviePlaneFrame,
          polyline: IAutoMovieMeshPlaneContour,
        ) => number
      > = new Map();
      progress("contour-resume-fit", 0, targets.length);
      for (const [targetIndex, target] of targets.entries()) {
        checkpoint();
        const raw: IAutoMovieMeshPlaneContour = cuts.get(target.coordinateMm)![
          target.originalRawContourIndex
        ]!;
        if (raw.pts.length < (raw.closed ? 3 : 2)) {
          target.outcome = {
            success: false,
            diagnostic:
              "Failed raw contour is a degenerate contact; fitting is unsupported",
            diagnostics: [],
          };
        } else {
          const sign: 1 | -1 = target.originalPolicy.sourceOrientationSign;
          if (!orientations.has(sign))
            orientations.set(sign, AutoMovieRecoveryGeometry.sourceOrientation(prepared.mesh, sign));
          const observed: IAutoMovieRecoverySectionObservation.IResult =
            AutoMovieRecoveryShape.observeSection({
              coordinateMm: target.coordinateMm,
              plane: {
                ...frame,
                origin: [
                  frame.n[0] * target.coordinateMm,
                  frame.n[1] * target.coordinateMm,
                  frame.n[2] * target.coordinateMm,
                ],
              },
              contours: [raw],
              faceEdges: prepared.faceEdges,
              vertexFaces: prepared.vertexFaces,
              orientation: orientations.get(sign)!,
              policy: {
                toleranceMm: target.originalPolicy.toleranceMm,
                cornerDegrees: target.originalPolicy.cornerDegrees,
                maxSpans: target.maxSpans,
              },
              name: `${input.name}.patch.${targetIndex}.raw.${target.originalRawContourIndex}`,
            });
          checkpoint();
          const loop: (typeof observed.section.loops)[number] | undefined =
            observed.section.loops[0];
          const quality: (typeof observed.report.fits)[number] | undefined =
            observed.report.fits[0];
          const fitted: IAutoMoviePolylineFit | undefined =
            loop && quality
              ? { curve: loop.curve, ...quality }
              : observed.report.open[0];
          if (fitted) {
            const patchCurveIndex: number = fits.length;
            fits.push(
              AutoMovieRecoveryCurveConversion.convertBundle(
                fitted,
                options.curveFormat,
              ),
            );
            target.outcome = {
              success: true,
              patchCurveIndex,
              ...(loop ? { winding: loop.winding } : {}),
              diagnostics: [...observed.report.diagnostics],
            };
          } else
            target.outcome = {
              success: false,
              diagnostic:
                observed.report.diagnostics.join("; ") ||
                "Failed raw contour produced no fitted curve",
              diagnostics: [...observed.report.diagnostics],
            };
        }
        progress("contour-resume-fit", targetIndex + 1, targets.length);
      }
      checkpoint();
      const partial: boolean = targets.some(
        (target: (typeof targets)[number]): boolean =>
          !target.outcome.success ||
          !fits[target.outcome.patchCurveIndex]!.toleranceMet,
      );
      return {
        operator,
        success: true,
        type: partial ? "partial" : "complete",
        value: {
          name: input.name,
          sourceIdentity: input.sourceIdentity,
          sourceSelectionIdentity: input.sourceSelectionIdentity,
          axis: [...input.axis],
          reference: [...input.reference],
          frame: physicalFrame,
          bindingAuthority: "raw-cut-addresses-and-closure-only",
          callerBindingRequired: true,
          originalCurveCoefficientsRead: false,
          sections,
          preservedOriginals,
          fits,
          targets,
        },
        diagnostics: [
          "Caller source/selection/artifact identities were compared, not hashed; actual original policies remain caller-attested",
          "Original publication indices remain in original artifacts; patchCurveIndex addresses only the new fits array",
          "Only failed targets were fitted; original coefficient degrees, rational weights, actual phase widths, units and directions remain untouched external byte references",
          "Complete qualifies requested patch tolerance only; normal curve correctness, material correspondence, smooth surface error and transverse jets are not inferred",
        ],
      };
    } catch (failure: unknown) {
      return {
        operator,
        success: false,
        type: cancellation.requested ? "cancelled" : "failed",
        diagnostics: [
          failure instanceof Error ? failure.message : String(failure),
        ],
      };
    }
  }

  /**
   * Transport the phase of a closed observed contour through at least three
   * uniquely ordered persistent anchors. Supply finite millimetre points,
   * unitless periodic phase and the `ordinary-ordered` relation. Omitted
   * incoming phase uses normalized observed arclength. A conflict or unresolved
   * seam returns diagnostics and leaves the caller's path intact. Malformed
   * chart structure throws.
   */
  export function transportChart(
    previous: IAutoMovieRecoveryObservationChartSeed,
    current: IAutoMovieRecoveryObservationChart,
    relation: string,
  ): IAutoMovieRecoveryObservationTransport {
    function refuse(
      reason: string,
    ): IAutoMovieRecoveryObservationTransportRefused {
      return {
        success: false,
        diagnostics: [reason],
        originalPathRetainedByCaller: true,
      };
    }
    function sub(
      a: Readonly<AutoMovieVector3Tuple>,
      b: Readonly<AutoMovieVector3Tuple>,
    ): Readonly<AutoMovieVector3Tuple> {
      return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    }
    function norm(a: Readonly<AutoMovieVector3Tuple>): number {
      return Math.hypot(...a);
    }
    function unit(
      a: Readonly<AutoMovieVector3Tuple>,
    ): Readonly<AutoMovieVector3Tuple> {
      const size: number = norm(a);
      if (size <= 0) throw new Error("Unresolved observed tangent");
      return [a[0] / size, a[1] / size, a[2] / size];
    }
    function negate(
      a: Readonly<AutoMovieVector3Tuple>,
    ): Readonly<AutoMovieVector3Tuple> {
      return [-a[0], -a[1], -a[2]];
    }
    function mix(
      a: Readonly<AutoMovieVector3Tuple>,
      b: Readonly<AutoMovieVector3Tuple>,
      t: number,
    ): Readonly<AutoMovieVector3Tuple> {
      return [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
        a[2] + (b[2] - a[2]) * t,
      ];
    }
    if (relation !== "ordinary-ordered")
      return refuse(
        "This transport requires an observed ordinary ordered relation; it does not infer event attachments",
      );
    const np: number = previous.pointsMm.length,
      n: number = current.pointsMm.length;
    if (
      np < 3 ||
      n < 3 ||
      previous.anchorIds.length !== np ||
      current.anchorIds.length !== n
    )
      throw new Error("Malformed closed observation chart");
    for (const index of [...current.corners, ...current.schedule])
      if (index < 0 || index >= n)
        throw new Error(
          "Feature and schedule addresses must name current observations",
        );
    let previousPhase: readonly number[] | undefined = previous.phase;
    if (!previousPhase) {
      const cumulative: number[] = [0];
      for (let i: number = 0; i < np; i++)
        cumulative.push(
          cumulative.at(-1)! +
            norm(sub(previous.pointsMm[(i + 1) % np]!, previous.pointsMm[i]!)),
        );
      const length: number = cumulative.at(-1)!;
      if (length <= 0)
        return refuse("The seed observed cycle has no physical length");
      const normalized: number[] = cumulative.map(
        (value: number): number => value / length,
      );
      normalized[np] = 1;
      previousPhase = normalized;
    }
    if (
      previousPhase.length !== np + 1 ||
      previousPhase[0] !== 0 ||
      previousPhase.at(-1) !== 1 ||
      previousPhase.some(
        (u: number, i: number): boolean => i > 0 && u <= previousPhase![i - 1]!,
      )
    )
      return refuse(
        "The incoming canonical chart overflows, periodic and strictly increasing",
      );
    function unique(ids: readonly (string | null)[]): Map<string, number> {
      const map: Map<string, number> = new Map();
      ids.forEach((id: string | null, i: number): void => {
        if (id !== null) map.set(id, map.has(id) ? -1 : i);
      });
      return map;
    }
    const pm: Map<string, number> = unique(previous.anchorIds),
      cm: Map<string, number> = unique(current.anchorIds);
    const anchors: IAutoMovieRecoveryObservationAnchor[] = [...pm]
      .filter(
        ([id, i]: [string, number]): boolean => i >= 0 && (cm.get(id) ?? -1) >= 0,
      )
      .map(
        ([id, i]: [string, number]): IAutoMovieRecoveryObservationAnchor => ({
          id,
          previousIndex: i,
          phase: previousPhase![i]!,
          currentIndex: cm.get(id)!,
        }),
      )
      .sort(
        (
          a: IAutoMovieRecoveryObservationAnchor,
          b: IAutoMovieRecoveryObservationAnchor,
        ): number => a.phase - b.phase,
      );
    if (anchors.length < 3)
      return refuse(
        "At least three uniquely ordered persistent anchors are required for this ordinary transport",
      );
    const ids: string[] = anchors.map(
      (anchor: IAutoMovieRecoveryObservationAnchor): string => anchor.id,
    ),
      selected: Set<string> = new Set(ids),
      start: number = anchors[0]!.currentIndex;
    function ordered(direction: 1 | -1): string[] {
      return Array.from(
        { length: n },
        (_: unknown, j: number): string | null =>
          current.anchorIds[(start + direction * j + n) % n]!,
      ).filter(
        (id: string | null): id is string => id !== null && selected.has(id),
      );
    }
    let direction: 1 | -1 = 1;
    if (!ordered(1).every((id: string, i: number): boolean => id === ids[i])) {
      direction = -1;
      if (!ordered(-1).every((id: string, i: number): boolean => id === ids[i]))
        return refuse(
          "Persistent anchor order conflicts; no coordinate matching resolves it",
        );
    }
    const indices: number[] = Array.from(
      { length: n },
      (_: unknown, j: number): number => (start + direction * j + n) % n,
    );
    const slots: Map<number, number> = new Map(
      indices.map((index: number, i: number): [number, number] => [index, i]),
    );
    const points: Readonly<AutoMovieVector3Tuple>[] = indices.map(
      (i: number): Readonly<AutoMovieVector3Tuple> => current.pointsMm[i]!,
    ),
      cumulative: number[] = [0];
    for (let i: number = 0; i < n; i++) {
      const distance: number = norm(sub(points[(i + 1) % n]!, points[i]!)),
        sum: number = cumulative.at(-1)! + distance;
      if (distance <= 0 || sum <= cumulative.at(-1)!)
        return refuse(
          "Current observed edges overflow and representably increasing",
        );
      cumulative.push(sum);
    }
    const anchorIndices: number[] = anchors.map(
      (anchor: IAutoMovieRecoveryObservationAnchor): number =>
        slots.get(anchor.currentIndex)!,
    );
    const unwrapped: number[] = Array.from(
      { length: n + 1 },
      (): number => Number.NaN,
    );
    unwrapped[n] = anchors[0]!.phase + 1;
    for (let j: number = 0; j < anchors.length; j++) {
      const a: number = anchorIndices[j]!,
        b: number = j + 1 < anchors.length ? anchorIndices[j + 1]! : n;
      const u: number = anchors[j]!.phase,
        v: number =
          j + 1 < anchors.length
            ? anchors[j + 1]!.phase
            : anchors[0]!.phase + 1;
      const denominator: number = cumulative[b]! - cumulative[a]!;
      for (let i: number = a; i < b; i++)
        unwrapped[i] =
          i === a
            ? u
            : u + ((v - u) * (cumulative[i]! - cumulative[a]!)) / denominator;
    }
    if (
      unwrapped.some(
        (u: number, i: number): boolean => i > 0 && u <= unwrapped[i - 1]!,
      )
    )
      return refuse(
        "Transport collapses a phase interval in binary64; original geometry is retained",
      );
    const cornerSet: Set<number> = new Set(current.corners),
      scheduleSet: Set<number> = new Set(current.schedule);
    const entries: IAutoMovieRecoveryObservationEntry[] = indices.map(
      (sourceIndex: number, i: number): IAutoMovieRecoveryObservationEntry => {
        const p: Readonly<AutoMovieVector3Tuple> = points[i]!,
          left: Readonly<AutoMovieVector3Tuple> = sub(
            p,
            points[(i + n - 1) % n]!,
          ),
          right: Readonly<AutoMovieVector3Tuple> = sub(points[(i + 1) % n]!, p);
        const corner: boolean = cornerSet.has(sourceIndex),
          tangent: Readonly<AutoMovieVector3Tuple> | null = corner
            ? null
            : unit(sub(points[(i + 1) % n]!, points[(i + n - 1) % n]!));
        return {
          phase: unwrapped[i]! >= 1 ? unwrapped[i]! - 1 : unwrapped[i]!,
          point: p,
          anchorId: current.anchorIds[sourceIndex]!,
          corner,
          schedule: scheduleSet.has(sourceIndex),
          tangents: {
            out: corner ? unit(right) : tangent!,
            incoming: negate(corner ? unit(left) : tangent!),
          },
          provenance: { kind: "observed-point", sourceIndex },
        };
      },
    );
    let virtualSeam: boolean = false;
    if (
      !entries.some(
        (entry: IAutoMovieRecoveryObservationEntry): boolean => entry.phase === 0,
      )
    ) {
      let i: number = 0;
      while (i < n && unwrapped[i + 1]! < 1) i++;
      if (i >= n || unwrapped[i]! >= 1 || unwrapped[i + 1]! <= 1)
        return refuse("Canonical seam has no representable source-edge inverse");
      const t: number = (1 - unwrapped[i]!) / (unwrapped[i + 1]! - unwrapped[i]!);
      if (t <= 0 || t >= 1)
        return refuse(
          "The inferred seam inverse collapses onto an endpoint in finite arithmetic",
        );
      const tangent: Readonly<AutoMovieVector3Tuple> = unit(
        sub(points[(i + 1) % n]!, points[i]!),
      );
      entries.push({
        phase: 0,
        point: mix(points[i]!, points[(i + 1) % n]!, t),
        anchorId: null,
        corner: false,
        schedule: true,
        tangents: { out: tangent, incoming: negate(tangent) },
        provenance: {
          kind: "observed-PL-interior",
          sourceEdge: [indices[i]!, indices[(i + 1) % n]!],
          fraction: t,
        },
      });
      virtualSeam = true;
    }
    entries.sort(
      (
        a: IAutoMovieRecoveryObservationEntry,
        b: IAutoMovieRecoveryObservationEntry,
      ): number => a.phase - b.phase,
    );
    if (
      entries.some(
        (entry: IAutoMovieRecoveryObservationEntry, i: number): boolean =>
          entry.phase < 0 ||
          entry.phase >= 1 ||
          (i > 0 && entry.phase <= entries[i - 1]!.phase),
      )
    )
      return refuse(
        "Transported cyclic requests are not distinct; no epsilon merge is performed",
      );
    const phase: number[] = entries.map(
      (entry: IAutoMovieRecoveryObservationEntry): number => entry.phase,
    );
    phase.push(1);
    return {
      success: true,
      row: {
        name: current.name,
        pointsMm: entries.map(
          (
            entry: IAutoMovieRecoveryObservationEntry,
          ): Readonly<AutoMovieVector3Tuple> => [...entry.point],
        ),
        anchorIds: entries.map(
          (entry: IAutoMovieRecoveryObservationEntry): string | null =>
            entry.anchorId,
        ),
        corners: entries.flatMap(
          (entry: IAutoMovieRecoveryObservationEntry, i: number): number[] =>
            entry.corner ? [i] : [],
        ),
        schedule: [
          ...new Set([
            0,
            ...entries.flatMap(
              (entry: IAutoMovieRecoveryObservationEntry, i: number): number[] =>
                entry.schedule ? [i] : [],
            ),
          ]),
        ],
        tangents: entries.map(
          (
            entry: IAutoMovieRecoveryObservationEntry,
          ): IAutoMovieRecoveryObservationTangents => entry.tangents,
        ),
        phase,
      },
      persistentAnchors: anchors,
      direction,
      virtualSeam,
      provenance: entries.map(
        (
          entry: IAutoMovieRecoveryObservationEntry,
        ): IAutoMovieRecoveryObservationProvenance => entry.provenance,
      ),
      originalObservationCount: n,
      originalPointsRetained:
        entries.filter(
          (entry: IAutoMovieRecoveryObservationEntry): boolean =>
            entry.provenance.kind === "observed-point",
        ).length === n,
      materialCorrespondenceQualified: false,
      sourceGuideQualified: false,
    };
  }

  /**
   * Prepare the scalar frame and interval index for an immutable registered
   * millimetre mesh. Omit interval order to use source order. A supplied scalar
   * window selects intersecting saved intervals. Invalid levels, sweep axis or
   * observation and realization budgets throw before chart work.
   */
  export function prepareAtlasObservationSource(
    input: IAutoMovieRecoveryAtlasObservationInput,
  ): IAutoMovieRecoveryAtlasObservationSource.IResult {
    if (
      !input.topologyDomain ||
      input.maxIntervals < 1 ||
      input.maxCharts < 1 ||
      input.levelsMm.length < 2 ||
      input.levelsMm.some(
        (level: number, i: number): boolean =>
          i > 0 && level <= input.levelsMm[i - 1]!,
      )
    )
      throw new Error(
        "Increasing automatic levels and positive observation budgets are required",
      );
    if (
      ![
        input.maxSpans,
        input.maxPatchesPerChart,
        input.maxIterations,
        input.tessellation.maxCells,
      ].every((value: number): boolean => value > 0) ||
      input.tessellation.maxVertices < 3 ||
      input.toleranceMm <= 0 ||
      input.tessellation.toleranceMm * 0.001 <= 0
    )
      throw new Error(
        "Positive fit and realization budgets are required before source observation",
      );
    const order: readonly number[] =
      input.intervalOrder ??
      Array.from(
        { length: input.levelsMm.length - 1 },
        (_: unknown, i: number): number => i,
      );
    const selection: IAutoMovieRecoveryScalarIntervalsSelection.IResult =
      AutoMovieRecoveryProfileFitting.selectScalarIntervals(
        input.levelsMm,
        order,
        input.scalarWindowMm,
      );
    const norm: number = Math.hypot(...input.axis);
    if (norm <= 0) throw new Error("A sweep direction is required");
    const heights: number[] = input.verticesMm.map(
      (point: Readonly<AutoMovieVector3Tuple>): number =>
        point.reduce(
          (sum: number, x: number, k: number): number =>
            sum + (x * input.axis[k]!) / norm,
          0,
        ),
    );
    const canon: Int32Array = Int32Array.from(
      input.verticesMm,
      (_: Readonly<AutoMovieVector3Tuple>, i: number): number => i,
    ),
      aliases: Map<string, number> = new Map();
    if (input.exactCoordinateAliases)
      input.verticesMm.forEach(
        (point: Readonly<AutoMovieVector3Tuple>, i: number): void => {
          const key: string = point.join(":");
          if (aliases.has(key)) canon[i] = aliases.get(key)!;
          else aliases.set(key, i);
        },
      );
    const region: (
      query: IAutoMovieRecoveryEventRegion.IQuery,
    ) => IAutoMovieRecoveryEventRegion.IResult = AutoMovieRecoveryObservation.createEventRegion(
      {
        verticesMm: input.verticesMm,
        triangles: input.triangles,
        canon,
        heights,
        incidence: input.exactCoordinateAliases ? "canonical" : "raw",
      },
    );
    const index: IAutoMovieRecoveryScalarIndex.ICreateResult = AutoMovieRecoveryScalarIndex.create(
      input.triangles,
      heights,
    );

    return { order, selection, heights, region, index };
  }

  /**
   * Measure original source-edge dihedrals for one admitted observed component.
   * Supply the original oriented face normals and a threshold in degrees.
   * Return each qualifying physical edge with its two original face IDs and
   * angle. The component diagnostic receives unresolved normal arithmetic.
   */
  export function observeAtlasCreases(
    context: IAutoMovieRecoveryAtlasObservationCreases.IContext,
  ): IAutoMovieRecoveryAtlasObservationCreases.IResult {
    const {
      input,
      observed,
      component,
      sourceNormals,
      byRaw,
      mark,
      reason,
    }: {
      input: IAutoMovieRecoveryAtlasObservationInput;
      observed: IAutoMovieRecoveryEventRegion.IResult;
      component: IAutoMovieRecoverySourceComponent;
      sourceNormals: number[][];
      byRaw: Map<string, string>;
      mark: (value: string) => void;
      reason: string | null;
    } = context;
    const creaseFaces: number[] = [];
    const featureEdges: IRecoveryAtlasObservationCreasesFeatureEdge[] = [];
    if (!reason) {
      const byEdge: Map<string, (typeof observed.occurrences)[number]> =
        new Map();
      for (const occurrence of observed.occurrences)
        if (occurrence.component === component.id) {
          const previous: typeof occurrence | undefined = byEdge.get(
            occurrence.edge,
          );
          if (!previous) {
            byEdge.set(occurrence.edge, occurrence);
            continue;
          }
          const a: number[] = sourceNormals[previous.face]!,
            b: number[] = sourceNormals[occurrence.face]!,
            sign: number =
              observed.cells[previous.cell]!.orientationFlip ===
              observed.cells[occurrence.cell]!.orientationFlip
                ? 1
                : -1;
          const denominator: number = Math.hypot(...a) * Math.hypot(...b),
            cosine: number =
              (sign *
                a.reduce(
                  (sum: number, x: number, k: number): number => sum + x * b[k]!,
                  0,
                )) /
              denominator;
          // An overflowing length product leaves the cosine unresolved.
          // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
          if (denominator <= 0 || denominator === Infinity) {
            mark("source-crease-test-arithmetic-is-unresolved");
            continue;
          }
          const angleDegrees: number =
            (Math.acos(Math.max(-1, Math.min(1, cosine))) * 180) / Math.PI;
          if (angleDegrees >= input.cornerDegrees) {
            creaseFaces.push(previous.face, occurrence.face);
            featureEdges.push({
              from: byRaw.get(occurrence.from)!,
              to: byRaw.get(occurrence.to)!,
              sourceEdge: occurrence.edge,
              sourceFaces: [previous.face, occurrence.face],
              angleDegrees,
            });
          }
        }
    }

    return { creaseFaces, featureEdges };
  }

  /**
   * Register crease-prepared chart pieces against an observed component.
   * Inventory-only mode records candidate counts and leaves fitting pending.
   * Otherwise append each supported piece to the pending chart batch. Preserve
   * the source faces and reasons for unsupported pieces.
   */
  export function observeAtlasFeatures(
    context: IAutoMovieRecoveryAtlasObservationFeatures.IContext,
  ): void {
    const {
      input,
      name,
      positions,
      triangles,
      vertexIds,
      slots,
      component,
      interval,
      beforeMm,
      afterMm,
      pending,
      inventory,
      outcomes,
      triangleSourceFaces,
      featureEdges,
      failedSelectedComponents,
      incrementUnsupported,
    }: {
      input: IAutoMovieRecoveryAtlasObservationInput;
      name: string;
      positions: Readonly<AutoMovieVector3Tuple>[];
      triangles: [number, number, number][];
      vertexIds: string[];
      slots: Map<string, number>;
      component: IAutoMovieRecoverySourceComponent;
      interval: number;
      beforeMm: number;
      afterMm: number;
      pending: IAutoMovieRecoveryPendingChartObservation[];
      inventory: IAutoMovieRecoveryChartInventory[];
      outcomes: object[];
      triangleSourceFaces: number[];
      featureEdges: IAutoMovieRecoverySourceCrease[];
      failedSelectedComponents: Set<string>;
      incrementUnsupported: () => void;
    } = context;
    const prepared: IAutoMovieRecoveryFeatureChartPreparation.IResult =
      AutoMovieRecoveryObservation.prepareFeatureChart({
        name,
        verticesMm: positions,
        triangles,
        physicalKeys: vertexIds,
        occurrenceKeys: vertexIds.map(
          (key: string): string => `${name}.occurrence.${key}`,
        ),
        triangleSourceFaces,
        featureEdges: featureEdges.map(
          (
            edge: (typeof featureEdges)[number],
          ): IAutoMovieRecoveryFeatureChartPreparation.IInput["featureEdges"][number] => ({
            a: slots.get(edge.from)!,
            b: slots.get(edge.to)!,
            sourceEdge: edge.sourceEdge,
            sourceFaces: edge.sourceFaces,
            angleDegrees: edge.angleDegrees,
          }),
        ),
        cornerDegrees: input.cornerDegrees,
        maxCharts: input.inventoryOnly
          ? Number.MAX_SAFE_INTEGER
          : input.maxCharts - pending.length,
      });
    for (const failed of prepared.unsupported)
      outcomes.push({
        component: component.id,
        chart: null,
        proposedChart: failed.chart,
        sourceFaces: failed.sourceFaces,
        reason: `feature-preparation: ${failed.reason}`,
      });
    if (input.inventoryOnly) {
      for (const chart of prepared.charts)
        inventory.push({
          chart: chart.name,
          component: name,
          vertices: chart.verticesMm.length,
          triangles: chart.triangles.length,
          boundaryObservations: chart.sides.reduce(
            (sum: number, side: number[]): number => sum + side.length,
            0,
          ),
          feature: true,
        });
      outcomes.push({
        component: component.id,
        chart: null,
        sourceFaces: component.faces,
        reason: "inventory-only-feature-candidates-not-fitted",
        candidateCharts: prepared.charts.length,
        unsupportedFeatureCharts: prepared.unsupported.length,
      });
      return;
    }
    for (const chart of prepared.charts)
      pending.push({
        chart,
        interval,
        beforeMm,
        afterMm,
        component: component.id,
        sourceFaces: chart.sourceFaces,
        sourceChart: "feature-cut-four-arc-collar",
        diskConstruction: {
          featureEdges: featureEdges.length,
          featureArcs: prepared.featureArcs,
          featureMidpointDisplacementUpperMm:
            prepared.observationDisplacementUpperMm,
          residualReference:
            "current-private-PL-correspondences; not original-source closest distance",
          originalSourceContinuousDistanceBoundMm: null,
          diagnostics: prepared.diagnostics,
        },
        externalBoundaryAuthorityQualified: false,
        outcomes,
      });
    if (prepared.unsupported.length || !prepared.charts.length) {
      incrementUnsupported();
      failedSelectedComponents.add(`${interval}:${component.id}`);
    }
    return;
  }

  /**
   * Prepare the selected ordinary annulus, four-sided source chart or general
   * disk for a later common boundary-network pass. Keep registered millimetre
   * positions, observed boundary identities and triangle lineage available to
   * the batch. An invalid component fails preparation or records its reason for
   * publication.
   */
  export function observeAtlasChart(
    context: IAutoMovieRecoveryAtlasObservationChart.IContext,
  ): void {
    let {
      positions,
      triangles,
    }: {
      occurrences: Map<
        string,
        IAutoMovieRecoveryEventRegion.IResult["occurrences"][number]
      >;
      input: IAutoMovieRecoveryAtlasObservationInput;
      name: string;
      positions: Readonly<AutoMovieVector3Tuple>[];
      triangles: [number, number, number][];
      vertexIds: string[];
      slots: Map<string, number>;
      component: IAutoMovieRecoverySourceComponent;
      interval: number;
      beforeMm: number;
      afterMm: number;
      pending: IAutoMovieRecoveryPendingChartObservation[];
      inventory: IAutoMovieRecoveryChartInventory[];
      outcomes: object[];
      annular: boolean;
      generalDisk: boolean;
      ordered: { side: "before" | "after" | "physical"; nodes: string[] }[];
    } = context;
    const {
      occurrences,
      input,
      name,
      vertexIds,
      slots,
      component,
      interval,
      beforeMm,
      afterMm,
      pending,
      inventory,
      outcomes,
      annular,
      generalDisk,
      ordered,
    }: {
      occurrences: Map<
        string,
        IAutoMovieRecoveryEventRegion.IResult["occurrences"][number]
      >;
      input: IAutoMovieRecoveryAtlasObservationInput;
      name: string;
      positions: Readonly<AutoMovieVector3Tuple>[];
      triangles: [number, number, number][];
      vertexIds: string[];
      slots: Map<string, number>;
      component: IAutoMovieRecoverySourceComponent;
      interval: number;
      beforeMm: number;
      afterMm: number;
      pending: IAutoMovieRecoveryPendingChartObservation[];
      inventory: IAutoMovieRecoveryChartInventory[];
      outcomes: object[];
      annular: boolean;
      generalDisk: boolean;
      ordered: { side: "before" | "after" | "physical"; nodes: string[] }[];
    } = context;
    let sides: [number[], number[], number[], number[]],
      keys: string[] = vertexIds,
      seam: IRecoveryAtlasObservationChartSeam | null = null;
    let insertions: Prepared["insertions"] = [];
    let diskConstruction: IRecoveryAtlasObservationChartDiskConstruction | null =
      null;
    if (annular) {
      const cycles: IRecoveryAtlasObservationChartCycle[] = component.cycles.map(
        (
          cycle: (typeof component.cycles)[number],
        ): { side: "before" | "after"; nodes: number[] } => {
          const labels: Set<string> = new Set(
            cycle.occurrences.map(
              (row: (typeof cycle.occurrences)[number]): string =>
                occurrences.get(row.id)!.side,
            ),
          );
          if (
            labels.size !== 1 ||
            (!labels.has("before") && !labels.has("after"))
          )
            throw new Error(
              "An ordinary annulus requires one complete boundary on each cut plane",
            );
          return {
            side: labels.has("before") ? "before" : "after",
            nodes: cycle.nodes.map((id: string): number => slots.get(id)!),
          };
        },
      );
      const before: (typeof cycles)[number] | undefined = cycles.find(
        (cycle: (typeof cycles)[number]): boolean => cycle.side === "before",
      ),
        after: (typeof cycles)[number] | undefined = cycles.find(
          (cycle: (typeof cycles)[number]): boolean => cycle.side === "after",
        );
      if (!before || !after)
        throw new Error(
          "An annulus must join distinct lower and upper cut cycles",
        );
      const cut: IAutoMovieRecoveryAnnularChartPreparation.IResult =
        AutoMovieRecoveryObservation.prepareAnnularChart({
          verticesMm: positions,
          triangles,
          vertexKeys: keys,
          before: before.nodes,
          after: after.nodes,
        });
      positions = cut.verticesMm;
      triangles = cut.triangles;
      keys = cut.vertexKeys;
      sides = cut.sides;
      seam = { path: cut.seam, lengthMm: cut.seamLengthMm };
    } else if (generalDisk) {
      let boundaryCycle: number[] = component.cycles[0]!.nodes.map(
        (id: string): number => slots.get(id)!,
      );
      let cutEdges: number = 0,
        duplicatedFanVertices: number = 0,
        sourceAreaDifferenceMm2: number = 0;
      if (component.cycles.length > 1) {
        const cut: IAutoMovieRecoveryMultiBoundaryChart.IResult =
          AutoMovieRecoveryObservation.analyzeMultiBoundaryChart({
            verticesMm: positions,
            triangles,
            vertexKeys: keys,
            cycles: component.cycles.map(
              (cycle: (typeof component.cycles)[number]): number[] =>
                cycle.nodes.map((id: string): number => slots.get(id)!),
            ),
          });
        positions = cut.verticesMm;
        triangles = cut.triangles;
        keys = cut.vertexKeys;
        boundaryCycle = cut.boundaryCycle;
        cutEdges = cut.cutEdges;
        duplicatedFanVertices = cut.duplicatedFanVertices;
        sourceAreaDifferenceMm2 = cut.sourceAreaDifferenceMm2;
      }
      const disk: IAutoMovieRecoveryDiskChart.IResult = AutoMovieRecoveryObservation.prepareDiskChart(
        {
          verticesMm: positions,
          triangles,
          vertexKeys: keys,
          boundaryCycle,
          cornerDegrees: input.cornerDegrees,
        },
      );
      sides = disk.sides;
      insertions = disk.insertedBoundaryVertices;
      const refined: IAutoMovieRecoveryChartBoundaryChordsRefinement.IResult =
        AutoMovieRecoveryShape.refineChartBoundaryChords(disk);
      positions = refined.verticesMm;
      triangles = refined.triangles;
      keys = refined.vertexKeys;
      diskConstruction = {
        cutEdges,
        duplicatedFanVertices,
        insertedBoundaryVertices: disk.insertedBoundaryVertices.length,
        subdividedFixedSideChords: refined.subdividedChords,
        perimeterMm: disk.cornerRule.perimeterMm,
        anchorTurningDegrees: disk.cornerRule.anchorTurningDegrees,
        sourceAreaDifferenceMm2,
      };
    } else {
      function side(i: 0 | 1 | 2 | 3): number[] {
        return (i < 2 ? ordered[i]!.nodes : [...ordered[i]!.nodes].reverse()).map(
          (id: string): number => slots.get(id)!,
        );
      }
      sides = [side(0), side(1), side(2), side(3)];
    }
    if (input.inventoryOnly) {
      inventory.push({
        chart: name,
        component: name,
        vertices: positions.length,
        triangles: triangles.length,
        boundaryObservations: sides.reduce(
          (sum: number, side: number[]): number => sum + side.length,
          0,
        ),
        feature: false,
      });
      outcomes.push({
        component: component.id,
        chart: null,
        sourceFaces: component.faces,
        reason: "inventory-only-candidate-not-fitted",
      });
      return;
    }
    pending.push({
      chart: {
        name,
        verticesMm: positions,
        triangles,
        physicalKeys: keys,
        sides,
        insertions,
      },
      interval,
      beforeMm,
      afterMm,
      component: component.id,
      sourceFaces: [...component.faces],
      sourceChart: annular
        ? "annulus-cut-at-private-edge-seam"
        : generalDisk
          ? component.cycles.length > 1
            ? "multi-boundary-cutgraph-four-arc-disk"
            : "physical-arclength-four-arc-disk"
          : "four-natural-side-disk",
      diskConstruction: {
        ...diskConstruction,
        seam: seam
          ? {
              observedEdges: seam.path.length - 1,
              physicalLengthMm: seam.lengthMm,
              privateAddressesPublished: false,
            }
          : null,
      },
      externalBoundaryAuthorityQualified: !generalDisk,
      outcomes,
    });
  }

  /**
   * Finish fitting a prepared selected atlas and publish owned coefficient
   * geometry together with coverage and local diagnostics. Pass the atlas
   * computation's pending chart owners and append destinations. The routine
   * transfers fitted charts and records unsupported components before
   * requesting realization.
   */
  export function publishAtlasObservation(
    context: IAutoMovieRecoveryAtlasObservationPublish.IContext,
  ): IAutoMovieRecoveryAtlasObservation {
    const {
      input,
      pending,
      boundaryOwner,
      fittedCharts,
      controls,
      patches,
      charts,
      privateLedger,
      representedFaces,
      encounteredFaces,
      failedSelectedComponents,
      sourceNormals,
      inventory,
      order,
      selection,
      visitedIntervalIds,
      visitedIntervals,
      visitedComponents,
      incrementUnsupported,
      unsupportedCount,
      observe,
    }: {
      input: IAutoMovieRecoveryAtlasObservationInput;
      pending: IAutoMovieRecoveryPendingChartObservation[];
      boundaryOwner: IAutoMovieRecoveryChartBoundary.IResult;
      fittedCharts: IAutoMovieRecoveryChartAssembly.ICharts[number][];
      controls: IAutoMovieBicubicAtlasGeometry["controls"];
      patches: IAutoMovieBicubicAtlasGeometry["patches"];
      charts: object[];
      privateLedger: object[];
      representedFaces: Set<number>;
      encounteredFaces: Set<number>;
      failedSelectedComponents: Set<string>;
      sourceNormals: number[][];
      inventory: IAutoMovieRecoveryChartInventory[];
      order: readonly number[];
      selection: IAutoMovieRecoveryScalarIntervalsSelection.IResult;
      visitedIntervalIds: number[];
      visitedIntervals: number;
      visitedComponents: number;
      incrementUnsupported: () => void;
      unsupportedCount: () => number;
      observe: ((record: object) => void) | undefined;
    } = context;
    // All selected chart families register their physical subarcs before any fit.
    const pendingByName: Map<string, IAutoMovieRecoveryPendingChartObservation> =
      new Map(
        pending.map(
          (
            prepared: IAutoMovieRecoveryPendingChartObservation,
          ): [string, IAutoMovieRecoveryPendingChartObservation] => [
            prepared.chart.name,
            prepared,
          ],
        ),
      );
    const batch: Generator<IAutoMovieRecoveryChartBatch.IResult, void, void> = RecoveryChartBatch({
      charts: pending.map(
        (prepared: IAutoMovieRecoveryPendingChartObservation): Prepared =>
          prepared.chart,
      ),
      owner: boundaryOwner,
      fit: {
        toleranceMm: input.toleranceMm,
        maxSpans: input.maxSpans,
        cornerDegrees: input.cornerDegrees,
        maxPatches: input.maxPatchesPerChart,
        maxIterations: input.maxIterations,
        maxObservationRows: input.maxObservationRowsPerChart,
        maxRefinements: input.maxRefinementsPerChart,
        physicalGradientLengthMm: input.physicalGradientLengthMm,
      },
    });
    const fitReports: IRecoveryAtlasObservationPublishFitReport[] = [];
    for (const result of batch) {
      const prepared: IAutoMovieRecoveryPendingChartObservation | undefined =
        pendingByName.get(result.name);
      if (!prepared)
        throw new Error("A common-network result lost its private source owner");
      if (!result.success) {
        prepared.outcomes.push({
          component: prepared.component,
          chart: null,
          proposedChart: result.name,
          sourceFaces: prepared.sourceFaces,
          reason: result.reason,
        });
        const key: string = `${prepared.interval}:${prepared.component}`;
        if (!failedSelectedComponents.has(key)) {
          failedSelectedComponents.add(key);
          incrementUnsupported();
        }
        continue;
      }
      const { fit, chart } = result;
      fittedCharts.push({
        name: result.name,
        controlsMm: fit.controlsMm,
        patches: fit.patches,
        partition: fit.partition,
        boundaries: chart.boundaries,
        leafLayout: fit.leafLayout,
      });
      const offset: number = controls.length;
      for (const point of fit.controlsMm)
        controls.push({
          x: point[0] * 0.001,
          y: point[1] * 0.001,
          z: point[2] * 0.001,
        });
      for (const patch of fit.patches)
        patches.push({
          id: patch.id,
          controlIds: patch.controlIds.map((id: number): number => offset + id),
        });
      charts.push({
        id: result.name,
        interval: prepared.interval,
        beforeMm: prepared.beforeMm,
        afterMm: prepared.afterMm,
        qualified: fit.qualified,
        patches: fit.patches.map(
          (patch: (typeof fit.patches)[number]): string => patch.id,
        ),
        joint: fit.joint,
        areaObservation: fit.areaObservation,
        refinement: fit.refinement,
        map: {
          qualified: fit.map.qualified,
          residual: fit.map.residual,
          failedTriangles: fit.map.failedTriangles.length,
        },
        continuity: fit.continuity,
        partition: fit.partition,
        leafBounds: fit.leafLayout.leaves.map(
          (leaf: (typeof fit.leafLayout.leaves)[number]): number[] => leaf.bounds,
        ),
        counts: {
          privateObservationVertices: chart.verticesMm.length,
          privateObservationTriangles: chart.triangles.length,
          coefficients: fit.controlsMm.length,
          patches: fit.patches.length,
          boundaryObservations: chart.sides.reduce(
            (sum: number, side: number[]): number => sum + side.length,
            0,
          ),
          boundarySpans: fit.boundary.reduce(
            (sum: number, row: (typeof fit.boundary)[number]): number =>
              sum + row.curve.spans.length,
            0,
          ),
        },
        sourceChart: prepared.sourceChart,
        diskConstruction: prepared.diskConstruction,
        commonBoundaryNetwork: {
          scope: "entire-selected-chart-domain",
          succeeded: result.sharedBoundaryQualified,
          networkMeasuredPointChangeMm: result.networkMaximumPointChangeMm,
          diagnostics: result.diagnostics,
        },
        physicalGradientLengthMm: input.physicalGradientLengthMm ?? 0,
        externalBoundaryAuthorityQualified:
          prepared.externalBoundaryAuthorityQualified &&
          result.sharedBoundaryQualified,
        boundary: fit.boundary.map(
          (boundary: (typeof fit.boundary)[number], side: number): object => ({
            authorityId: chart.boundaries[side]!.id,
            reversed: chart.boundaries[side]!.reversed,
            cornerIds: chart.boundaries[side]!.corners,
            curve: boundary.curve,
            toleranceMet: boundary.toleranceMet,
            sampleMaximumMm: boundary.sampleMaximumMm,
            polylineUpperEstimateMm: boundary.polylineUpperEstimateMm,
          }),
        ),
        externalJoins:
          "all-selected-families-share-declared-physical-subarcs; physical-gradient-fit-is-not-exact-G1; global-neighbor-and-cut-bank-qualification-remains-explicit",
      });
      fitReports.push({
        id: result.name,
        qualified: fit.qualified,
        externalBoundaryAuthorityQualified:
          prepared.externalBoundaryAuthorityQualified &&
          result.sharedBoundaryQualified,
        patches: fit.patches.map(
          (patch: (typeof fit.patches)[number]): string => patch.id,
        ),
        joint: fit.joint,
        sourceAreaMm2: fit.areaObservation.sourceAreaMm2,
      });
      for (const face of prepared.sourceFaces) representedFaces.add(face);
      prepared.outcomes.push({
        component: prepared.component,
        chart: result.name,
        sourceFaces: prepared.sourceFaces,
        qualified: fit.qualified,
        reason: null,
        sourceFaceScope:
          "At least one clipped feature/chart part; not complete original-face area",
      });
      observe?.({
        phase: "common-network-chart-fit",
        chart: result.name,
        representedCharts: charts.length,
        pendingCharts: pending.length,
        rows: fit.areaObservation.rows,
        unknownControls: fit.joint.unknownControls,
        physicalJetRows: fit.joint.physicalJetRows,
        iterations: fit.joint.iterations,
      });
    }
    let assembly:
      | Omit<IAutoMovieRecoveryChartAssembly.IResult, "controlsMm" | "patches">
      | IRecoveryAtlasObservationPublishAssembly;
    // The successful assembly alone, absent when assembly failed.
    let assembled:
      | Omit<IAutoMovieRecoveryChartAssembly.IResult, "controlsMm" | "patches">
      | undefined;
    let boundaryAuthorities: IAutoMovieBicubicAtlasGeometry["boundaryAuthorities"],
      boundaryBindings: IAutoMovieBicubicAtlasGeometry["boundaryBindings"];
    try {
      const merged: IAutoMovieRecoveryChartAssembly.IResult =
        AutoMovieRecoveryObservation.assembleRecoveryChart(fittedCharts);
      boundaryAuthorities = merged.boundaryAuthorities;
      boundaryBindings = merged.boundaryBindings;
      controls.length = 0;
      patches.length = 0;
      for (const point of merged.controlsMm)
        controls.push({
          x: point[0] * 0.001,
          y: point[1] * 0.001,
          z: point[2] * 0.001,
        });
      for (const patch of merged.patches) patches.push(patch);
      assembled = {
        diagnostics: merged.diagnostics,
        maximumCanonicalRestrictionDifferenceMm:
          merged.maximumCanonicalRestrictionDifferenceMm,
        sharedBoundarySpans: merged.sharedBoundarySpans,
        unmatchedBoundarySpans: merged.unmatchedBoundarySpans,
      };
      assembly = assembled;
    } catch (failure: unknown) {
      assembly = {
        failed: true,
        diagnostics: [
          `Canonical boundary assembly failed; finite independently fitted charts retained: ${failure instanceof Error ? failure.message : String(failure)}`,
        ],
      };
    }
    const assemblyDifferenceMm: number =
      assembled === undefined
        ? 0
        : assembled.maximumCanonicalRestrictionDifferenceMm;
    const assemblyQualified: boolean =
      assembled !== undefined && assembled.unmatchedBoundarySpans === 0;
    const sourceAreaMm2: number = sourceNormals.reduce(
      (sum: number, normal: number[]): number => sum + Math.hypot(...normal) / 2,
      0,
    );
    return {
      geometry: {
        type: "bicubic-atlas",
        topologyDomain: input.topologyDomain,
        controls,
        patches,
        boundaryAuthorities,
        boundaryBindings,
        tolerance: input.tessellation.toleranceMm * 0.001,
        maxCells: input.tessellation.maxCells,
        maxVertices: input.tessellation.maxVertices,
        cellBudgetPolicy: input.tessellation.cellBudgetPolicy,
        sourceFit: {
          qualified:
            assemblyQualified &&
            fitReports.length > 0 &&
            fitReports.every(
              (report: (typeof fitReports)[number]): boolean =>
                report.qualified &&
                report.externalBoundaryAuthorityQualified &&
                report.joint.maximumMm + assemblyDifferenceMm <=
                  input.toleranceMm,
            ),
          maximumResidual: fitReports.length
            ? (assemblyDifferenceMm +
                fitReports.reduce(
                  (
                    maximum: number,
                    report: (typeof fitReports)[number],
                  ): number => Math.max(maximum, report.joint.maximumMm),
                  0,
                )) *
              0.001
            : null,
          unqualifiedPatches: fitReports
            .filter(
              (report: (typeof fitReports)[number]): boolean =>
                !report.qualified || !report.externalBoundaryAuthorityQualified,
            )
            .flatMap(
              (report: (typeof fitReports)[number]): string[] => report.patches,
            ),
          diagnostics: [
            "Reported residuals address current private PL correspondences; midpoint and quarter observations may have separately recorded binary64 displacement. They are not original-source closest distances or continuous bounds.",
            ...assembly.diagnostics,
            ...fitReports
              .filter(
                (report: (typeof fitReports)[number]): boolean =>
                  !report.externalBoundaryAuthorityQualified,
              )
              .map(
                (report: (typeof fitReports)[number]): string =>
                  `${report.id}: general disk subarc and private cut-seam boundary authorities remain unqualified`,
              ),
            ...fitReports.flatMap(
              (report: (typeof fitReports)[number]): string[] =>
                report.joint.diagnostics.map(
                  (diagnostic: string): string => `${report.id}: ${diagnostic}`,
                ),
            ),
          ],
        },
      },
      charts,
      coverage: {
        complete: false,
        inventoryOnly: input.inventoryOnly === true,
        inventoryCandidates: inventory,
        inventoryCandidateCharts: inventory.length,
        plannedIntervals: selection.intervals.length,
        sourceIntervals: order.length,
        excludedIntervalsByWindow: selection.excludedIntervals,
        scalarWindowMm: selection.windowMm,
        plannedWholeSlabBoundsMm: selection.wholeSlabBoundsMm,
        visitedIntervals,
        unvisitedIntervals: selection.intervals.length - visitedIntervals,
        visitedComponents,
        representedCharts: charts.length,
        preparedCharts: pending.length,
        commonBoundaryScope: "entire-selected-chart-domain",
        physicalGradientLengthMm: input.physicalGradientLengthMm ?? 0,
        unsupportedComponents: unsupportedCount(),
        encounteredSourceFaces: encounteredFaces.size,
        representedSourceFaces: representedFaces.size,
        sourceFaces: input.triangles.length,
        faceCountMeaning:
          "unique faces with at least one visited or fitted clipped cell; not complete original-face coverage",
        sourceAreaMm2,
        sourceAreaScope:
          "entire immutable input mesh, not the scalar-window or head denominator",
        sharedBoundaries: boundaryOwner.size(),
        boundaryAssembly: assembly,
        chartAreasMm2: fitReports.map(
          (report: (typeof fitReports)[number]): number | null =>
            report.sourceAreaMm2,
        ),
        intervalWidthsMm: visitedIntervalIds.map(
          (id: number): number => input.levelsMm[id + 1]! - input.levelsMm[id]!,
        ),
        unsupportedKinds: [
          "nonorientable, nonmanifold or positive-genus components",
          "private cut graphs or harmonic maps failing their incidence and signed-area checks",
          "plane strata",
          "feature-cut or quarter-network admissions failing their private incidence, arithmetic or UV checks",
          "partial quarter-arc and duplicated cut-fan boundary authorities",
          "external physical C1/G1 jets",
          "unregistered external partial-arc or phase correspondence",
          "closed/ruled seam coupling",
        ],
        visitedIntervalIds,
        unvisitedIntervalIds: selection.intervals.slice(visitedIntervals),
      },
      privateLedger,
    };
  }

  /**
   * Reconcile chart sides over declared physical keys and base-edge cut
   * fractions. Return copied chart observations with fitted maximal-arc
   * authority and measured displacement in millimetres. Ambiguous ancestry,
   * collapsed incidence and unrepresentable phase throw. Missing banks remain
   * diagnostic.
   */
  export function reconcileChartBoundaryNetwork(
    input: IAutoMovieRecoveryChartBoundaryNetwork.IInput,
  ): IAutoMovieRecoveryChartBoundaryNetwork.IResult {
    const context: IAutoMovieRecoveryChartBoundaryNetworkRegistry.IResult =
      AutoMovieRecoveryObservation.createChartBoundaryNetworkRegistry(input);
    context.maximumPointChange = AutoMovieRecoveryObservation.augmentChartBoundaryNetwork(
      input,
      context,
    );
    return AutoMovieRecoveryObservation.bindChartBoundaryNetwork(
      input,
      context,
    );
  }

  /**
   * Cut one admitted genus-zero annular mesh into a private four-sided disk
   * along existing source edges. Supply two disjoint oriented boundary cycles
   * and their endpoint identities in the millimetre chart. Return the resulting
   * bottom and top cycles and duplicated left and right seam. Invalid
   * incidence, collapsed edges or an intervening boundary contact throw.
   */
  export function prepareAnnularChart(
    input: IAutoMovieRecoveryAnnularChartPreparation.IInput,
  ): IAutoMovieRecoveryAnnularChartPreparation.IResult {
    if (
      input.verticesMm.length !== input.vertexKeys.length ||
      input.before.length < 3 ||
      input.after.length < 3
    )
      throw new Error(
        "A private annulus needs two nonempty complete boundary cycles",
      );
    function edgeKey(a: number, b: number): string {
      return a < b ? `${a}:${b}` : `${b}:${a}`;
    }
    const incident: number[][] = Array.from(
      { length: input.verticesMm.length },
      (): number[] => [],
    ),
      adjacency: Map<number, number>[] = Array.from(
        { length: input.verticesMm.length },
        (): Map<number, number> => new Map(),
      );
    const edges: Map<string, IRecoveryAnnularChartEdgesEntryItem[]> = new Map();
    input.triangles.forEach(
      (triangle: readonly [number, number, number], face: number): void => {
        if (
          new Set(triangle).size !== 3 ||
          triangle.some(
            (id: number): boolean => id < 0 || id >= input.verticesMm.length,
          )
        )
          throw new Error("Private annular triangle addresses are invalid");
        for (const vertex of triangle) incident[vertex]!.push(face);
        for (let k: number = 0; k < 3; k++) {
          const a: number = triangle[k]!,
            b: number = triangle[(k + 1) % 3]!,
            key: string = edgeKey(a, b),
            p: Readonly<AutoMovieVector3Tuple> = input.verticesMm[a]!,
            q: Readonly<AutoMovieVector3Tuple> = input.verticesMm[b]!;
          const distance: number = Math.hypot(
            p[0] - q[0],
            p[1] - q[1],
            p[2] - q[2],
          );
          // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
          if (distance <= 0 || distance === Infinity)
            throw new Error("A private annular chart edge is collapsed");
          adjacency[a]!.set(b, distance);
          adjacency[b]!.set(a, distance);
          const rows: IRecoveryAnnularChartRow[] = edges.get(key) ?? [];
          rows.push({ face, a, b });
          edges.set(key, rows);
        }
      },
    );
    for (const rows of edges.values())
      if (rows.length > 2 || (rows.length === 2 && rows[0]!.a !== rows[1]!.b))
        throw new Error(
          "A private annular chart must have coherent manifold edge incidence",
        );
    const boundary: Set<number> = new Set([...input.before, ...input.after]);
    if (boundary.size !== input.before.length + input.after.length)
      throw new Error("Annular boundary cycles intersect or repeat a vertex");
    for (const cycle of [input.before, input.after])
      for (let i: number = 0; i < cycle.length; i++) {
        const a: number = cycle[i]!,
          b: number = cycle[(i + 1) % cycle.length]!,
          rows: IRecoveryAnnularChartRowsRow[] | undefined = edges.get(
            edgeKey(a, b),
          );
        if (rows?.length !== 1 || rows[0]!.a !== a || rows[0]!.b !== b)
          throw new Error(
            "An annular boundary cycle disagrees with oriented source triangles",
          );
      }
    function anchor(cycle: readonly number[]): number {
      return cycle.reduce(
        (best: number, id: number): number =>
          input.vertexKeys[id]! < input.vertexKeys[best]! ? id : best,
        cycle[0]!,
      );
    }
    const start: number = anchor(input.before),
      target: number = anchor(input.after),
      distance: Float64Array = new Float64Array(input.verticesMm.length).fill(
        Infinity,
      ),
      previous: Int32Array = new Int32Array(input.verticesMm.length).fill(-1);
    type Entry = { vertex: number; distance: number };
    const heap: Entry[] = [];
    function earlier(a: Entry, b: Entry): boolean {
      return (
        a.distance < b.distance ||
        (a.distance === b.distance &&
          input.vertexKeys[a.vertex]! < input.vertexKeys[b.vertex]!)
      );
    }
    function push(entry: Entry): void {
      heap.push(entry);
      let i: number = heap.length - 1;
      while (i > 0) {
        const parent: number = (i - 1) >> 1;
        if (!earlier(heap[i]!, heap[parent]!)) break;
        [heap[i], heap[parent]] = [heap[parent]!, heap[i]!];
        i = parent;
      }
    }
    function pop(): Entry {
      const result: Entry = heap[0]!,
        last: Entry = heap.pop()!;
      if (heap.length) {
        heap[0] = last;
        let i: number = 0;
        for (;;) {
          let child: number = 2 * i + 1;
          if (child >= heap.length) break;
          if (child + 1 < heap.length && earlier(heap[child + 1]!, heap[child]!))
            child++;
          if (!earlier(heap[child]!, heap[i]!)) break;
          [heap[i], heap[child]] = [heap[child]!, heap[i]!];
          i = child;
        }
      }
      return result;
    }
    distance[start] = 0;
    push({ vertex: start, distance: 0 });
    while (heap.length) {
      const current: Entry = pop();
      if (current.distance !== distance[current.vertex]) continue;
      if (current.vertex === target) break;
      for (const [next, length] of adjacency[current.vertex]!) {
        if (
          (boundary.has(next) && next !== target) ||
          edges.get(edgeKey(current.vertex, next))!.length !== 2
        )
          continue;
        const candidate: number = current.distance + length;
        if (candidate < distance[next]!) {
          distance[next] = candidate;
          previous[next] = current.vertex;
          push({ vertex: next, distance: candidate });
        }
      }
    }
    if (distance[target] === Infinity)
      throw new Error(
        "No simple interior edge seam joins the deterministic annulus anchors",
      );
    const seam: number[] = [target];
    while (seam[seam.length - 1] !== start) {
      const id: number = previous[seam.at(-1)!]!;
      if (id < 0 || seam.length > input.verticesMm.length)
        throw new Error("Annular seam predecessor is unresolved");
      seam.push(id);
    }
    seam.reverse();
    const seamEdges: Set<string> = new Set(
      seam.slice(1).map((id: number, i: number): string =>
        edgeKey(seam[i]!, id),
      ),
    );
    const labels: Map<number, Map<number, 0 | 1>> = new Map();
    for (let i: number = 0; i < seam.length; i++) {
      const vertex: number = seam[i]!,
        neighbors: Map<number, Set<number>> = new Map(
          incident[vertex]!.map((face: number): [number, Set<number>] => [
            face,
            new Set(),
          ]),
        ),
        seeds: Map<number, 0 | 1> = new Map();
      for (const neighbor of adjacency[vertex]!.keys()) {
        const key: string = edgeKey(vertex, neighbor),
          rows: IRecoveryAnnularChartRowsRow[] = edges.get(key)!;
        if (!seamEdges.has(key)) {
          if (rows.length === 2) {
            neighbors.get(rows[0]!.face)!.add(rows[1]!.face);
            neighbors.get(rows[1]!.face)!.add(rows[0]!.face);
          }
        } else {
          const from: number = neighbor === seam[i + 1] ? vertex : neighbor;
          for (const row of rows) {
            const value: 0 | 1 = row.a === from ? 0 : 1;
            if (seeds.has(row.face) && seeds.get(row.face) !== value)
              throw new Error("An oriented seam fan has contradictory sides");
            seeds.set(row.face, value);
          }
        }
      }
      const values: Map<number, 0 | 1> = new Map(),
        queue: number[] = [...seeds.keys()];
      for (const [face, label] of seeds) values.set(face, label);
      for (let k: number = 0; k < queue.length; k++)
        for (const next of neighbors.get(queue[k]!)!) {
          const value: 0 | 1 = values.get(queue[k]!)!;
          if (values.has(next) && values.get(next) !== value)
            throw new Error(
              "Cutting the seam does not separate two coherent vertex fans",
            );
          if (!values.has(next)) {
            values.set(next, value);
            queue.push(next);
          }
        }
      if (
        values.size !== incident[vertex]!.length ||
        new Set(values.values()).size !== 2
      )
        throw new Error(
          "A seam vertex does not have exactly two supported incident fans",
        );
      labels.set(vertex, values);
    }
    function rotate(cycle: readonly number[], first: number): number[] {
      const at: number = cycle.indexOf(first);
      return [...cycle.slice(at), ...cycle.slice(0, at)];
    }
    const bottom: number[] = rotate(input.before, start),
      top: number[] = [
        target,
        ...rotate(input.after, target).slice(1).reverse(),
      ];
    const firstFace: number = edges.get(edgeKey(bottom[0]!, bottom[1]!))![0]!
        .face,
      left: 0 | 1 = labels.get(start)!.get(firstFace)!;
    const verticesMm: Readonly<AutoMovieVector3Tuple>[] = [...input.verticesMm],
      vertexKeys: string[] = [...input.vertexKeys],
      duplicate: Map<number, number> = new Map();
    for (const vertex of seam) {
      duplicate.set(vertex, verticesMm.length);
      verticesMm.push(input.verticesMm[vertex]!);
      vertexKeys.push(input.vertexKeys[vertex]!);
    }
    function relabel(vertex: number, face: number): number {
      return labels.has(vertex) && labels.get(vertex)!.get(face) !== left
        ? duplicate.get(vertex)!
        : vertex;
    }
    const triangles: [number, number, number][] = input.triangles.map(
      (
        triangle: readonly [number, number, number],
        face: number,
      ): [number, number, number] => [
        relabel(triangle[0], face),
        relabel(triangle[1], face),
        relabel(triangle[2], face),
      ],
    );
    const sides: [number[], number[], number[], number[]] = [
      [...bottom, duplicate.get(start)!],
      seam.map((id: number): number => duplicate.get(id)!),
      [...top, duplicate.get(target)!],
      [...seam],
    ];
    const generatedEdges: Set<string> = new Set(
      triangles.flatMap(
        (triangle: readonly [number, number, number]): string[] =>
          triangle.map((id: number, k: number): string =>
            edgeKey(id, triangle[(k + 1) % 3]!),
          ),
      ),
    );
    for (const side of sides)
      for (let i: number = 1; i < side.length; i++)
        if (!generatedEdges.has(edgeKey(side[i - 1]!, side[i]!)))
          throw new Error(
            "Cut annulus side does not follow its actual triangle fan",
          );
    return {
      verticesMm,
      triangles,
      vertexKeys,
      sides,
      seam,
      seamLengthMm: distance[target]!,
    };
  }

  /**
   * Divides one oriented triangle disk into four equal-arclength sides.
   *
   * Supply finite coordinates in millimetres, physical vertex keys and the
   * complete oriented boundary. A qualified maximum corner turn anchors the
   * chart, using the physical keys and cyclic order to distinguish ties.
   * Without a qualified corner the least key anchors it. Quarter positions may
   * subdivide their incident boundary faces. The top and left sides reverse
   * their boundary order for increasing chart parameters.
   *
   * The result owns the chart arrays and reports measured perimeter and corner
   * selection. Ambiguous anchors, invalid topology or unrepresentable geometry
   * throw with the disk diagnostic.
   */
  export function prepareDiskChart(
    input: IAutoMovieRecoveryDiskChart.IInput,
  ): IAutoMovieRecoveryDiskChart.IResult {
    /*
     * Divide one coherent private triangle disk into four physical-arclength sides.
     * A maximum boundary turn meeting cornerDegrees anchors the chart, with stable
     * physical-key ties followed by the complete coherent cyclic key-word context;
     * indistinguishable contexts fail. Without a feature the smallest key anchors
     * it. Repeated physical keys require exactly equal coordinates; private
     * occurrences retain distinct ordinals, including paired cut edges and their
     * observations. Quarter observations subdivide only the unique incident
     * boundary triangles. Coordinates remain millimetres in the input frame, and
     * input arrays are immutable. Sides are bottom/right/top/left, with top and
     * left reversed for increasing UV. Invalid incidence, links, orientation or
     * unrepresentable subdivision throws an explicit unsupported error. PL geometry
     * is preserved in real arithmetic; binary64 interpolation and global source
     * embedding are not certified. Keys, triangles and corner diagnostics remain
     * private fitting observations. Partial boundary-arc authority and all
     * field/consumer publication belong elsewhere.
     */
    function fail(reason: string): never {
      throw new Error(`Unsupported disk chart: ${reason}`);
    }
    function edgeKey(a: number, b: number): string {
      return a < b ? `${a}:${b}` : `${b}:${a}`;
    }
    const count: number = input.verticesMm.length;
    if (
      count < 3 ||
      !input.triangles.length ||
      input.vertexKeys.length !== count ||
      input.vertexKeys.some((key: string): boolean => !key.length) ||
      input.verticesMm.some(
        (p: Readonly<AutoMovieVector3Tuple>): boolean => p.length !== 3,
      ) ||
      input.cornerDegrees <= 0 ||
      input.cornerDegrees >= 180
    )
      fail(
        "positions, physical keys and a corner threshold in (0,180) are required",
      );
    const physicalPositions: Map<
      string,
      Readonly<AutoMovieVector3Tuple>
    > = new Map();
    function admitPhysicalKey(
      key: string,
      point: Readonly<AutoMovieVector3Tuple>,
    ): void {
      const previous: Readonly<AutoMovieVector3Tuple> | undefined =
        physicalPositions.get(key);
      if (
        previous &&
        !previous.every((x: number, k: number): boolean => x === point[k])
      )
        fail("one physical key has conflicting coordinates");
      physicalPositions.set(key, point);
    }
    input.vertexKeys.forEach((key: string, id: number): void =>
      admitPhysicalKey(key, input.verticesMm[id]!),
    );
    const boundary: Set<number> = new Set(input.boundaryCycle);
    if (
      input.boundaryCycle.length < 3 ||
      boundary.size !== input.boundaryCycle.length ||
      input.boundaryCycle.some((id: number): boolean => id < 0 || id >= count)
    )
      fail("one unrepeated complete boundary cycle is required");
    const adjacent: number[][] = Array.from(
      input.triangles,
      (): number[] => [],
    );
    function normal(
      vertices: readonly Readonly<AutoMovieVector3Tuple>[],
      triangle: readonly [number, number, number],
    ): [number, number, number] {
      const { normal: n, length }: measureRecoveryChartFace.IMeasured =
        measureRecoveryChartFace(
          vertices,
          triangle,
          fail,
          "a private triangle is degenerate",
          "private triangle addresses are invalid",
        );
      return [n[0] / length, n[1] / length, n[2] / length];
    }
    const normals: Readonly<AutoMovieVector3Tuple>[] = [];
    const { edges, links }: prepareRecoveryChartIncidence.IIncidence =
      prepareRecoveryChartIncidence({
        vertices: input.verticesMm,
        triangles: input.triangles,
        edgeKey,
        fail,
        invalidArea: "a private triangle is degenerate",
        invalidAddress: "private triangle addresses are invalid",
        duplicate: "duplicate private triangles are unsupported",
        onFace: (
          _face: number,
          _triangle: readonly [number, number, number],
          { normal: direction, length }: measureRecoveryChartFace.IMeasured,
        ): void => {
          normals.push([
            direction[0] / length,
            direction[1] / length,
            direction[2] / length,
          ]);
        },
      });
    if (links.some((link: Map<number, Set<number>>): boolean => link.size === 0))
      fail("unused vertices do not belong to the supplied disk");
    let boundaryEdges: number = 0;
    for (const rows of edges.values()) {
      if (rows.length === 1) boundaryEdges++;
      else if (
        rows.length !== 2 ||
        rows[0]!.a !== rows[1]!.b ||
        rows[0]!.b !== rows[1]!.a
      )
        fail("edge incidence is nonmanifold or winding is incoherent");
      else {
        adjacent[rows[0]!.face]!.push(rows[1]!.face);
        adjacent[rows[1]!.face]!.push(rows[0]!.face);
      }
    }
    if (
      boundaryEdges !== input.boundaryCycle.length ||
      count - edges.size + input.triangles.length !== 1
    )
      fail("the complete topology is not a one-boundary genus-zero disk");
    for (let i: number = 0; i < input.boundaryCycle.length; i++) {
      const a: number = input.boundaryCycle[i]!,
        b: number = input.boundaryCycle[(i + 1) % input.boundaryCycle.length]!,
        rows: IAutoMovieRecoveryDirectedEdgeIncidence[] | undefined = edges.get(
          edgeKey(a, b),
        );
      if (rows?.length !== 1 || rows[0]!.a !== a || rows[0]!.b !== b)
        fail(
          "the supplied boundary disagrees with coherent source triangle incidence",
        );
    }
    const reached: Set<number> = new Set([0]),
      queue: number[] = [0];
    for (let i: number = 0; i < queue.length; i++)
      for (const next of adjacent[queue[i]!]!)
        if (!reached.has(next)) {
          reached.add(next);
          queue.push(next);
        }
    if (reached.size !== input.triangles.length)
      fail("source faces are not one edge-connected disk");
    for (let id: number = 0; id < count; id++) {
      const link: Map<number, Set<number>> = links[id]!,
        starts: number[] = [...link.keys()],
        visited: Set<number> = new Set([starts[0]!]),
        walk: number[] = [starts[0]!];
      for (let k: number = 0; k < walk.length; k++)
        for (const next of link.get(walk[k]!)!)
          if (!visited.has(next)) {
            visited.add(next);
            walk.push(next);
          }
      const ends: number = [...link.values()].filter(
        (neighbors: Set<number>): boolean => neighbors.size === 1,
      ).length;
      if (
        visited.size !== link.size ||
        [...link.values()].some(
          (neighbors: Set<number>): boolean =>
            neighbors.size < 1 || neighbors.size > 2,
        ) ||
        (boundary.has(id) ? ends !== 2 : ends !== 0)
      )
        fail("a source vertex link is not a boundary path or interior circle");
    }
    const {
      turns,
      features,
      anchor,
      cycle,
      units,
      total,
      scaled,
      perimeterMm,
      quarterMm,
    }: IAutoMovieRecoveryDiskBoundaryPreparation.IResult =
      AutoMovieRecoveryShape.prepareDiskBoundary(input, fail);
    const verticesMm: Readonly<AutoMovieVector3Tuple>[] = input.verticesMm.map(
      (p: Readonly<AutoMovieVector3Tuple>): Readonly<AutoMovieVector3Tuple> => [
        ...p,
      ],
    ),
      vertexKeys: string[] = [...input.vertexKeys];
    const insertedBoundaryVertices: IAutoMovieRecoveryDiskChart.IResult["insertedBoundaryVertices"] =
        [],
      cuts: Map<string, IRecoveryDiskChartCutsEntryItem[]> = new Map();
    const corners: number[] = [cycle[0]!];
    let prefix: bigint = 0n,
      edge: number = 0;
    for (let quarter: number = 1; quarter < 4; quarter++) {
      const target: bigint = BigInt(quarter) * total;
      while (4n * (prefix + units[edge]!) < target) {
        prefix += units[edge]!;
        edge++;
      }
      const a: number = cycle[edge]!,
        b: number = cycle[(edge + 1) % cycle.length]!;
      if (target === 4n * prefix) {
        corners.push(a);
        continue;
      }
      if (target === 4n * (prefix + units[edge]!)) {
        corners.push(b);
        continue;
      }
      const offset: bigint = target - 4n * prefix,
        denominator: bigint = 4n * units[edge]!,
        forward: boolean = input.vertexKeys[a]! < input.vertexKeys[b]!;
      const first: number = forward ? a : b,
        last: number = forward ? b : a,
        numerator: bigint = forward ? offset : denominator - offset;
      const num: IAutoMovieRecoveryDiskBoundaryPreparation.IResultScaledResult =
          scaled(numerator),
        den: IAutoMovieRecoveryDiskBoundaryPreparation.IResultScaledResult =
          scaled(denominator),
        fraction: number =
          (num.mantissa / den.mantissa) * 2 ** (num.shift - den.shift);
      if (fraction <= 0 || fraction >= 1)
        fail("an interior boundary quarter is not representable");
      const key: string = `disk-boundary:${JSON.stringify([input.vertexKeys[first], input.vertexKeys[last]])}:${fraction}`;
      const from: Readonly<AutoMovieVector3Tuple> = input.verticesMm[first]!,
        to: Readonly<AutoMovieVector3Tuple> = input.verticesMm[last]!;
      const point: Readonly<AutoMovieVector3Tuple> = [
        from[0] + fraction * (to[0] - from[0]),
        from[1] + fraction * (to[1] - from[1]),
        from[2] + fraction * (to[2] - from[2]),
      ];
      // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
      if (
        point.some((value: number): boolean => Math.abs(value) === Infinity) ||
        [first, last].some((id: number): boolean =>
          point.every(
            (x: number, k: number): boolean => x === input.verticesMm[id]![k],
          ),
        )
      )
        fail("a new boundary observation collapses to an endpoint");
      admitPhysicalKey(key, point);
      const id: number = verticesMm.length;
      verticesMm.push(point);
      vertexKeys.push(key);
      corners.push(id);
      insertedBoundaryVertices.push({
        id,
        key,
        edgeKeys: [input.vertexKeys[first]!, input.vertexKeys[last]!],
        fractionFromFirst: fraction,
        pointMm: point,
      });
      const word: string = edgeKey(a, b),
        rows: IRecoveryDiskChartRow[] = cuts.get(word) ?? [];
      rows.push({ id, offset });
      cuts.set(word, rows);
    }
    const triangles: [number, number, number][] = [];
    input.triangles.forEach(
      (triangle: readonly [number, number, number], face: number): void => {
        const children: [number, number, number][] = [[...triangle]];
        for (let k: number = 0; k < 3; k++) {
          const a: number = triangle[k]!,
            b: number = triangle[(k + 1) % 3]!,
            rows: IRecoveryDiskChartRowsRow[] | undefined = cuts.get(
              edgeKey(a, b),
            );
          if (!rows) continue;
          if (edges.get(edgeKey(a, b))!.length !== 1)
            fail("a proposed subdivision is not on a unique boundary face");
          const child: number = children.findIndex(
            (item: [number, number, number]): boolean =>
              item.some(
                (id: number, i: number): boolean =>
                  id === a && item[(i + 1) % 3] === b,
              ),
          );
          if (child < 0)
            fail(
              "the original boundary segment lost its incident private triangle",
            );
          const current: [number, number, number] = children[child]!,
            at: number = current.indexOf(a),
            opposite: number = current[(at + 2) % 3]!;
          const path: number[] = [
            a,
            ...rows
              .sort((x: { offset: bigint }, y: { offset: bigint }): number =>
                x.offset < y.offset ? -1 : x.offset > y.offset ? 1 : 0,
              )
              .map((row: { id: number }): number => row.id),
            b,
          ];
          children.splice(
            child,
            1,
            ...path
              .slice(1)
              .map((id: number, i: number): [number, number, number] => [
                path[i]!,
                id,
                opposite,
              ]),
          );
        }
        for (const child of children) {
          const n: Readonly<AutoMovieVector3Tuple> = normal(verticesMm, child);
          if (
            n.reduce(
              (sum: number, value: number, k: number): number =>
                sum + value * normals[face]![k]!,
              0,
            ) <= 0
          )
            fail("a subdivided private triangle changed coherent winding");
          triangles.push(child);
        }
      },
    );
    const expanded: number[] = [];
    for (let i: number = 0; i < cycle.length; i++) {
      const a: number = cycle[i]!,
        b: number = cycle[(i + 1) % cycle.length]!;
      expanded.push(
        a,
        ...(cuts.get(edgeKey(a, b)) ?? []).map(
          (row: { id: number }): number => row.id,
        ),
      );
    }
    const indices: number[] = corners.map((id: number): number =>
      expanded.indexOf(id),
    );
    if (
      new Set(corners).size !== 4 ||
      indices.some(
        (value: number, i: number): boolean =>
          value < 0 || (i > 0 && value <= indices[i - 1]!),
      )
    )
      fail("four ordered distinct chart corners were not established");
    const sides: [number[], number[], number[], number[]] = [
      expanded.slice(indices[0], indices[1]! + 1),
      expanded.slice(indices[1], indices[2]! + 1),
      expanded.slice(indices[2], indices[3]! + 1).reverse(),
      [...expanded.slice(indices[3]), expanded[0]!].reverse(),
    ];
    return {
      verticesMm,
      triangles,
      vertexKeys,
      sides,
      insertedBoundaryVertices,
      cornerRule: {
        anchorKey: input.vertexKeys[cycle[0]!]!,
        anchorTurningDegrees: turns[anchor]!,
        featureThresholdDegrees: input.cornerDegrees,
        selection: features.length
          ? "maximum-qualified-turn-then-key"
          : "minimum-key-without-qualified-turn",
        quarterLengthsMm: [quarterMm, quarterMm, quarterMm, quarterMm],
        perimeterMm,
      },
    };
  }

  /**
   * Prepare a private disk from an orientable genus-zero component with
   * multiple boundaries by choosing cuts between its observed cycles. Positions
   * and measured cut lengths are in millimetres. Preserve source keys across
   * duplicated cut banks. An invalid topology or incomplete safe cut throws
   * through the supplied diagnostic policy.
   */
  export function analyzeMultiBoundaryChart(
    input: IAutoMovieRecoveryMultiBoundaryChart.IInput,
  ): IAutoMovieRecoveryMultiBoundaryChart.IResult {
    function fail(reason: string): never {
      throw new Error(`Unsupported multi-boundary chart: ${reason}`);
    }
    function edgeKey(a: number, b: number): string {
      return a < b ? `${a}:${b}` : `${b}:${a}`;
    }
    const count: number = input.verticesMm.length;
    if (
      count < 3 ||
      !input.triangles.length ||
      input.vertexKeys.length !== count ||
      new Set(input.vertexKeys).size !== count ||
      input.vertexKeys.some((key: string): boolean => !key.length) ||
      input.verticesMm.some(
        (p: Readonly<AutoMovieVector3Tuple>): boolean => p.length !== 3,
      )
    )
      fail("positions and unique nonempty source keys are required");
    function byKey(a: number, b: number): number {
      return input.vertexKeys[a]! < input.vertexKeys[b]!
        ? -1
        : input.vertexKeys[a]! > input.vertexKeys[b]!
          ? 1
          : 0;
    }
    function analyze(
      vertices: readonly Readonly<AutoMovieVector3Tuple>[],
      triangles: readonly (readonly [number, number, number])[],
    ): IAutoMovieRecoveryMultiBoundarySurfaceAnalysis.IResult {
      return AutoMovieRecoveryShape.analyzeMultiBoundarySurface(
        vertices,
        triangles,
        fail,
        edgeKey,
      );
    }
    const source: IAutoMovieRecoveryMultiBoundarySurfaceAnalysis.IResult =
      analyze(input.verticesMm, input.triangles);
    if (
      input.cycles.length < 2 ||
      source.cycles.length !== input.cycles.length ||
      count - source.edges.size + input.triangles.length !==
        2 - input.cycles.length
    )
      fail(
        "at least two complete boundaries on a genus-zero surface are required",
      );
    const boundaryCycleOf: Map<number, number> = new Map(),
      cyclePerimeters: number[] = [],
      anchors: number[] = [];
    input.cycles.forEach((cycle: readonly number[], cycleId: number): void => {
      if (cycle.length < 3)
        fail("a supplied boundary cycle needs at least three vertices");
      for (let i: number = 0; i < cycle.length; i++) {
        const a: number = cycle[i]!,
          b: number = cycle[(i + 1) % cycle.length]!;
        if (a < 0 || a >= count || boundaryCycleOf.has(a))
          fail("supplied boundary cycles repeat or intersect vertices");
        const rows: IRecoveryMultiBoundaryChartRow[] | undefined =
          source.edges.get(edgeKey(a, b));
        if (rows?.length !== 1 || rows[0]!.a !== a || rows[0]!.b !== b)
          fail("a supplied cycle disagrees with coherent boundary incidence");
        boundaryCycleOf.set(a, cycleId);
      }
      const anchor: number = cycle.reduce(
        (best: number, id: number): number => (byKey(id, best) < 0 ? id : best),
        cycle[0]!,
      );
      anchors.push(anchor);
      const at: number = cycle.indexOf(anchor);
      let perimeter: number = 0;
      for (let i: number = 0; i < cycle.length; i++)
        perimeter += source.adjacency[cycle[(at + i) % cycle.length]!]!.get(
          cycle[(at + i + 1) % cycle.length]!,
        )!;
      if (perimeter <= 0) fail("a boundary perimeter is unrepresentable");
      cyclePerimeters.push(perimeter);
    });
    if (
      boundaryCycleOf.size !==
      source.cycles.reduce(
        (sum: number, cycle: number[]): number => sum + cycle.length,
        0,
      )
    )
      fail("supplied cycles omit a source boundary");
    const root: number = input.cycles.reduce(
      (best: number, _: readonly number[], i: number): number =>
        cyclePerimeters[i]! > cyclePerimeters[best]! ||
        (cyclePerimeters[i] === cyclePerimeters[best] &&
          byKey(anchors[i]!, anchors[best]!) < 0)
          ? i
          : best,
      0,
    );
    const connectedCycles: Set<number> = new Set([root]),
      connectedVertices: Set<number> = new Set(input.cycles[root]),
      cut: Set<string> = new Set();
    while (connectedCycles.size < input.cycles.length) {
      const distance: Float64Array = new Float64Array(count).fill(Infinity),
        previous: Int32Array = new Int32Array(count).fill(-1),
        settled: Uint8Array = new Uint8Array(count);
      const heap: IRecoveryMultiBoundaryChartHeapItem[] = [];
      function earlier(
        a: { vertex: number; distance: number },
        b: { vertex: number; distance: number },
      ): boolean {
        return (
          a.distance < b.distance ||
          (a.distance === b.distance && byKey(a.vertex, b.vertex) < 0)
        );
      }
      function push(vertex: number, value: number): void {
        heap.push({ vertex, distance: value });
        let i: number = heap.length - 1;
        while (i > 0) {
          const parent: number = (i - 1) >> 1;
          if (!earlier(heap[i]!, heap[parent]!)) break;
          [heap[i], heap[parent]] = [heap[parent]!, heap[i]!];
          i = parent;
        }
      }
      function pop(): IRecoveryMultiBoundaryChartPopResult {
        const result: IRecoveryMultiBoundaryChartResult = heap[0]!,
          last: IRecoveryMultiBoundaryChartLast = heap.pop()!;
        if (heap.length) {
          heap[0] = last;
          let i: number = 0;
          for (;;) {
            let child: number = 2 * i + 1;
            if (child >= heap.length) break;
            if (
              child + 1 < heap.length &&
              earlier(heap[child + 1]!, heap[child]!)
            )
              child++;
            if (!earlier(heap[child]!, heap[i]!)) break;
            [heap[i], heap[child]] = [heap[child]!, heap[i]!];
            i = child;
          }
        }
        return result;
      }
      for (const vertex of connectedVertices) {
        distance[vertex] = 0;
        push(vertex, 0);
      }
      let target: number = -1;
      while (heap.length) {
        const current: IRecoveryMultiBoundaryChartCurrent = pop();
        if (
          settled[current.vertex] ||
          current.distance !== distance[current.vertex]
        )
          continue;
        settled[current.vertex] = 1;
        const cycle: number | undefined = boundaryCycleOf.get(current.vertex);
        if (cycle !== undefined && !connectedCycles.has(cycle)) {
          target = current.vertex;
          break;
        }
        for (const [next, length] of source.adjacency[current.vertex]!) {
          if (
            settled[next] ||
            source.edges.get(edgeKey(current.vertex, next))!.length !== 2
          )
            continue;
          const candidate: number = current.distance + length;
          if (candidate <= current.distance)
            fail("an accumulated interior-edge path length is unrepresentable");
          if (
            candidate < distance[next]! ||
            (candidate === distance[next] &&
              previous[next]! >= 0 &&
              byKey(current.vertex, previous[next]!) < 0)
          ) {
            distance[next] = candidate;
            previous[next] = current.vertex;
            push(next, candidate);
          }
        }
      }
      if (target < 0)
        fail("no interior-edge forest connects all boundary cycles");
      const path: number[] = [target];
      let current: number = target;
      while (previous[current]! >= 0) {
        const from: number = previous[current]!;
        cut.add(edgeKey(from, current));
        path.push(from);
        current = from;
        if (path.length > count)
          fail("a shortest-path predecessor cycle is unsupported");
      }
      if (!connectedVertices.has(current) || path.length < 2)
        fail("a cut path does not join a new boundary to the existing tree");
      const cycle: number = boundaryCycleOf.get(target)!;
      connectedCycles.add(cycle);
      for (const vertex of input.cycles[cycle]!) connectedVertices.add(vertex);
      for (const vertex of path) connectedVertices.add(vertex);
    }
    const faceKeys: string[] = input.triangles.map(
      (triangle: readonly [number, number, number]): string =>
        JSON.stringify(
          triangle
            .map((vertex: number): string => input.vertexKeys[vertex]!)
            .sort(AutoMovieEngineText.compareCodeUnits),
        ),
    );
    const verticesMm: Readonly<AutoMovieVector3Tuple>[] = input.verticesMm.map(
      (p: Readonly<AutoMovieVector3Tuple>): Readonly<AutoMovieVector3Tuple> => [
        ...p,
      ],
    ),
      vertexKeys: string[] = [...input.vertexKeys],
      fanKeys: string[] = [];
    const remap: Map<number, number>[] = Array.from(
      input.verticesMm,
      (): Map<number, number> => new Map(),
    );
    for (let vertex: number = 0; vertex < count; vertex++) {
      const neighbors: Map<number, number[]> = new Map(
        source.incident[vertex]!.map((face: number): [number, number[]] => [
          face,
          [],
        ]),
      );
      for (const next of source.adjacency[vertex]!.keys()) {
        const key: string = edgeKey(vertex, next),
          rows: IRecoveryMultiBoundaryChartRowsRow[] = source.edges.get(key)!;
        if (rows.length === 2 && !cut.has(key)) {
          neighbors.get(rows[0]!.face)!.push(rows[1]!.face);
          neighbors.get(rows[1]!.face)!.push(rows[0]!.face);
        }
      }
      const ordered: number[] = [...source.incident[vertex]!].sort(
        (a: number, b: number): number =>
          AutoMovieEngineText.compareCodeUnits(faceKeys[a]!, faceKeys[b]!),
      );
      let components: number = 0;
      for (const first of ordered) {
        if (remap[vertex]!.has(first)) continue;
        const id: number = components++ === 0 ? vertex : verticesMm.length;
        if (id === verticesMm.length) {
          verticesMm.push([...input.verticesMm[vertex]!]);
          vertexKeys.push(input.vertexKeys[vertex]!);
        }
        fanKeys[id] = faceKeys[first]!;
        const queue: number[] = [first];
        remap[vertex]!.set(first, id);
        for (let i: number = 0; i < queue.length; i++)
          for (const next of neighbors.get(queue[i]!)!)
            if (!remap[vertex]!.has(next)) {
              remap[vertex]!.set(next, id);
              queue.push(next);
            }
      }
    }
    const triangles: [number, number, number][] = input.triangles.map(
      (
        triangle: readonly [number, number, number],
        face: number,
      ): [number, number, number] => [
        remap[triangle[0]]!.get(face)!,
        remap[triangle[1]]!.get(face)!,
        remap[triangle[2]]!.get(face)!,
      ],
    );
    const result: IAutoMovieRecoveryMultiBoundarySurfaceAnalysis.IResult =
        analyze(verticesMm, triangles),
      duplicatedFanVertices: number = verticesMm.length - count;
    if (
      result.cycles.length !== 1 ||
      verticesMm.length - result.edges.size + triangles.length !== 1 ||
      duplicatedFanVertices !== cut.size + input.cycles.length - 1
    )
      fail("the actual remapped topology is not one disk");
    if (result.cycles[0]!.length !== boundaryCycleOf.size + 2 * cut.size)
      fail(
        "the remapped boundary does not contain exactly the source boundaries and both cut banks",
      );
    // Every corresponding triangle uses bit-identical coordinates in the same order.
    // This checks PL preservation without a tolerance or a geometric welding rule.
    for (let face: number = 0; face < triangles.length; face++)
      for (let k: number = 0; k < 3; k++)
        for (let axis: number = 0; axis < 3; axis++) {
          if (
            !Object.is(
              verticesMm[triangles[face]![k]!]![axis],
              input.verticesMm[input.triangles[face]![k]!]![axis],
            )
          )
            fail("fan remapping changed a source triangle coordinate");
        }
    const sourceAreaDifferenceMm2: number = result.areaMm2 - source.areaMm2;
    if (sourceAreaDifferenceMm2 !== 0)
      fail("fan remapping changed measured source area");
    const cycle: number[] = result.cycles[0]!,
      anchor: number = cycle.reduce(
        (best: number, id: number): number =>
          vertexKeys[id]! < vertexKeys[best]! ||
          (vertexKeys[id] === vertexKeys[best] && fanKeys[id]! < fanKeys[best]!)
            ? id
            : best,
        cycle[0]!,
      ),
      at: number = cycle.indexOf(anchor);
    const boundaryCycle: number[] = [...cycle.slice(at), ...cycle.slice(0, at)];
    return {
      verticesMm,
      triangles,
      vertexKeys,
      boundaryCycle,
      cutEdges: cut.size,
      duplicatedFanVertices,
      sourceAreaDifferenceMm2,
    };
  }

  /**
   * Partition the unit UV square into a rectangular boundary collar and local
   * leaves. Supply side knots in bottom, right, top and left order, increasing
   * along chart u or v. Optional splits address an existing leaf with a global
   * UV position. Invalid coverage, collapsed bounds or exhausted leaf budget
   * throw.
   */
  export function prepareChartCollar(
    input: IAutoMovieRecoveryChartCollar.IInput,
  ): IAutoMovieRecoveryChartCollar.IResult {
    if (input.knots.length !== 4 || input.maxLeaves < 1)
      throw new Error(
        "Four side knot arrays and a positive safe leaf budget are required",
      );
    for (let side: number = 0; side < 4; side++) {
      const knots: readonly number[] = input.knots[side]!;
      if (knots.length < 2 || knots[0] !== 0 || knots.at(-1) !== 1)
        throw new Error("Every collar side needs both unit-interval endpoints");
      for (let i: number = 0; i < knots.length; i++)
        if (i > 0 && knots[i]! <= knots[i - 1]!)
          throw new Error("Collar side knots must be strictly increasing");
    }
    // Selecting existing knots or exact quarter phases avoids half-gap rounding.
    const uL: number = Math.min(0.25, input.knots[0][1]!, input.knots[2][1]!);
    const uR: number = Math.max(
      0.75,
      input.knots[0].at(-2)!,
      input.knots[2].at(-2)!,
    );
    const vD: number = Math.min(0.25, input.knots[1][1]!, input.knots[3][1]!);
    const vU: number = Math.max(
      0.75,
      input.knots[1].at(-2)!,
      input.knots[3].at(-2)!,
    );
    if (uL <= 0 || uL >= uR || uR >= 1 || vD <= 0 || vD >= vU || vU >= 1)
      throw new Error("The boundary collar has no representable positive frame");
    const cuts: number[][] = [];
    let initialLeaves: number = 5;
    for (let side: number = 0; side < 4; side++) {
      const lower: number = side % 2 === 0 ? uL : vD,
        upper: number = side % 2 === 0 ? uR : vU;
      const values: number[] = [lower];
      for (const value of input.knots[side]!)
        if (value > lower && value < upper) values.push(value);
      values.push(upper);
      cuts.push(values);
      initialLeaves += values.length - 1;
      if (initialLeaves > input.maxLeaves)
        throw new Error(
          "Boundary collar exceeds maxLeaves before leaf allocation",
        );
    }
    const leaves: Map<
      string,
      IAutoMovieRecoveryChartCollar.IResult["leaves"][number]
    > = new Map();
    const roots: IRecoveryChartCollarRoot[] = [
      { id: "corner.bottom-left", bounds: [0, uL, 0, vD] },
      { id: "corner.bottom-right", bounds: [uR, 1, 0, vD] },
      { id: "corner.top-left", bounds: [0, uL, vU, 1] },
      { id: "corner.top-right", bounds: [uR, 1, vU, 1] },
      { id: "center", bounds: [uL, uR, vD, vU] },
    ];
    for (let side: number = 0; side < 4; side++)
      for (let i: number = 0; i + 1 < cuts[side]!.length; i++) {
        const a: number = cuts[side]![i]!,
          b: number = cuts[side]![i + 1]!;
        const bounds: [number, number, number, number] =
          side === 0
            ? [a, b, 0, vD]
            : side === 1
              ? [uR, 1, a, b]
              : side === 2
                ? [a, b, vU, 1]
                : [0, uL, a, b];
        roots.push({
          id: `${["bottom", "right", "top", "left"][side]}.${i}`,
          bounds,
        });
      }
    for (const root of roots) {
      if (
        root.bounds[0] >= root.bounds[1] ||
        root.bounds[2] >= root.bounds[3] ||
        leaves.has(root.id)
      )
        throw new Error(
          "The initial collar has overlapping identities or a nonpositive leaf",
        );
      leaves.set(root.id, {
        id: root.id,
        root: root.id,
        level: 0,
        bounds: root.bounds,
      });
    }
    if (leaves.size !== initialLeaves)
      throw new Error("The initial collar lost a required covering leaf");
    for (const split of input.splits ?? []) {
      if (!split || (split.axis !== 0 && split.axis !== 1))
        throw new Error(
          "A collar split needs a retained leaf, an axis and a global parameter",
        );
      const parent:
        | IAutoMovieRecoveryChartCollar.IResult["leaves"][number]
        | undefined = leaves.get(split.leaf);
      if (!parent)
        throw new Error(
          "A collar split addresses a missing or already split leaf",
        );
      const lowerSlot: number = 2 * split.axis,
        upperSlot: number = lowerSlot + 1;
      if (
        split.parameter <= parent.bounds[lowerSlot]! ||
        split.parameter >= parent.bounds[upperSlot]!
      )
        throw new Error(
          "A collar split must be representably inside its retained leaf",
        );
      if (leaves.size >= input.maxLeaves)
        throw new Error("A collar split exceeds maxLeaves");
      const lower: [number, number, number, number] = [...parent.bounds],
        upper: [number, number, number, number] = [...parent.bounds];
      lower[upperSlot] = split.parameter;
      upper[lowerSlot] = split.parameter;
      leaves.delete(parent.id);
      leaves.set(`${parent.id}.0`, {
        id: `${parent.id}.0`,
        root: parent.root,
        level: parent.level + 1,
        bounds: lower,
      });
      leaves.set(`${parent.id}.1`, {
        id: `${parent.id}.1`,
        root: parent.root,
        level: parent.level + 1,
        bounds: upper,
      });
    }
    return {
      frame: { uL, uR, vD, vU },
      leaves: [...leaves.values()],
      initialLeaves,
      diagnostics: [
        "Parameter rectangles preserve the unit domain; physical conditioning, boundary authorities and interface conformity are consumer responsibilities.",
      ],
    };
  }

  /**
   * Integrate physical-area weighted positions from affine source triangles
   * over a bounded, nonoverlapping unit-chart partition. Supply millimetre
   * positions, UV triangles and tensor knots or explicit leaves. Optional
   * physical-gradient observations carry the supplied exchange length in
   * millimetres. Invalid coverage or unresolved observation limits throw.
   */
  export function collectChartAreaObservations(
    input: IAutoMovieRecoveryChartAreaObservations.IInput,
  ): IAutoMovieRecoveryChartAreaObservations.IResult {
    if (
      input.maxObservations < 49 ||
      input.parameters.length !== input.verticesMm.length
    )
      throw new Error(
        "Aligned private observations and a positive quadrature budget are required",
      );
    if (
      input.physicalGradientLengthMm !== undefined &&
      input.physicalGradientLengthMm < 0
    )
      throw new Error(
        "The physical-gradient exchange length must be nonnegative",
      );
    for (const knots of [input.u, input.v])
      if (
        knots.length < 2 ||
        knots[0] !== 0 ||
        knots.at(-1) !== 1 ||
        knots.some((x: number, i: number): boolean => i > 0 && x <= knots[i - 1]!)
      )
        throw new Error("Increasing unit-chart tensor knots are required");
    const rectangles: readonly (readonly [number, number, number, number])[] =
      input.rectangles ??
      input.v
        .slice(0, -1)
        .flatMap((v: number, j: number): [number, number, number, number][] =>
          input.u
            .slice(0, -1)
            .map((u: number, i: number): [number, number, number, number] => [
              u,
              input.u[i + 1]!,
              v,
              input.v[j + 1]!,
            ]),
        );
    if (
      !rectangles.length ||
      rectangles.some(
        (r: readonly number[]): boolean =>
          r.length !== 4 ||
          0 > r[0]! ||
          r[0]! >= r[1]! ||
          r[1]! > 1 ||
          0 > r[2]! ||
          r[2]! >= r[3]! ||
          r[3]! > 1,
      )
    )
      throw new Error("Positive unit-chart rectangles are required");
    const cuts: number[] = [
      ...new Set(
        rectangles.flatMap((r: readonly number[]): number[] => [r[0]!, r[1]!]),
      ),
    ].sort((a: number, b: number): number => a - b);
    if (cuts[0] !== 0 || cuts.at(-1) !== 1)
      throw new Error("Observation rectangles do not cover the unit square");
    for (let i: number = 1; i < cuts.length; i++) {
      const intervals: readonly (readonly [number, number, number, number])[] =
        rectangles
          .filter(
            (r: readonly number[]): boolean =>
              r[0]! <= cuts[i - 1]! && r[1]! >= cuts[i]!,
          )
          .sort(
            (a: readonly number[], b: readonly number[]): number => a[2]! - b[2]!,
          );
      let previous: number = 0;
      for (const r of intervals) {
        if (r[2] !== previous)
          throw new Error("Observation rectangles overlap or leave an open gap");
        previous = r[3]!;
      }
      if (previous !== 1)
        throw new Error("Observation rectangles leave an uncovered stripe");
    }
    type Vertex = {
      uv: [number, number];
      point: Readonly<AutoMovieVector3Tuple>;
    };
    const nodes: readonly number[] = [
      0.025446043828620757, 0.12923440720030277, 0.2970774243113014, 0.5,
      0.7029225756886985, 0.8707655927996972, 0.9745539561713792,
    ];
    const weights: readonly number[] = [
      0.06474248308443485, 0.1398526957446383, 0.19091502525255946,
      0.2089795918367347, 0.19091502525255946, 0.1398526957446383,
      0.06474248308443485,
    ];
    function area(
      a: Readonly<AutoMovieVector3Tuple>,
      b: Readonly<AutoMovieVector3Tuple>,
      c: Readonly<AutoMovieVector3Tuple>,
    ): number {
      const x: number[] = b.map(
        (value: number, k: number): number => value - a[k]!,
      ),
        y: number[] = c.map(
          (value: number, k: number): number => value - a[k]!,
        );
      return (
        Math.hypot(
          x[1]! * y[2]! - x[2]! * y[1]!,
          x[2]! * y[0]! - x[0]! * y[2]!,
          x[0]! * y[1]! - x[1]! * y[0]!,
        ) / 2
      );
    }
    function clip(
      polygon: Vertex[],
      axis: number,
      bound: number,
      greater: boolean,
    ): Vertex[] {
      const output: Vertex[] = [];
      for (let i: number = 0; i < polygon.length; i++) {
        const a: Vertex = polygon[i]!,
          b: Vertex = polygon[(i + 1) % polygon.length]!;
        const insideA: boolean = greater
          ? a.uv[axis]! >= bound
          : a.uv[axis]! <= bound,
          insideB: boolean = greater
            ? b.uv[axis]! >= bound
            : b.uv[axis]! <= bound;
        if (insideA) output.push(a);
        if (insideA !== insideB) {
          const t: number = (bound - a.uv[axis]!) / (b.uv[axis]! - a.uv[axis]!);
          const uv: [number, number] = [
            a.uv[0] + t * (b.uv[0] - a.uv[0]),
            a.uv[1] + t * (b.uv[1] - a.uv[1]),
          ];
          uv[axis] = bound;
          output.push({
            uv,
            point: [
              a.point[0]! + t * (b.point[0]! - a.point[0]!),
              a.point[1]! + t * (b.point[1]! - a.point[1]!),
              a.point[2]! + t * (b.point[2]! - a.point[2]!),
            ],
          });
        }
      }
      return output;
    }
    const observations: IAutoMovieRecoveryChartFit.IInput["observations"][number][] =
      [];
    let sourceAreaMm2: number = 0,
      integratedAreaMm2: number = 0,
      children: number = 0,
      maximumRelativeAreaDiscrepancy: number = 0;
    for (const triangle of input.triangles) {
      const source: Vertex[] = triangle.map((id: number): Vertex => {
        if (id < 0 || id >= input.verticesMm.length)
          throw new Error("Private source triangle address is invalid");
        const uv: readonly number[] = input.parameters[id]!,
          point: Readonly<AutoMovieVector3Tuple> = input.verticesMm[id]!;
        if (uv.length !== 2 || uv.some((x: number): boolean => x < 0 || x > 1))
          throw new Error("Unit-chart source observations are required");
        return { uv: [uv[0]!, uv[1]!], point };
      });
      const determinant: number =
        (source[1]!.uv[0] - source[0]!.uv[0]) *
          (source[2]!.uv[1] - source[0]!.uv[1]) -
        (source[1]!.uv[1] - source[0]!.uv[1]) *
          (source[2]!.uv[0] - source[0]!.uv[0]);
      const sourceArea: number = area(
        source[0]!.point,
        source[1]!.point,
        source[2]!.point,
      );
      if (determinant <= 0 || sourceArea <= 0)
        throw new Error(
          "Positive private UV and physical source triangles are required for area fitting",
        );
      sourceAreaMm2 += sourceArea;
      let retainedArea: number = 0,
        retainedChildren: number = 0;
      const minimum: number[] = [0, 1].map((k: number): number =>
        Math.min(...source.map((p: Vertex): number => p.uv[k]!)),
      ),
        maximum: number[] = [0, 1].map((k: number): number =>
          Math.max(...source.map((p: Vertex): number => p.uv[k]!)),
        );
      for (let patch: number = 0; patch < rectangles.length; patch++) {
        const [u0, u1, v0, v1]: readonly [number, number, number, number] =
          rectangles[patch]!;
        if (
          maximum[0]! <= u0 ||
          minimum[0]! >= u1 ||
          maximum[1]! <= v0 ||
          minimum[1]! >= v1
        )
          continue;
        const physicalJet:
          | IAutoMovieRecoveryChartPhysicalJet.IResult
          | undefined = input.physicalGradientLengthMm
          ? AutoMovieRecoveryObservation.createChartPhysicalJet({
              pointsMm: [source[0]!.point, source[1]!.point, source[2]!.point],
              parameters: [source[0]!.uv, source[1]!.uv, source[2]!.uv],
              bounds: [u0, u1, v0, v1],
              lengthMm: input.physicalGradientLengthMm,
            })
          : undefined;
        let polygon: Vertex[] = clip(source, 0, u0, true);
        polygon = clip(polygon, 0, u1, false);
        polygon = clip(polygon, 1, v0, true);
        polygon = clip(polygon, 1, v1, false);
        for (let k: number = 1; k + 1 < polygon.length; k++) {
          const a: Vertex = polygon[0]!,
            b: Vertex = polygon[k]!,
            c: Vertex = polygon[k + 1]!;
          const childArea: number = area(a.point, b.point, c.point);
          if (childArea === 0) continue;
          if (childArea <= 0)
            throw new Error("Clipped observation area is not representable");
          if (observations.length + 49 > input.maxObservations)
            throw new Error(
              "Private chart area-observation budget exhausted before fitting",
            );
          children++;
          retainedChildren++;
          integratedAreaMm2 += childArea;
          retainedArea += childArea;
          for (let r: number = 0; r < 7; r++)
            for (let s: number = 0; s < 7; s++) {
              const x: number = nodes[r]!,
                y: number = nodes[s]!,
                beta: number = x * (1 - y),
                gamma: number = x * y;
              const uv: number[] = [0, 1].map(
                (axis: number): number =>
                  a.uv[axis]! +
                  beta * (b.uv[axis]! - a.uv[axis]!) +
                  gamma * (c.uv[axis]! - a.uv[axis]!),
              );
              const pointMm: Readonly<AutoMovieVector3Tuple> = [
                a.point[0]! +
                  beta * (b.point[0]! - a.point[0]!) +
                  gamma * (c.point[0]! - a.point[0]!),
                a.point[1]! +
                  beta * (b.point[1]! - a.point[1]!) +
                  gamma * (c.point[1]! - a.point[1]!),
                a.point[2]! +
                  beta * (b.point[2]! - a.point[2]!) +
                  gamma * (c.point[2]! - a.point[2]!),
              ];
              const weight: number =
                2 * childArea * x * weights[r]! * weights[s]!;
              if (weight <= 0)
                throw new Error(
                  "A positive source-area quadrature weight is not representable",
                );
              observations.push({
                patch,
                u: (uv[0]! - u0) / (u1 - u0),
                v: (uv[1]! - v0) / (v1 - v0),
                pointMm,
                weight,
                physicalJet,
              });
            }
        }
      }
      if (!retainedChildren)
        throw new Error(
          "A positive source triangle lost all representable interior observations",
        );
      maximumRelativeAreaDiscrepancy = Math.max(
        maximumRelativeAreaDiscrepancy,
        Math.abs(retainedArea - sourceArea) / sourceArea,
      );
    }
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    if (
      !observations.length ||
      sourceAreaMm2 === Infinity ||
      integratedAreaMm2 === Infinity
    )
      throw new Error("Positive source-area coverage is required");
    return {
      observations,
      sourceAreaMm2,
      integratedAreaMm2,
      children,
      maximumRelativeAreaDiscrepancy,
    };
  }

  /**
   * Iterate the selected chart receipts after the common boundary-network pass.
   *
   * Keep the supplied source arrays and boundary owner valid until the iterator
   * finishes. If the shared network fails, each chart tries its own network.
   * Read the receipt's `type` for network refusal, local fit refusal or a
   * retained fit. A fit's qualification and shared-boundary continuity remain
   * independent.
   */
  export function* assembleChartBatch(
    input: IAutoMovieRecoveryChartBatch.IInput,
  ): Generator<IAutoMovieRecoveryChartBatch.IResult, void, void> {
    yield* RecoveryChartBatch(input);
  }

  /**
   * Yield one chart position row and, when supplied, its two physical-gradient
   * rows. Pass unit-square UV, millimetre targets and nonzero tangent
   * operators. An out-of-chart observation or zero operator throws when
   * requested. Earlier valid rows remain available to the caller.
   */
  export function* streamChartFitRows(
    sample: IAutoMovieRecoveryChartFitRows.ISample,
  ): Generator<IAutoMovieRecoveryChartFitRows.IRow, void, void> {
    yield* RecoveryChartFitRows(sample);
  }

  /**
   * Assemble fitted chart coefficients through the declared shared boundary
   * registry. A common oriented boundary interval reuses its coefficient IDs,
   * including reversed uses. Records list unmatched spans when neighboring
   * partitions differ. Conflicting values at one declared address throw.
   */
  export function assembleRecoveryChart(
    charts: IAutoMovieRecoveryChartAssembly.ICharts,
  ): IAutoMovieRecoveryChartAssembly.IResult {
    if (
      charts.length &&
      charts.every(
        (chart: (typeof charts)[number]): boolean =>
          chart.leafLayout !== undefined,
      )
    )
      return AutoMovieRecoveryObservation.assembleChartLeaf(
        charts.map(
          (
            chart: (typeof charts)[number],
          ): IAutoMovieRecoveryChartLeafAssembly.ICharts[number] => ({
            ...chart,
            leafLayout: chart.leafLayout!,
          }),
        ),
      );
    const controlsMm: Readonly<AutoMovieVector3Tuple>[] = [],
      patches: IRecoveryChartAssemblyPatch[] = [],
      diagnostics: string[] = [];
    const ids: Map<string, number> = new Map(),
      spans: Map<string, IRecoveryChartAssemblySpansEntry> = new Map(),
      boundaryUses: Map<string, number> = new Map(),
      endpoints: Map<string, Readonly<AutoMovieVector3Tuple>> = new Map();
    let maximumCanonicalRestrictionDifferenceMm: number = 0;
    function install(
      key: string,
      point: Readonly<AutoMovieVector3Tuple>,
    ): number {
      const existing: number | undefined = ids.get(key);
      if (existing !== undefined) {
        const old: Readonly<AutoMovieVector3Tuple> = controlsMm[existing]!;
        if (old.some((x: number, k: number): boolean => x !== point[k]))
          throw new Error(
            "One declared canonical coefficient has conflicting values",
          );
        return existing;
      }
      const id: number = controlsMm.length;
      controlsMm.push(point);
      ids.set(key, id);
      return id;
    }
    for (const chart of charts) {
      const nu: number = chart.partition.u.length - 1,
        nv: number = chart.partition.v.length - 1,
        stride: number = 3 * nu + 1,
        local: number[] = new Array<number>(chart.controlsMm.length).fill(-1);
      if (
        chart.boundaries.length !== 4 ||
        chart.controlsMm.length !== stride * (3 * nv + 1)
      )
        throw new Error(
          "A fitted tensor chart and four complete boundary authorities are required",
        );
      for (let side: number = 0; side < 4; side++) {
        const binding: (typeof chart.boundaries)[number] =
            chart.boundaries[side]!,
          knots: readonly number[] =
            side === 0 || side === 2 ? chart.partition.u : chart.partition.v;
        function canonicalParameter(value: number): number {
          const own: number = binding.knots.indexOf(value);
          return own < 0
            ? binding.reversed
              ? 1 - value
              : value
            : binding.canonicalKnots[
                binding.reversed ? binding.knots.length - 1 - own : own
              ]!;
        }
        function endpoint(parameter: number): Readonly<AutoMovieVector3Tuple> {
          const key: string = `${binding.id}.at.${parameter}`,
            previous: Readonly<AutoMovieVector3Tuple> | undefined =
              endpoints.get(key);
          if (previous) return previous;
          const knot: number = binding.canonicalKnots.indexOf(parameter),
            which: number =
              parameter === 1
                ? binding.canonicalKnots.length - 2
                : binding.canonicalKnots.findIndex(
                    (end: number, i: number): boolean => i > 0 && parameter < end,
                  ) - 1;
          const original: AutoMovieCubicBezierControls3 =
              binding.canonicalCurve.spans[which]!,
            localParameter: number =
              (parameter - binding.canonicalKnots[which]!) /
              (binding.canonicalKnots[which + 1]! -
                binding.canonicalKnots[which]!);
          const point: Readonly<AutoMovieVector3Tuple> =
            knot >= 0
              ? parameter === 1
                ? original[3]
                : original[0]
              : AutoMovieEngineBernsteinSubdivision64.split(
                  original.map(
                    (
                      p: Readonly<AutoMovieVector3Tuple>,
                    ): [number, number, number] => [p[0], p[1], p[2]],
                  ),
                  localParameter,
                )[0][3]!;
          endpoints.set(key, point);
          return point;
        }
        boundaryUses.set(binding.id, (boundaryUses.get(binding.id) ?? 0) + 1);
        for (let interval: number = 0; interval + 1 < knots.length; interval++) {
          const a: number = canonicalParameter(
            knots[binding.reversed ? interval + 1 : interval]!,
          ),
            b: number = canonicalParameter(
              knots[binding.reversed ? interval : interval + 1]!,
            ),
            key: string = `${binding.id}:${a}:${b}`;
          let span: IRecoveryChartAssemblySpan | undefined = spans.get(key);
          if (!span) {
            const which: number =
              a === 1
                ? binding.canonicalKnots.length - 2
                : binding.canonicalKnots.findIndex(
                    (end: number, i: number): boolean => i > 0 && a < end,
                  ) - 1;
            const start: number = binding.canonicalKnots[which]!,
              end: number = binding.canonicalKnots[which + 1]!;
            if (a < start || b > end || b <= a)
              throw new Error(
                "A canonical boundary interval crosses an unregistered coefficient knot",
              );
            const restricted: AutoMovieVector3Tuple[] =
              AutoMovieEngineBernsteinSubdivision64.restrict(
                binding.canonicalCurve.spans[which]!.map(
                  (
                    point: Readonly<AutoMovieVector3Tuple>,
                  ): [number, number, number] => [point[0], point[1], point[2]],
                ),
                (a - start) / (end - start),
                (b - start) / (end - start),
              );

            // Restricting a cubic span keeps its four controls.
            const raw: AutoMovieCubicBezierControls3 = [
              restricted[0]!,
              restricted[1]!,
              restricted[2]!,
              restricted[3]!,
            ];
            const net: AutoMovieCubicBezierControls3 = [
              endpoint(a),
              raw[1],
              raw[2],
              endpoint(b),
            ];
            span = { net, uses: 0, boundary: binding.id };
            spans.set(key, span);
          }
          span.uses++;
          for (let k: number = 0; k < 4; k++) {
            const canonical: number = binding.reversed ? 3 - k : k,
              point: Readonly<AutoMovieVector3Tuple> = span.net[canonical]!,
              at: number =
                side === 0
                  ? 3 * interval + k
                  : side === 2
                    ? 3 * nv * stride + 3 * interval + k
                    : side === 1
                      ? (3 * interval + k) * stride + 3 * nu
                      : (3 * interval + k) * stride;
            const parameter: number = canonical === 0 ? a : b;
            const corner: string | undefined =
              k === 0 && interval === 0
                ? binding.corners[0]
                : k === 3 && interval + 2 === knots.length
                  ? binding.corners[1]
                  : undefined;
            const controlKey: string =
              corner ??
              (canonical === 0 || canonical === 3
                ? `${binding.id}.at.${parameter}`
                : `${key}.handle.${canonical}`);
            const old: Readonly<AutoMovieVector3Tuple> = chart.controlsMm[at]!;
            maximumCanonicalRestrictionDifferenceMm = Math.max(
              maximumCanonicalRestrictionDifferenceMm,
              Math.hypot(old[0] - point[0], old[1] - point[1], old[2] - point[2]),
            );
            local[at] = install(controlKey, point);
          }
        }
      }
      for (const patch of chart.patches)
        patches.push({
          id: patch.id,
          controlIds: patch.controlIds.map((id: number): number => {
            if (local[id]! < 0)
              local[id] = install(
                `${chart.name}.interior.${id}`,
                chart.controlsMm[id]!,
              );
            return local[id]!;
          }),
        });
    }
    const sharedBoundarySpans: number = [...spans.values()].filter(
      (span: { uses: number }): boolean => span.uses > 1,
    ).length,
      unmatchedBoundarySpans: number = [...spans.values()].filter(
        (span: { uses: number; boundary: string }): boolean =>
          span.uses === 1 && boundaryUses.get(span.boundary)! > 1,
      ).length;
    if (unmatchedBoundarySpans)
      diagnostics.push(
        `${unmatchedBoundarySpans} shared analytic boundary spans have unmatched tessellation partitions; coarse/fine edge samples remain unqualified`,
      );
    if (maximumCanonicalRestrictionDifferenceMm > 0)
      diagnostics.push(
        `Canonical boundary restriction changes fitted tensor boundary controls by at most ${maximumCanonicalRestrictionDifferenceMm} mm; add this binary64 estimate to reported observation residuals`,
      );
    return {
      controlsMm,
      patches,
      diagnostics,
      maximumCanonicalRestrictionDifferenceMm,
      sharedBoundarySpans,
      unmatchedBoundarySpans,
    };
  }

  /**
   * Create a boundary owner for one fit policy in millimetres. For each
   * declared physical path, return a fitted cubic and its normalized phase
   * registration. Reversed paths share the canonical fit. A conflicting
   * measurement for an existing path throws. Keep the owner alive across all
   * chart requests in the selected network.
   */
  export function createChartBoundary(
    policy: IAutoMovieRecoveryChartBoundary.IPolicy,
  ): IAutoMovieRecoveryChartBoundary.IResult {
    type Value = {
      id: string;
      points: readonly Readonly<AutoMovieVector3Tuple>[];
      fit: IAutoMoviePolylineFit;
      parameters: number[];
      knots: number[];
    };
    const registry: Map<string, Value> = new Map();
    const corners: Map<string, IRecoveryChartBoundaryCornersEntry> = new Map();
    if (policy.cornerDegrees <= 0 || policy.cornerDegrees >= 180)
      throw new Error(
        "Boundary corner policy must lie strictly between zero and 180 degrees",
      );
    const get: IAutoMovieRecoveryChartBoundary.IResult["get"] = (
      word: readonly string[],
      pointsMm: readonly Readonly<AutoMovieVector3Tuple>[],
    ): IAutoMovieRecoveryChartBoundary.IFittedBoundary => {
      if (
        word.length !== pointsMm.length ||
        word.length < 2 ||
        word.some((id: string): boolean => !id)
      )
        throw new Error(
          "A complete private boundary word and physical observations are required",
        );
      const forward: string = JSON.stringify(word),
        backward: string = JSON.stringify([...word].reverse()),
        reversed: boolean = backward < forward,
        key: string = reversed ? backward : forward;
      const points: Readonly<AutoMovieVector3Tuple>[] = reversed
        ? [...pointsMm].reverse()
        : [...pointsMm];
      function registerCorner(i: number): string {
        const previous: IRecoveryChartBoundaryPrevious | undefined = corners.get(
          word[i]!,
        );
        if (
          previous &&
          previous.point.some(
            (x: number, k: number): boolean => x !== pointsMm[i]![k],
          )
        )
          throw new Error(
            "One private corner identity has conflicting physical observations",
          );
        const corner: IRecoveryChartBoundaryCorner = previous ?? {
          id: `corner.${corners.size}`,
          point: pointsMm[i]!,
        };
        corners.set(word[i]!, corner);
        return corner.id;
      }
      const cornerIds: [string, string] = [
        registerCorner(0),
        registerCorner(word.length - 1),
      ];
      let value: Value | undefined = registry.get(key);
      if (
        value &&
        value.points.some(
          (point: Readonly<AutoMovieVector3Tuple>, i: number): boolean =>
            point.some((x: number, k: number): boolean => x !== points[i]![k]),
        )
      )
        throw new Error(
          "One private boundary identity has conflicting physical observations",
        );
      if (!value) {
        const corners: number[] = [],
          accepted: IRecoveryChartBoundaryAcceptedItem[] = [];
        for (let i: number = 1; i + 1 < points.length; i++) {
          const a: number[] = points[i]!.map(
            (x: number, k: number): number => x - points[i - 1]![k]!,
          ),
            b: number[] = points[i + 1]!.map(
              (x: number, k: number): number => x - points[i]![k]!,
            );
          const denominator: number = Math.hypot(...a) * Math.hypot(...b);
          // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
          if (denominator <= 0 || denominator === Infinity)
            throw new Error(
              "A private boundary observation edge is collapsed or unrepresentable",
            );
          const cosine: number =
            a.reduce(
              (sum: number, x: number, k: number): number => sum + x * b[k]!,
              0,
            ) / denominator;
          if (
            (Math.acos(Math.max(-1, Math.min(1, cosine))) * 180) / Math.PI >=
            policy.cornerDegrees
          )
            corners.push(i);
        }
        const id: string = `boundary.${registry.size}`,
          fit: IAutoMoviePolylineFit = AutoMovieRecoveryBezierFit.fit(
            {
              name: id,
              pointsMm: points,
              closed: false,
              corners,
              toleranceMm: policy.toleranceMm,
              maxSpans: policy.maxSpans,
              parameterization: "chord",
            },
            (
              span: number,
              first: number,
              last: number,
              parameters: readonly number[],
            ): void => {
              accepted.push({ span, first, last, parameters });
            },
          );
        const total: number = fit.curve.phaseIntervals.reduce(
          (sum: number, width: number): number => sum + width,
          0,
        ),
          knots: number[] = [0];
        for (const width of fit.curve.phaseIntervals)
          knots.push(knots.at(-1)! + width / total);
        knots[knots.length - 1] = 1;
        const parameters: number[] = new Array(points.length).fill(NaN);
        for (const row of accepted)
          for (let i: number = row.first; i <= row.last; i++)
            parameters[i] =
              knots[row.span]! +
              (knots[row.span + 1]! - knots[row.span]!) *
                row.parameters[i - row.first]!;
        parameters[0] = 0;
        parameters[parameters.length - 1] = 1;
        if (
          parameters.some(
            (x: number, i: number): boolean => i > 0 && x <= parameters[i - 1]!,
          )
        )
          throw new Error(
            "The canonical boundary correspondence is not a strict normalized chart",
          );
        value = { id, points, fit, parameters, knots };
        registry.set(key, value);
      }
      const knots: number[] = reversed
        ? [...value.knots].reverse().map((x: number): number => 1 - x)
        : [...value.knots];
      const curve: IAutoMovieCubicBezierCurve64 = {
        ...value.fit.curve,
        phaseUnit: "normalized",
        phaseIntervals: knots
          .slice(1)
          .map((end: number, i: number): number => end - knots[i]!),
        spans: reversed
          ? [...value.fit.curve.spans]
              .reverse()
              .map(
                (
                  span: AutoMovieCubicBezierControls3,
                ): AutoMovieCubicBezierControls3 => [
                  span[3],
                  span[2],
                  span[1],
                  span[0],
                ],
              )
          : value.fit.curve.spans,
      };
      const canonicalCurve: IAutoMovieCubicBezierCurve64 = {
        ...value.fit.curve,
        phaseUnit: "normalized",
        phaseIntervals: value.knots
          .slice(1)
          .map((end: number, i: number): number => end - value.knots[i]!),
      };
      return {
        id: value.id,
        reversed,
        corners: cornerIds,
        fit: { ...value.fit, curve },
        parameters: reversed
          ? [...value.parameters].reverse().map((x: number): number => 1 - x)
          : [...value.parameters],
        knots,
        canonicalCurve,
        canonicalKnots: [...value.knots],
      };
    };
    return { get, size: (): number => registry.size };
  }

  /**
   * Insert registered base-edge cuts into the copied chart banks. Use registry
   * state from the same boundary selection. Preserve original triangle order
   * where faces are split and return the maximum measured point displacement in
   * millimetres. Invalid ancestry, reversed incidence or a collapsed refined
   * triangle throws.
   */
  export function augmentChartBoundaryNetwork(
    input: IAutoMovieRecoveryChartBoundaryNetwork.IInput,
    context: IAutoMovieRecoveryChartBoundaryNetworkRegistry.IResult,
  ): number {
    const {
      cuts,
      insertionKeys,
      declaredPoints,
      charts,
      orderedCuts,
      diagnostics,
      normal,
      indexed,
      blend,
    }: IAutoMovieRecoveryChartBoundaryNetworkRegistry.IResult = context;
    let {
      maximumPointChange,
    }: IAutoMovieRecoveryChartBoundaryNetworkRegistry.IResult = context;
    function coherent(
      n: Readonly<AutoMovieVector3Tuple>,
      before: Readonly<AutoMovieVector3Tuple>,
    ): boolean {
      const a: number = Math.hypot(...n),
        b: number = Math.hypot(...before);
      // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
      return (
        a > 0 &&
        b > 0 &&
        a !== Infinity &&
        b !== Infinity &&
        n.reduce(
          (sum: number, value: number, k: number): number =>
            sum + (value / a) * (before[k]! / b),
          0,
        ) > 0
      );
    }
    for (let c: number = 0; c < charts.length; c++) {
      const chart: (typeof charts)[number] = charts[c]!,
        source: (typeof input.charts)[number] = input.charts[c]!;
      const incidence: Map<string, Set<number>> = new Map();
      function update(
        triangle: readonly [number, number, number],
        face: number,
        add: boolean,
      ): void {
        for (let k: number = 0; k < 3; k++) {
          const key: string = indexed(triangle[k]!, triangle[(k + 1) % 3]!);
          if (!incidence.has(key)) incidence.set(key, new Set());
          if (add) incidence.get(key)!.add(face);
          else incidence.get(key)!.delete(face);
        }
      }
      let originalArea: number = 0,
        missingBanks: number = 0;
      const originalNormals: Readonly<AutoMovieVector3Tuple>[] = [];
      for (let face: number = 0; face < chart.triangles.length; face++) {
        const t: [number, number, number] = chart.triangles[face]!;
        if (
          t.length !== 3 ||
          new Set(t).size !== 3 ||
          t.some((id: number): boolean => id < 0 || id >= chart.verticesMm.length)
        )
          throw new Error("Private triangle identities are invalid");
        const n: Readonly<AutoMovieVector3Tuple> = normal(
          source.verticesMm[t[0]]!,
          source.verticesMm[t[1]]!,
          source.verticesMm[t[2]]!,
        );
        originalNormals.push(n);
        const area: number = Math.hypot(...n) / 2;
        if (area <= 0)
          throw new Error(
            "Private source triangle area is collapsed or unrepresentable",
          );
        originalArea += area;
        update(t, face, true);
      }
      for (let i: number = 0; i < chart.physicalKeys.length; i++) {
        const key: string = chart.physicalKeys[i]!,
          ancestry: IRecoveryChartBoundaryNetworkAugmentAncestry | undefined =
            insertionKeys.get(key);
        if (ancestry) {
          const cut: IAutoMovieRecoveryBoundaryCut = cuts
              .get(ancestry.base)!
              .values.get(ancestry.fraction)!,
            point: Readonly<AutoMovieVector3Tuple> = chart.verticesMm[i]!;
          if (
            ![cut.point, ...declaredPoints.get(key)!].some(
              (allowed: Readonly<AutoMovieVector3Tuple>): boolean =>
                allowed.every((v: number, k: number): boolean => v === point[k]),
            )
          )
            throw new Error(
              "An existing inserted vertex contradicts its declared physical observation",
            );
          maximumPointChange = Math.max(
            maximumPointChange,
            Math.hypot(
              ...point.map((v: number, k: number): number => v - cut.point[k]!),
            ),
          );
          chart.verticesMm[i] = [...cut.point];
          chart.physicalKeys[i] = cut.key;
        }
      }
      for (let face: number = 0; face < chart.triangles.length; face++) {
        const t: [number, number, number] = chart.triangles[face]!;
        if (
          !coherent(
            normal(
              chart.verticesMm[t[0]]!,
              chart.verticesMm[t[1]]!,
              chart.verticesMm[t[2]]!,
            ),
            originalNormals[face]!,
          )
        )
          throw new Error(
            "Canonical point ownership collapsed or reversed an original private triangle",
          );
      }
      for (const [base, authority] of cuts) {
        let found: boolean = false;
        function phase(key: string): number | undefined {
          return key === authority.endpoints[0]
            ? 0
            : key === authority.endpoints[1]
              ? 1
              : insertionKeys.get(key)?.base === base
                ? insertionKeys.get(key)!.fraction
                : undefined;
        }
        for (const cut of orderedCuts.get(base)!) {
          for (const side of chart.sides)
            for (let at: number = 0; at + 1 < side.length; at++) {
              const a: number = side[at]!,
                b: number = side[at + 1]!,
                qa: number | undefined = phase(chart.physicalKeys[a]!),
                qb: number | undefined = phase(chart.physicalKeys[b]!);
              if (qa === undefined || qb === undefined) continue;
              if (qa === qb)
                throw new Error(
                  "A declared base-edge bank collapses its physical phase",
                );
              found = true;
              if (
                cut.fraction <= Math.min(qa, qb) ||
                cut.fraction >= Math.max(qa, qb)
              )
                continue;
              const rows: Set<number> | undefined = incidence.get(
                indexed(a, b),
              );
              if (!rows || rows.size !== 1)
                throw new Error(
                  "A quarter-cut bank lacks one unique boundary triangle",
                );
              const face: number = [...rows][0]!,
                old: [number, number, number] = chart.triangles[face]!,
                position: number = old.findIndex(
                  (id: number, i: number): boolean =>
                    (id === a && old[(i + 1) % 3] === b) ||
                    (id === b && old[(i + 1) % 3] === a),
                );
              if (position < 0)
                throw new Error(
                  "A private subdivision lost its incident triangle edge",
                );
              const first: number = old[position]!,
                last: number = old[(position + 1) % 3]!,
                opposite: number = old[(position + 2) % 3]!,
                id: number = chart.verticesMm.length;
              const local: number = (cut.fraction - qa) / (qb - qa);
              if (local <= 0 || local >= 1)
                throw new Error("A bank-local cut has no representable phase");
              const prior: Readonly<AutoMovieVector3Tuple> = blend(
                chart.verticesMm[a]!,
                chart.verticesMm[b]!,
                local,
              );
              maximumPointChange = Math.max(
                maximumPointChange,
                Math.hypot(
                  ...prior.map(
                    (v: number, k: number): number => v - cut.point[k]!,
                  ),
                ),
              );
              chart.verticesMm.push([...cut.point]);
              chart.physicalKeys.push(cut.key);
              const children: [number, number, number][] = [
                [first, id, opposite],
                [id, last, opposite],
              ],
                oldNormal: Readonly<AutoMovieVector3Tuple> = normal(
                  chart.verticesMm[old[0]]!,
                  chart.verticesMm[old[1]]!,
                  chart.verticesMm[old[2]]!,
                );
              for (const child of children)
                if (
                  !coherent(
                    normal(
                      chart.verticesMm[child[0]]!,
                      chart.verticesMm[child[1]]!,
                      chart.verticesMm[child[2]]!,
                    ),
                    oldNormal,
                  )
                )
                  throw new Error(
                    "A conforming boundary split collapsed or reversed a private triangle",
                  );
              update(old, face, false);
              chart.triangles[face] = children[0]!;
              update(children[0]!, face, true);
              update(children[1]!, chart.triangles.length, true);
              chart.triangles.push(children[1]!);
              side.splice(at + 1, 0, id);
              at++;
            }
        }
        if (!found) missingBanks++;
      }
      let finalArea: number = 0;
      const sideEdges: Set<string> = new Set();
      for (const side of chart.sides)
        for (let i: number = 0; i + 1 < side.length; i++) {
          const key: string = indexed(side[i]!, side[i + 1]!);
          if (sideEdges.has(key) || incidence.get(key)?.size !== 1)
            throw new Error(
              "Augmented side incidence is duplicated or is not a private boundary",
            );
          sideEdges.add(key);
        }
      for (const [key, faces] of incidence)
        if ((faces.size === 1 && !sideEdges.has(key)) || faces.size > 2)
          throw new Error(
            "Private triangle boundary is missing from the four sides or nonmanifold",
          );
      for (const t of chart.triangles) {
        const area: number =
          Math.hypot(
            ...normal(
              chart.verticesMm[t[0]]!,
              chart.verticesMm[t[1]]!,
              chart.verticesMm[t[2]]!,
            ),
          ) / 2;
        if (area <= 0)
          throw new Error("Augmented private triangle area is unrepresentable");
        finalArea += area;
      }
      if (missingBanks)
        diagnostics.push(
          `${chart.name}: no registered subdivision-chain bank for ${missingBanks} base authorities; no connections fabricated`,
        );
      diagnostics.push(
        `${chart.name}: sourceAreaBeforeMm2=${originalArea}; sourceAreaAfterMm2=${finalArea}; differenceMm2=${finalArea - originalArea}`,
      );
    }

    return maximumPointChange;
  }

  /**
   * Bind the augmented chart sides to fitted maximal physical arcs. Supply the
   * same registered selection used for augmentation. Return each oriented side
   * with piece authority and normalized phase. Ambiguous or collapsed graph
   * segments throw.
   */
  export function bindChartBoundaryNetwork(
    input: IAutoMovieRecoveryChartBoundaryNetwork.IInput,
    context: IAutoMovieRecoveryChartBoundaryNetworkRegistry.IResult,
  ): IAutoMovieRecoveryChartBoundaryNetwork.IResult {
    const {
      points,
      charts,
      canonicalBreaks,
      diagnostics,
      maximumPointChange,
      pair,
      compare,
    }: IAutoMovieRecoveryChartBoundaryNetworkRegistry.IResult = context;
    const graph: Map<string, IRecoveryChartBoundaryNetworkBindingsGraphEntry> =
        new Map(),
      neighbors: Map<string, Set<string>> = new Map();
    for (const chart of charts)
      for (const side of chart.sides)
        for (let i: number = 0; i + 1 < side.length; i++) {
          const a: string = chart.physicalKeys[side[i]!]!,
            b: string = chart.physicalKeys[side[i + 1]!]!,
            key: string = pair(a, b);
          if (a === b)
            throw new Error("A physical boundary graph edge is collapsed");
          if (!graph.has(key)) graph.set(key, { a, b, charts: new Set() });
          graph.get(key)!.charts.add(chart.name);
          for (const [first, last] of [
            [a, b],
            [b, a],
          ]) {
            if (!neighbors.has(first!)) neighbors.set(first!, new Set());
            neighbors.get(first!)!.add(last!);
          }
        }
    for (const [key, adjacent] of neighbors) {
      const labels: Set<string> = new Set(
        [...adjacent].map((other: string): string =>
          JSON.stringify([...graph.get(pair(key, other))!.charts].sort(compare)),
        ),
      );
      if (adjacent.size !== 2 || labels.size !== 1) canonicalBreaks.add(key);
    }
    const examined: Set<string> = new Set(),
      anchors: Set<string> = new Set();
    function follow(first: string, next: string): string[] {
      const word: string[] = [first];
      let previous: string = first,
        current: string = next;
      while (true) {
        const key: string = pair(previous, current);
        if (examined.has(key))
          throw new Error("Boundary anchor traversal revisited a physical edge");
        examined.add(key);
        word.push(current);
        if (current === first || canonicalBreaks.has(current)) return word;
        const choices: string[] = [...neighbors.get(current)!].filter(
          (value: string): boolean => value !== previous,
        );
        if (choices.length !== 1)
          throw new Error("Boundary anchor traversal has ambiguous continuation");
        previous = current;
        current = choices[0]!;
      }
    }
    for (const first of [...canonicalBreaks].sort(compare))
      for (const next of [...(neighbors.get(first) ?? [])].sort(compare)) {
        if (examined.has(pair(first, next))) continue;
        const word: string[] = follow(first, next);
        if (word.at(-1) === first) {
          const interior: string[] = [...new Set(word.slice(1, -1))].sort(
            compare,
          );
          if (!interior.length)
            throw new Error(
              "A junction-return boundary has no distinct observed anchor",
            );
          anchors.add(interior[0]!);
        }
      }
    for (const [key, edge] of graph) {
      if (examined.has(key)) continue;
      const word: string[] = follow(edge.a, edge.b);
      if (word.at(-1) !== word[0])
        throw new Error(
          "An unanchored boundary chain does not form a closed cycle",
        );
      const unique: string[] = [...new Set(word.slice(0, -1))].sort(compare);
      if (unique.length < 2)
        throw new Error(
          "A closed boundary cycle has fewer than two distinct observed anchors",
        );
      anchors.add(unique[0]!);
      anchors.add(unique[1]!);
    }
    for (const anchor of anchors) canonicalBreaks.add(anchor);
    if (anchors.size)
      diagnostics.push(
        `Added ${anchors.size} stable-key existing-observation anchors to closed or junction-return boundary chains; all physical graph edges retained`,
      );
    const visited: Set<string> = new Set(),
      edgeArc: Map<string, number> = new Map(),
      arcs: IRecoveryChartBoundaryNetworkBindingsArc[] = [];
    for (const firstEdge of [...graph.keys()].sort(compare)) {
      if (visited.has(firstEdge)) continue;
      const edge: IRecoveryChartBoundaryNetworkBindingsGraphEntry =
        graph.get(firstEdge)!;
      const possible: string[] = [edge.a, edge.b]
        .filter((key: string): boolean => canonicalBreaks.has(key))
        .sort(compare);
      if (!possible.length) continue;
      const word: string[] = [possible[0]!];
      let previous: string = possible[0]!,
        current: string = previous === edge.a ? edge.b : edge.a;
      while (true) {
        const key: string = pair(previous, current);
        if (visited.has(key))
          throw new Error(
            "A maximal boundary arc revisited an owned physical edge",
          );
        visited.add(key);
        word.push(current);
        if (canonicalBreaks.has(current)) break;
        const next: string[] = [...neighbors.get(current)!].filter(
          (key: string): boolean => key !== previous,
        );
        if (next.length !== 1)
          throw new Error("A maximal arc has ambiguous continuation");
        previous = current;
        current = next[0]!;
      }
      if (word[0] === word.at(-1))
        throw new Error(
          "A closed boundary arc lacks distinct observed-anchor breaks",
        );
      if (JSON.stringify([...word].reverse()) < JSON.stringify(word))
        word.reverse();
      let length: number = 0;
      for (let i: number = 0; i + 1 < word.length; i++) {
        const part: number = Math.hypot(
          ...points
            .get(word[i + 1]!)!
            .map((v: number, k: number): number => v - points.get(word[i]!)![k]!),
        );
        // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
        if (part <= 0 || part === Infinity || length + part <= length)
          throw new Error(
            "Arc physical polyline length is not strict and finite",
          );
        length += part;
        edgeArc.set(pair(word[i]!, word[i + 1]!), arcs.length);
      }
      arcs.push({
        word,
        length,
        boundary: input.owner.get(
          word,
          word.map(
            (key: string): Readonly<AutoMovieVector3Tuple> => points.get(key)!,
          ),
        ),
      });
    }
    if (visited.size !== graph.size)
      throw new Error("A boundary component lacks complete open-arc ownership");
    for (const chart of charts)
      for (let s: number = 0; s < 4; s++) {
        interface ISelectedItem {
          arc: (typeof arcs)[number];
          reverse: boolean;
        }
        const side: number[] = chart.sides[s]!,
          pieces: IRecoveryChartBoundaryNetworkBindingsPiece[] = [],
          selected: ISelectedItem[] = [];
        for (let at: number = 0; at + 1 < side.length; ) {
          const first: string = chart.physicalKeys[side[at]!]!,
            second: string = chart.physicalKeys[side[at + 1]!]!,
            arc: (typeof arcs)[number] = arcs[edgeArc.get(
              pair(first, second),
            )!]!;
          const reverse: boolean = arc.word[0] !== first,
            word: string[] = reverse ? [...arc.word].reverse() : arc.word;
          if (
            word[0] !== first ||
            at + word.length > side.length ||
            word.some(
              (key: string, i: number): boolean =>
                key !== chart.physicalKeys[side[at + i]!],
            )
          )
            throw new Error(
              "A side is not a complete concatenation of maximal arc registrations",
            );
          selected.push({ arc, reverse });
          at += word.length - 1;
        }
        const total: number = selected.reduce(
          (sum: number, row: (typeof selected)[number]): number =>
            sum + row.arc.length,
          0,
        );
        // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
        if (total <= 0 || total === Infinity)
          throw new Error("A composite boundary has no physical length");
        const spans: AutoMovieCubicBezierControls3[] = [],
          knots: number[] = [0],
          parameters: number[] = [];
        let prefix: number = 0,
          sampleMaximumMm: number = 0,
          polylineUpperEstimateMm: number = 0,
          handleFallbacks: number = 0,
          toleranceMet: boolean = true;
        for (let p: number = 0; p < selected.length; p++) {
          const { arc, reverse }: NonNullable<(typeof selected)[number]> =
              selected[p]!,
            base: IAutoMovieRecoveryChartBoundary.IFittedBoundary = arc.boundary;
          const orientedKnots: number[] = reverse
            ? [...base.knots].reverse().map((v: number): number => 1 - v)
            : [...base.knots];
          const curve: IAutoMovieCubicBezierCurve64 = reverse
            ? {
                ...base.fit.curve,
                spans: [...base.fit.curve.spans]
                  .reverse()
                  .map(
                    (
                      net: AutoMovieCubicBezierControls3,
                    ): AutoMovieCubicBezierControls3 => [
                      net[3],
                      net[2],
                      net[1],
                      net[0],
                    ],
                  ),
                phaseIntervals: orientedKnots
                  .slice(1)
                  .map((v: number, i: number): number => v - orientedKnots[i]!),
              }
            : base.fit.curve;
          const boundary: IAutoMovieRecoveryChartBoundary.IFittedBoundary = reverse
            ? {
                ...base,
                reversed: !base.reversed,
                corners: [base.corners[1], base.corners[0]],
                knots: orientedKnots,
                parameters: [...base.parameters]
                  .reverse()
                  .map((v: number): number => 1 - v),
                fit: { ...base.fit, curve },
              }
            : base;
          const start: number = prefix / total;
          prefix += arc.length;
          const end: number = p + 1 === selected.length ? 1 : prefix / total;
          if (end <= start)
            throw new Error(
              "A composite arc has no representable positive side interval",
            );
          const pieceKnots: number[] = boundary.knots.map(
            (v: number, i: number): number =>
              i === 0
                ? start
                : i + 1 === boundary.knots.length
                  ? end
                  : start + (end - start) * v,
          );
          pieces.push({ start, end, knots: [...pieceKnots], boundary });
          for (
            let i: number = p === 0 ? 0 : 1;
            i < boundary.parameters.length;
            i++
          )
            parameters.push(
              i === boundary.parameters.length - 1
                ? end
                : start + (end - start) * boundary.parameters[i]!,
            );
          for (let i: number = 1; i < pieceKnots.length; i++)
            knots.push(pieceKnots[i]!);
          spans.push(...curve.spans);
          toleranceMet &&= boundary.fit.toleranceMet;
          sampleMaximumMm = Math.max(
            sampleMaximumMm,
            boundary.fit.sampleMaximumMm,
          );
          polylineUpperEstimateMm = Math.max(
            polylineUpperEstimateMm,
            boundary.fit.polylineUpperEstimateMm,
          );
          handleFallbacks += boundary.fit.handleFallbacks;
        }
        if (
          parameters.length !== side.length ||
          knots.length !== spans.length + 1 ||
          [knots, parameters].some(
            (values: number[]): boolean =>
              values[0] !== 0 ||
              values.at(-1) !== 1 ||
              values.some(
                (v: number, i: number): boolean => i > 0 && v <= values[i - 1]!,
              ),
          )
        )
          throw new Error(
            "Composite boundary registration lost points or strict normalized phases",
          );
        const id: string = `network.side.${chart.name}.${s}`,
          curve: IAutoMovieCubicBezierCurve64 = {
            type: "cubicBezier",
            name: id,
            closed: false,
            unit: "mm",
            phaseUnit: "normalized",
            spans,
            phaseIntervals: knots
              .slice(1)
              .map((v: number, i: number): number => v - knots[i]!),
          };
        chart.boundaries.push({
          id,
          reversed: false,
          corners: [
            pieces[0]!.boundary.corners[0],
            pieces.at(-1)!.boundary.corners[1],
          ],
          parameters,
          knots,
          canonicalCurve: curve,
          canonicalKnots: [...knots],
          pieces,
          fit: {
            curve,
            toleranceMet,
            sampleMaximumMm,
            polylineUpperEstimateMm,
            handleFallbacks,
            observationsPerSpan: side.length / spans.length,
          },
        });
      }
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    if (maximumPointChange === Infinity)
      throw new Error("Private-bank point displacement accounting overflowed");
    diagnostics.push(
      `Canonical base-edge subdivision maximumPointChangeMm=${maximumPointChange}; binary64 measurements are not exact PL preservation certificates`,
    );
    return { charts, diagnostics, maximumPointChangeMm: maximumPointChange };
  }

  /**
   * Create the registry for one selected boundary network. Borrow its
   * millimetre inputs and copy chart banks for later augmentation. Canonicalize
   * insertion fractions under ordered base-edge identities. Conflicting keys,
   * invalid insertion provenance or ambiguous chart identity throw.
   */
  export function createChartBoundaryNetworkRegistry(
    input: IAutoMovieRecoveryChartBoundaryNetwork.IInput,
  ): IAutoMovieRecoveryChartBoundaryNetworkRegistry.IResult {
    function pair(a: string, b: string): string {
      return JSON.stringify(a < b ? [a, b] : [b, a]);
    }
    function indexed(a: number, b: number): string {
      return a < b ? `${a}:${b}` : `${b}:${a}`;
    }
    function blend(
      a: Readonly<AutoMovieVector3Tuple>,
      b: Readonly<AutoMovieVector3Tuple>,
      t: number,
    ): Readonly<AutoMovieVector3Tuple> {
      return [
        a[0] + t * (b[0] - a[0]),
        a[1] + t * (b[1] - a[1]),
        a[2] + t * (b[2] - a[2]),
      ];
    }
    function normal(
      a: Readonly<AutoMovieVector3Tuple>,
      b: Readonly<AutoMovieVector3Tuple>,
      c: Readonly<AutoMovieVector3Tuple>,
    ): Readonly<AutoMovieVector3Tuple> {
      const x: number[] = b.map((v: number, k: number): number => v - a[k]!),
        y: number[] = c.map((v: number, k: number): number => v - a[k]!);
      return [
        x[1]! * y[2]! - x[2]! * y[1]!,
        x[2]! * y[0]! - x[0]! * y[2]!,
        x[0]! * y[1]! - x[1]! * y[0]!,
      ];
    }
    const cuts: Map<string, IRecoveryChartBoundaryNetworkRegistryCutsEntry> =
      new Map();
    const insertionKeys: Map<
      string,
      IRecoveryChartBoundaryNetworkRegistryInsertionKeysEntry
    > = new Map();
    const declaredPoints: Map<string, Readonly<AutoMovieVector3Tuple>[]> =
      new Map();
    for (const chart of input.charts) {
      if (!chart)
        throw new Error(
          "Every private chart needs its insertion provenance array",
        );
      for (const cut of chart.insertions) {
        if (
          !cut ||
          cut.edgeKeys.length !== 2 ||
          !cut.edgeKeys.every((key: string): boolean => key.length > 0) ||
          cut.edgeKeys[0] === cut.edgeKeys[1] ||
          !cut.key ||
          cut.fractionFromFirst <= 0 ||
          cut.fractionFromFirst >= 1
        )
          throw new Error(
            "Complete noncollapsed base-edge insertion provenance is required",
          );
        const endpoints: [string, string] =
          cut.edgeKeys[0] < cut.edgeKeys[1]
            ? [cut.edgeKeys[0], cut.edgeKeys[1]]
            : [cut.edgeKeys[1], cut.edgeKeys[0]];
        const base: string = pair(...endpoints),
          fraction: number =
            cut.edgeKeys[0] === endpoints[0]
              ? cut.fractionFromFirst
              : 1 - cut.fractionFromFirst;
        if (fraction <= 0 || fraction >= 1)
          throw new Error("Canonical insertion reflection collapsed its phase");
        const old: IRecoveryChartBoundaryNetworkRegistryOld | undefined =
          insertionKeys.get(cut.key);
        if (old && (old.base !== base || old.fraction !== fraction))
          throw new Error(
            "One inserted physical key has conflicting base-edge ancestry",
          );
        insertionKeys.set(cut.key, { base, fraction });
        if (!declaredPoints.has(cut.key)) declaredPoints.set(cut.key, []);
        declaredPoints
          .get(cut.key)!
          .push([cut.pointMm[0], cut.pointMm[1], cut.pointMm[2]]);
        if (!cuts.has(base)) cuts.set(base, { endpoints, values: new Map() });
        const values: Map<number, IAutoMovieRecoveryBoundaryCut> =
          cuts.get(base)!.values;
        if (!values.has(fraction))
          values.set(fraction, {
            key: cut.key,
            fraction,
            point: [cut.pointMm[0], cut.pointMm[1], cut.pointMm[2]],
            aliases: new Set(),
          });
        const entry: IAutoMovieRecoveryBoundaryCut = values.get(fraction)!;
        entry.aliases.add(cut.key);
        if (cut.key < entry.key) entry.key = cut.key;
      }
    }
    const points: Map<string, Readonly<AutoMovieVector3Tuple>> = new Map(),
      names: Set<string> = new Set(),
      breaks: Set<string> = new Set();
    const charts: IAutoMovieRecoveryChartBoundaryNetwork.IResult["charts"] = [];
    for (const chart of input.charts) {
      if (
        !chart.name ||
        names.has(chart.name) ||
        chart.verticesMm.length !== chart.physicalKeys.length ||
        chart.sides.length !== 4
      )
        throw new Error(
          "Unique private charts need aligned points, keys, triangles and four sides",
        );
      names.add(chart.name);
      for (let i: number = 0; i < chart.verticesMm.length; i++) {
        const key: string = chart.physicalKeys[i]!,
          point: Readonly<AutoMovieVector3Tuple> = chart.verticesMm[i]!;
        if (!key) throw new Error("Private physical observations must be named");
        const old: Readonly<AutoMovieVector3Tuple> | undefined = points.get(
          key,
        );
        if (
          old &&
          !insertionKeys.has(key) &&
          old.some((v: number, k: number): boolean => v !== point[k])
        )
          throw new Error("One original physical key has conflicting points");
        if (!old) points.set(key, [...point]);
      }
      for (const side of chart.sides) {
        if (
          side.length < 2 ||
          side.some(
            (id: number): boolean => id < 0 || id >= chart.verticesMm.length,
          )
        )
          throw new Error("A private side must address an ordered point path");
        breaks.add(chart.physicalKeys[side[0]!]!);
        breaks.add(chart.physicalKeys[side.at(-1)!]!);
      }
      if (
        chart.sides[0].at(-1) !== chart.sides[1][0] ||
        chart.sides[1].at(-1) !== chart.sides[2].at(-1) ||
        chart.sides[2][0] !== chart.sides[3].at(-1) ||
        chart.sides[3][0] !== chart.sides[0][0]
      )
        throw new Error(
          "The four ordered private sides do not share their quarter-corner occurrences",
        );
      charts.push({
        name: chart.name,
        verticesMm: chart.verticesMm.map(
          (
            p: Readonly<AutoMovieVector3Tuple>,
          ): Readonly<AutoMovieVector3Tuple> => [...p],
        ),
        physicalKeys: [...chart.physicalKeys],
        triangles: chart.triangles.map(
          (t: readonly [number, number, number]): [number, number, number] => [
            ...t,
          ],
        ),
        sides: [
          [...chart.sides[0]],
          [...chart.sides[1]],
          [...chart.sides[2]],
          [...chart.sides[3]],
        ],
        boundaries: [],
      });
    }
    let maximumPointChange: number = 0;
    const aliases: Map<string, string> = new Map();
    const orderedCuts: Map<string, IAutoMovieRecoveryBoundaryCut[]> = new Map();
    for (const [base, authority] of cuts)
      orderedCuts.set(
        base,
        [...authority.values.values()].sort(
          (
            a: IAutoMovieRecoveryBoundaryCut,
            b: IAutoMovieRecoveryBoundaryCut,
          ): number => a.fraction - b.fraction,
        ),
      );
    for (const [base, { endpoints }] of cuts) {
      const a: Readonly<AutoMovieVector3Tuple> | undefined = points.get(
        endpoints[0],
      ),
        b: Readonly<AutoMovieVector3Tuple> | undefined = points.get(
          endpoints[1],
        );
      if (
        !a ||
        !b ||
        insertionKeys.has(endpoints[0]) ||
        insertionKeys.has(endpoints[1])
      )
        throw new Error(
          "A base edge needs two original physical endpoints, not unresolved nested ancestry",
        );
      let previous: Readonly<AutoMovieVector3Tuple> = a;
      for (const cut of orderedCuts.get(base)!) {
        const point: Readonly<AutoMovieVector3Tuple> = blend(
          a,
          b,
          cut.fraction,
        );
        if (
          point.every((v: number, k: number): boolean => v === previous[k]) ||
          point.every((v: number, k: number): boolean => v === b[k])
        )
          throw new Error("A canonical cut point is collapsed");
        for (const key of cut.aliases) {
          aliases.set(key, cut.key);
          const old: Readonly<AutoMovieVector3Tuple> | undefined =
            points.get(key);
          if (old)
            maximumPointChange = Math.max(
              maximumPointChange,
              Math.hypot(
                ...old.map((v: number, k: number): number => v - point[k]!),
              ),
            );
        }
        cut.point = point;
        points.set(cut.key, point);
        previous = point;
      }
    }
    for (const chart of input.charts)
      for (const cut of chart.insertions) {
        const ancestry: IRecoveryChartBoundaryNetworkRegistryAncestry =
          insertionKeys.get(cut.key)!;
        const expected: Readonly<AutoMovieVector3Tuple> = blend(
          points.get(cut.edgeKeys[0])!,
          points.get(cut.edgeKeys[1])!,
          cut.fractionFromFirst,
        );
        const canonical: Readonly<AutoMovieVector3Tuple> = cuts
          .get(ancestry.base)!
          .values.get(ancestry.fraction)!.point;
        if (
          ![expected, canonical].some(
            (point: Readonly<AutoMovieVector3Tuple>): boolean =>
              point.every(
                (v: number, k: number): boolean => v === cut.pointMm[k],
              ),
          )
        )
          throw new Error(
            "An insertion point contradicts its declared affine base-edge observation",
          );
        maximumPointChange = Math.max(
          maximumPointChange,
          Math.hypot(
            ...cut.pointMm.map(
              (v: number, k: number): number => v - canonical[k]!,
            ),
          ),
        );
      }
    const canonicalBreaks: Set<string> = new Set(
      [...breaks].map((key: string): string => aliases.get(key) ?? key),
    );
    const diagnostics: string[] = [];

    return {
      cuts,
      insertionKeys,
      declaredPoints,
      points,
      charts,
      aliases,
      orderedCuts,
      canonicalBreaks,
      diagnostics,
      maximumPointChange,
      pair,
      indexed,
      compare: AutoMovieEngineText.compareCodeUnits,
      blend,
      normal,
    };
  }

  /**
   * Minimize a supplied sparse Gram quadratic on three original-coordinate
   * control bounds. Supply an exactly symmetric Gram matrix with nonnegative
   * diagonal, three right-hand-side axes and a positive safe attempt budget.
   * Omitted initial values start at projected zero. When supplied, initial
   * values must already be finite and feasible. Returns the best feasible
   * retained iterate and its projected-gradient measure, including when the
   * attempt cap is exhausted. Malformed data, invalid budgets and a
   * nonrepresentable Gram row norm throw.
   */
  export function solveChartBox(
    input: IAutoMovieRecoveryChartBoxSolve.IInput,
  ): IAutoMovieRecoveryChartBoxSolve.IResult {
    /*
     * Minimize sum_axis(0.5*x' H x - rhs' x) on the supplied original control box.
     * H is an exactly symmetric sparse positive-semidefinite Gram matrix supplied
     * by the caller. This helper validates distinct sparse
     * addresses, reciprocal symmetry and nonnegative diagonals; it does not certify
     * PSD or rank. An exactly zero diagonal requires an exactly zero row and three
     * zero RHS entries. Such an unseen coordinate uses scale one and retains its
     * feasible initial value.
     *
     * Dii=1/sqrt(Hii), x=Dy, Hs=DHD and bs=Db give the same real-arithmetic
     * objective and box after scaling. FISTA projects in y, with objective-based
     * momentum restarts. Numeric scaling is binary64; failed feasible
     * transformations throw rather than adding a regularizer or perturbing H.
     * Active bounds retain original endpoints. Termination uses the original
     * infinity norm of G_L(x)=L*(x-proj(x-gradient/L)). An equivalent component
     * formula avoids cancellation of two nearly equal x values. The best finite
     * feasible original objective is returned, with its own gradient metric;
     * exhausting the attempt budget is not convergence. Iterations counts all
     * projected proposals, including rejected momentum attempts. Empty systems
     * return empty. The attempt budget is a positive safe integer and gradient
     * tolerance is finite and nonnegative. Reported gradients/objectives are
     * binary64 evaluations, not exact KKT, uniqueness, eigenvalue or geometric
     * accuracy certificates. Optional initialValues are copied original normalized
     * coordinates, interleaved by three axes per control. They must be finite and
     * feasible without clipping; omission starts at projected zero.
     * initialObjective records their original Q, and every invocation starts with
     * fresh momentum and retains that feasible best.
     */
    const count: number = input.hessian.length,
      width: number = 3 * count;
    if (
      input.rhs.length !== width ||
      input.lower.length !== 3 ||
      input.upper.length !== 3 ||
      input.maxIterations < 1 ||
      input.gradientTolerance < 0
    )
      throw new Error(
        "Box solve requires matching dimensions, bounds, RHS and explicit iteration/gradient budgets",
      );
    for (let axis: number = 0; axis < 3; axis++)
      if (input.lower[axis]! > input.upper[axis]!)
        throw new Error("Box endpoints must be ordered on each axis");
    if (
      input.initialValues !== undefined &&
      (input.initialValues.length !== width ||
        Array.from(input.initialValues).some(
          (value: number, i: number): boolean =>
            value < input.lower[i % 3]! || value > input.upper[i % 3]!,
        ))
    )
      throw new Error(
        "Initial values require exactly three feasible original coordinates per control",
      );
    const rows: Map<number, number>[] = Array.from(
      input.hessian,
      (entries: readonly (readonly [number, number])[]): Map<number, number> => {
        const row: Map<number, number> = new Map();
        for (const entry of entries) {
          if (entry[0] < 0 || entry[0] >= count || row.has(entry[0]))
            throw new Error("Sparse Gram entries need unique valid addresses");
          row.set(entry[0], entry[1]);
        }
        return row;
      },
    );
    const scales: Float64Array = new Float64Array(count);
    let minimumPositiveDiagonal: number | null = null,
      maximumDiagonal: number = 0,
      originalLipschitz: number = 0;
    for (let i: number = 0; i < count; i++) {
      const diagonal: number = rows[i]!.get(i) ?? 0;
      if (diagonal < 0)
        throw new Error("A PSD Gram premise requires nonnegative diagonals");
      if (
        diagonal === 0 &&
        ([...rows[i]!.values()].some((value: number): boolean => value !== 0) ||
          [0, 1, 2].some((k: number): boolean => input.rhs[3 * i + k] !== 0))
      )
        throw new Error(
          "A zero Gram diagonal must be an unseen exact zero row with zero RHS",
        );
      scales[i] = diagonal > 0 ? 1 / Math.sqrt(diagonal) : 1;
      if (scales[i]! <= 0)
        throw new Error("Diagonal congruence scale is unrepresentable");
      if (diagonal > 0)
        minimumPositiveDiagonal =
          minimumPositiveDiagonal === null
            ? diagonal
            : Math.min(minimumPositiveDiagonal, diagonal);
      maximumDiagonal = Math.max(maximumDiagonal, diagonal);
      let sum: number = 0;
      for (const [j, value] of rows[i]!) {
        if ((rows[j]!.get(i) ?? 0) !== value)
          throw new Error(
            "Gram reciprocity must be exactly symmetric before scaling",
          );
        sum += Math.abs(value);
      }
      originalLipschitz = Math.max(originalLipschitz, sum);
    }
    const scaled: [number, number][][] = rows.map(
      (row: Map<number, number>, i: number): [number, number][] =>
        [...row].map(([j, value]: [number, number]): [number, number] => {
          // Reciprocal entries use one order; the larger scale first avoids premature
          // underflow when the two diagonal scales are very different.
          const coefficient: number =
            value *
            Math.max(scales[i]!, scales[j]!) *
            Math.min(scales[i]!, scales[j]!);
          // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
          if (
            (value !== 0 && coefficient === 0) ||
            Math.abs(coefficient) === Infinity
          )
            throw new Error("Scaled Gram entry is unrepresentable");
          return [j, coefficient];
        }),
    );
    let scaledLipschitz: number = 0;
    for (const row of scaled) {
      let sum: number = 0;
      for (const [, value] of row) sum += Math.abs(value);
      scaledLipschitz = Math.max(scaledLipschitz, sum);
    }
    const scaledRhs: Float64Array = Float64Array.from(
      input.rhs,
      (value: number, i: number): number => value * scales[Math.floor(i / 3)]!,
    );
    const lo: Float64Array = Float64Array.from(
      { length: width },
      (_: unknown, i: number): number =>
        input.lower[i % 3]! / scales[Math.floor(i / 3)]!,
    );
    const hi: Float64Array = Float64Array.from(
      { length: width },
      (_: unknown, i: number): number =>
        input.upper[i % 3]! / scales[Math.floor(i / 3)]!,
    );
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    if (
      [scaledRhs, lo, hi].some((vector: Float64Array): boolean =>
        vector.some((value: number): boolean => Math.abs(value) === Infinity),
      ) ||
      scaledRhs.some(
        (value: number, i: number): boolean => value === 0 && input.rhs[i] !== 0,
      ) ||
      lo.some(
        (value: number, i: number): boolean =>
          (value === 0 && input.lower[i % 3] !== 0) ||
          (hi[i] === 0 && input.upper[i % 3] !== 0) ||
          (value === hi[i] && input.lower[i % 3] !== input.upper[i % 3]),
      )
    )
      throw new Error("Scaled RHS or box is unrepresentable");

    // Original qualification never subtracts nearly equal projected coordinates.
    function metric(values: Float64Array, gradient: Float64Array): number {
      let result: number = 0;
      for (let i: number = 0; i < width; i++) {
        const g: number = gradient[i]!;
        if (g === 0) continue;
        const available: number =
          g > 0
            ? values[i]! - input.lower[i % 3]!
            : input.upper[i % 3]! - values[i]!;
        result = Math.max(
          result,
          Math.min(Math.abs(g), originalLipschitz * available),
        );
      }
      return result;
    }
    function evaluate(values: Float64Array, gradient: Float64Array): number {
      let objective: number = 0;
      for (let i: number = 0; i < count; i++)
        for (let k: number = 0; k < 3; k++) {
          let product: number = 0;
          for (const [j, coefficient] of rows[i]!)
            product += coefficient * values[3 * j + k]!;
          const at: number = 3 * i + k;
          gradient[at] = product - input.rhs[at]!;
          objective += values[at]! * (product / 2 - input.rhs[at]!);
          // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
          if (
            [product, gradient[at]!, objective].some(
              (value: number): boolean => Math.abs(value) === Infinity,
            )
          )
            throw new Error("Original quadratic evaluation is unrepresentable");
        }
      return objective;
    }
    const current: Float64Array =
      input.initialValues === undefined
        ? Float64Array.from(
            { length: width },
            (_: unknown, i: number): number =>
              Math.max(input.lower[i % 3]!, Math.min(input.upper[i % 3]!, 0)),
          )
        : Float64Array.from(input.initialValues);
    const scaledStart: Float64Array = Float64Array.from(
      current,
      (value: number, i: number): number => value / scales[Math.floor(i / 3)]!,
    );
    let y: Float64Array = scaledStart,
      search: Float64Array = y.slice(),
      momentum: number = 1;
    const originalGradient: Float64Array = new Float64Array(width),
      scaledGradient: Float64Array = new Float64Array(width);
    const initialObjective: number = evaluate(current, originalGradient);
    let objective: number = initialObjective,
      bestObjective: number = objective,
      best: Float64Array = current.slice(),
      bestMetric: number = metric(current, originalGradient);
    let iterations: number = 0,
      restarts: number = 0;
    while (
      iterations < input.maxIterations &&
      bestMetric > input.gradientTolerance &&
      scaledLipschitz > 0
    ) {
      for (let i: number = 0; i < count; i++)
        for (let k: number = 0; k < 3; k++) {
          let product: number = 0;
          for (const [j, coefficient] of scaled[i]!)
            product += coefficient * search[3 * j + k]!;
          scaledGradient[3 * i + k] = product - scaledRhs[3 * i + k]!;
        }
      const next: Float64Array = new Float64Array(width),
        nextY: Float64Array = new Float64Array(width);
      for (let i: number = 0; i < width; i++) {
        const raw: number = search[i]! - scaledGradient[i]! / scaledLipschitz;
        // Projection onto an active scaled bound publishes the original endpoint.
        next[i] =
          raw <= lo[i]!
            ? input.lower[i % 3]!
            : raw >= hi[i]!
              ? input.upper[i % 3]!
              : raw * scales[Math.floor(i / 3)]!;
        if (next[i]! < input.lower[i % 3]! || next[i]! > input.upper[i % 3]!)
          throw new Error(
            "Scaled proposal cannot represent a feasible original control",
          );
        nextY[i] = next[i]! / scales[Math.floor(i / 3)]!;
      }
      const nextObjective: number = evaluate(next, originalGradient),
        nextMetric: number = metric(next, originalGradient);
      iterations++;
      if (
        nextObjective < bestObjective ||
        (nextObjective === bestObjective && nextMetric < bestMetric)
      ) {
        best = next.slice();
        bestObjective = nextObjective;
        bestMetric = nextMetric;
      }
      if (nextObjective > objective && momentum !== 1) {
        search = y.slice();
        momentum = 1;
        restarts++;
        continue;
      }
      const nextMomentum: number =
          (1 + Math.sqrt(1 + 4 * momentum * momentum)) / 2,
        beta: number = (momentum - 1) / nextMomentum;
      search = Float64Array.from(
        nextY,
        (value: number, i: number): number => value + beta * (value - y[i]!),
      );
      y = nextY;
      objective = nextObjective;
      momentum = nextMomentum;
    }
    const returnedObjective: number = evaluate(best, originalGradient),
      projectedGradient: number = metric(best, originalGradient);
    return {
      values: best,
      iterations,
      projectedGradient,
      restarts,
      objective: returnedObjective,
      initialObjective,
      minimumPositiveDiagonal,
      maximumDiagonal,
      originalLipschitz,
      scaledLipschitz,
    };
  }

  /**
   * Flatten an acyclic set of affine control relations over original control
   * IDs. Fixed coordinates and returned constants use millimetres. Retain
   * signed coefficients, combine duplicate terms and omit exact zero sums.
   * Supply finite fixed positions and weights, valid integer IDs, a positive
   * safe term cap and a nonnegative safe depth cap. Cycles, conflicts, budget
   * exhaustion and overflowing composition throw.
   */
  export function relateChartControls(
    input: IAutoMovieRecoveryChartControlRelations.IInput,
  ): IAutoMovieRecoveryChartControlRelations.IResult {
    if (
      input.controls < 0 ||
      input.controls > 0xffffffff ||
      input.maxTerms < 1 ||
      input.maxDepth < 0
    )
      throw new Error(
        "A representable control count and sparse/depth budgets are required",
      );
    const fixed: Map<number, readonly [number, number, number]> = new Map();
    const relations: Map<
      number,
      readonly IRecoveryChartControlRelationsEntryItem[]
    > = new Map();
    for (const entry of input.fixed) {
      if (entry.id < 0 || entry.id >= input.controls || fixed.has(entry.id))
        throw new Error("Fixed controls require unique valid IDs");
      fixed.set(entry.id, entry.pointMm);
    }
    for (const entry of input.relations) {
      if (
        entry.id < 0 ||
        entry.id >= input.controls ||
        fixed.has(entry.id) ||
        relations.has(entry.id)
      )
        throw new Error(
          "A control may have one fixed owner or one valid affine relation",
        );
      for (const term of entry.terms)
        if (term.id < 0 || term.id >= input.controls)
          throw new Error("Affine terms require valid original control IDs");
      relations.set(entry.id, entry.terms);
    }
    const independent: number[] = [],
      flattened: Map<number, number>[] = new Array(input.controls);
    const states: Uint8Array = new Uint8Array(input.controls),
      depths: Float64Array = new Float64Array(input.controls);
    for (let id: number = 0; id < input.controls; id++)
      if (!relations.has(id)) {
        flattened[id] = new Map([[id, 1]]);
        states[id] = 2;
        if (!fixed.has(id)) independent.push(id);
      }
    let maximumDepth: number = 0;
    for (const id of relations.keys()) {
      if (states[id] === 2) continue;
      if (input.maxDepth === 0)
        throw new Error("An affine relation exceeds maxDepth");
      const stack: IRecoveryChartControlRelationsStackItem[] = [
        { id, next: 0 },
      ];
      states[id] = 1;
      while (stack.length) {
        const frame: IRecoveryChartControlRelationsFrame = stack.at(-1)!;
        const terms: readonly IRecoveryChartControlRelationsTerm[] =
          relations.get(frame.id)!;
        if (frame.next < terms.length) {
          const target: number = terms[frame.next++]!.id;
          if (states[target] === 1)
            throw new Error(
              "Affine control relations contain a dependency cycle",
            );
          if (states[target] === 0) {
            if (stack.length >= input.maxDepth)
              throw new Error("Affine dependency traversal exceeds maxDepth");
            states[target] = 1;
            stack.push({ id: target, next: 0 });
          }
          continue;
        }
        const result: Map<number, number> = new Map();
        let depth: number = 1;
        for (const term of terms) {
          depth = Math.max(depth, depths[term.id]! + 1);
          if (depth > input.maxDepth)
            throw new Error("An affine expression exceeds maxDepth");
          for (const [source, weight] of flattened[term.id]!) {
            const product: number = term.weight * weight,
              combined: number = (result.get(source) ?? 0) + product;
            // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
            if (
              [product, combined].some(
                (value: number): boolean => Math.abs(value) === Infinity,
              )
            )
              throw new Error("Affine coefficient composition overflowed");
            if (combined === 0) result.delete(source);
            else result.set(source, combined);
            if (result.size > input.maxTerms)
              throw new Error("Affine provenance composition exceeds maxTerms");
          }
        }
        flattened[frame.id] = result;
        depths[frame.id] = depth;
        maximumDepth = Math.max(maximumDepth, depth);
        states[frame.id] = 2;
        stack.pop();
      }
    }
    const expressions: IAutoMovieRecoveryChartControlRelations.IResult["expressions"] =
      [];
    let maximumTerms: number = 0,
      minimumWeight: number = Infinity,
      maximumWeightSumError: number = 0;
    for (let id: number = 0; id < input.controls; id++) {
      const sources: [number, number][] = [...flattened[id]!.entries()].sort(
        (a: [number, number], b: [number, number]): number => a[0] - b[0],
      );
      const constant: [number, number, number] = [0, 0, 0],
        terms: IRecoveryChartControlRelationsTermsTerm[] = [];
      let weightSum: number = 0;
      if (!sources.length) minimumWeight = Math.min(minimumWeight, 0);
      for (const [source, weight] of sources) {
        minimumWeight = Math.min(minimumWeight, weight);
        weightSum += weight;
        // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
        if (Math.abs(weightSum) === Infinity)
          throw new Error("An affine source-weight sum overflowed");
        const point: readonly [number, number, number] | undefined =
          fixed.get(source);
        if (point)
          for (let axis: number = 0; axis < 3; axis++) {
            const product: number = weight * point[axis]!,
              sum: number = constant[axis]! + product;
            // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
            if (
              [product, sum].some(
                (value: number): boolean => Math.abs(value) === Infinity,
              )
            )
              throw new Error("A folded affine position overflowed");
            constant[axis] = sum;
          }
        else terms.push({ id: source, weight });
      }
      if (terms.length > input.maxTerms)
        throw new Error("An independent affine expression exceeds maxTerms");
      maximumWeightSumError = Math.max(
        maximumWeightSumError,
        Math.abs(weightSum - 1),
      );
      maximumTerms = Math.max(maximumTerms, terms.length);
      expressions.push({ constant, terms });
    }
    return {
      independent,
      expressions,
      maximumTerms,
      maximumDepth,
      minimumWeight: minimumWeight === Infinity ? 0 : minimumWeight,
      maximumWeightSumError,
    };
  }

  /**
   * Admit one chart enclosure, control registry and weighted observations
   * before building a sparse fit. Positions and enclosure use millimetres. The
   * returned preparation carries the origin and scale that normalize the fit.
   * An unordered box, bad identities or nonpositive weights throw.
   */
  export function prepareChartFit(
    input: IAutoMovieRecoveryChartFit.IInput,
  ): IAutoMovieRecoveryChartFitPrepare.IResult {
    const lower: Readonly<AutoMovieVector3Tuple> = input.enclosureMm.lower,
      upper: Readonly<AutoMovieVector3Tuple> = input.enclosureMm.upper;
    if (
      lower.some((x: number, k: number): boolean => x > upper[k]!) ||
      input.toleranceMm <= 0 ||
      input.gradientTolerance <= 0 ||
      input.maxIterations < 1 ||
      !input.controls.length ||
      !input.patches.length ||
      !input.observations.length
    )
      throw new Error(
        "An ordered constrained chart and positive fit budgets are required",
      );
    const origin: number[] = lower.map(
      (x: number, k: number): number => x + (upper[k]! - x) / 2,
    );
    const extent: number = Math.max(
      ...upper.map((x: number, k: number): number => x - lower[k]!),
    );
    const scale: number = extent || 1;
    const slots: Int32Array = new Int32Array(input.controls.length).fill(-1);
    for (const p of input.controls)
      if (
        p !== null &&
        p.some((x: number, k: number): boolean => x < lower[k]! || x > upper[k]!)
      )
        throw new Error(
          "Fixed curve controls must lie in the declared enclosure",
        );
    if (input.relations && !input.relationBudget)
      throw new Error(
        "Affine coefficient substitution requires explicit term and depth budgets",
      );
    const maximumRowBudget: number =
      input.relationBudget?.maxRowTerms ?? (input.relations ? 128 : 16);
    if (maximumRowBudget < 1)
      throw new Error(
        "An explicit positive reduced observation-stencil budget is required",
      );
    if (
      input.relationBudget &&
      (input.relationBudget.maxTerms < 1 || input.relationBudget.maxDepth < 0)
    )
      throw new Error("Affine coefficient term and depth budgets are invalid");
    for (const patch of input.patches) {
      if (patch.controlIds.length !== 16)
        throw new Error("Bicubic patches need sixteen valid control identities");
      for (const id of patch.controlIds)
        if (id < 0 || id >= slots.length)
          throw new Error(
            "Bicubic patches need sixteen valid control identities",
          );
      const bounds: typeof patch.parameterBounds = patch.parameterBounds;
      if (bounds !== undefined) {
        const [uMin, uMax, vMin, vMax] = bounds;
        if (
          ![uMin, uMax, vMin, vMax].every(
            (value: number): boolean => value >= 0 && value <= 1,
          ) ||
          uMin > uMax ||
          vMin > vMax
        )
          throw new Error(
            "Chart patch bounds require ordered normalized U and V intervals",
          );
      }
    }
    function validSample(
      sample:
        | IAutoMovieRecoveryChartFit.IInput["observations"][number]
        | NonNullable<IAutoMovieRecoveryChartFit.IInput["validation"]>[number],
    ): boolean {
      return (
        sample.patch >= 0 &&
        sample.patch < input.patches.length &&
        sample.u >= 0 &&
        sample.u <= 1 &&
        sample.v >= 0 &&
        sample.v <= 1
      );
    }
    let totalWeight: number = 0;
    for (const sample of input.observations) {
      if (
        !validSample(sample) ||
        sample.weight <= 0 ||
        sample.pointMm.some(
          (value: number, axis: number): boolean =>
            value < lower[axis]! || value > upper[axis]!,
        )
      )
        throw new Error("Chart-local point correspondences are required");
      totalWeight += sample.weight;
    }
    for (const sample of input.validation ?? [])
      if (!validSample(sample))
        throw new Error("Chart-local validation correspondences are required");
    const reduced: IAutoMovieRecoveryChartControlRelations.IResult = AutoMovieRecoveryObservation.relateChartControls({
      controls: input.controls.length,
      fixed: input.controls.flatMap(
        (
          p: Readonly<AutoMovieVector3Tuple> | null,
          id: number,
        ): { id: number; pointMm: Readonly<AutoMovieVector3Tuple> }[] =>
          p === null ? [] : [{ id, pointMm: p }],
      ),
      relations: input.relations ?? [],
      maxTerms: input.relationBudget?.maxTerms ?? 1,
      maxDepth: input.relationBudget?.maxDepth ?? 0,
    });
    const unknowns: number = reduced.independent.length;
    reduced.independent.forEach((id: number, slot: number): void => {
      slots[id] = slot;
    });
    const normalizedConstants: Readonly<AutoMovieVector3Tuple>[] =
      reduced.expressions.map(
        (
          expression: (typeof reduced.expressions)[number],
        ): Readonly<AutoMovieVector3Tuple> => {
          const mass: number = expression.terms.reduce(
            (sum: number, term: { id: number; weight: number }): number =>
              sum + term.weight,
            0,
          );
          return [
            (expression.constant[0]! + origin[0]! * (mass - 1)) / scale,
            (expression.constant[1]! + origin[1]! * (mass - 1)) / scale,
            (expression.constant[2]! + origin[2]! * (mass - 1)) / scale,
          ];
        },
      );
    function basis(t: number): number[] {
      return [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t ** 2 * (1 - t), t ** 3];
    }

    return {
      lower,
      upper,
      origin,
      scale,
      slots,
      maximumRowBudget,
      reduced,
      unknowns,
      normalizedConstants,
      totalWeight,
      basis,
    };
  }

  /**
   * Measure a solved chart's original weighted errors in millimetres. Report
   * the first strict worst witness, numerical optimality, and the solver's
   * work. Keep the separate physical-gradient contribution visible when
   * present.
   */
  export function createChartFitReport(
    input: IAutoMovieRecoveryChartFit.IInput,
    prepared: IAutoMovieRecoveryChartFitPrepare.IResult,
    system: IAutoMovieRecoveryChartFitSystem.IResult,
    solution: IAutoMovieRecoveryChartFitSolve.IResult,
  ): IAutoMovieRecoveryChartFit.IResult {
    const {
      lower,
      upper,
      origin,
      scale,
      slots,
      reduced,
      unknowns,
      maximumRowBudget,
      totalWeight,
      basis,
    }: IAutoMovieRecoveryChartFitPrepare.IResult = prepared;
    const {
      hessian,
      rhs,
      maximumRowTerms,
      physicalJetRows,
      leastSquaresConstant,
      diagnostics,
      unseen,
      dataRowRank,
      dataQrDiagonalRatio,
      rankTolerance,
      observationRank,
      gramPivotRatio,
    }: IAutoMovieRecoveryChartFitSystem.IResult = system;
    const {
      lo,
      hi,
      solved,
      x,
      iterations,
      projectedGradient,
      controls,
      dependentEnclosureViolationMm,
    }: IAutoMovieRecoveryChartFitSolve.IResult = solution;
    let squared: number = 0,
      maximumMm: number = 0,
      fixedSupportMaximumMm: number = 0,
      freeSupportMaximumMm: number = 0;
    let maximumLocation: IAutoMovieRecoveryChartFit.IResult["maximumLocation"] =
      null;
    let maximumSample:
      | NonNullable<IAutoMovieRecoveryChartFit.IInput["validation"]>[number]
      | null = null;
    const patchMaximumMm: number[] = input.patches.map((): number => 0);
    const patchMaximumLocations: IAutoMovieRecoveryChartFit.IResult["patchMaximumLocations"] =
      input.patches.map((): null => null);
    const patchFreeSupportMaximumMm: number[] = input.patches.map(
      (): number => 0,
    );
    function residual(
      sample: NonNullable<IAutoMovieRecoveryChartFit.IInput["validation"]>[number],
    ): number {
      if (
        sample.patch < 0 ||
        sample.patch >= input.patches.length ||
        sample.u < 0 ||
        sample.u > 1 ||
        sample.v < 0 ||
        sample.v > 1
      )
        throw new Error("Chart-local validation correspondences are required");
      const u: number[] = basis(sample.u),
        v: number[] = basis(sample.v),
        point: number[] = [0, 0, 0];
      let freeSupport: boolean = false;
      for (let j: number = 0; j < 4; j++)
        for (let i: number = 0; i < 4; i++) {
          const id: number = input.patches[sample.patch]!.controlIds[4 * j + i]!,
            p: Readonly<AutoMovieVector3Tuple> = controls[id]!;
          if (u[i]! * v[j]! > 0 && reduced.expressions[id]!.terms.length > 0)
            freeSupport = true;
          for (let k: number = 0; k < 3; k++)
            point[k] += u[i]! * v[j]! * (p[k]! - origin[k]!);
        }
      const distance: number = Math.hypot(
        ...point.map(
          (value: number, k: number): number =>
            value + origin[k]! - sample.pointMm[k]!,
        ),
      );
      if (distance > patchMaximumMm[sample.patch]!) {
        patchMaximumMm[sample.patch] = distance;
        patchMaximumLocations[sample.patch] = [sample.u, sample.v];
      }
      if (distance > maximumMm) {
        maximumMm = distance;
        maximumLocation = {
          patch: sample.patch,
          u: sample.u,
          v: sample.v,
          fixedSupport: !freeSupport,
        };
        maximumSample = sample;
      }
      if (freeSupport) {
        freeSupportMaximumMm = Math.max(freeSupportMaximumMm, distance);
        patchFreeSupportMaximumMm[sample.patch] = Math.max(
          patchFreeSupportMaximumMm[sample.patch]!,
          distance,
        );
      } else fixedSupportMaximumMm = Math.max(fixedSupportMaximumMm, distance);
      return distance;
    }
    let jetSquared: number = 0;
    for (const sample of input.observations) {
      const distance: number = residual(sample);
      squared += (sample.weight / totalWeight) * distance ** 2;
      if (sample.physicalJet)
        for (const row of RecoveryChartFitRows(sample))
          if (row.kind === "physical-gradient") {
            const value: number[] = origin.map(
              (coordinate: number): number => coordinate * row.mass,
            );
            for (let at: number = 0; at < 16; at++)
              for (let k: number = 0; k < 3; k++)
                value[k] +=
                  row.coefficients[at]! *
                  (controls[input.patches[sample.patch]!.controlIds[at]!]![k]! -
                    origin[k]!);
            jetSquared +=
              (sample.weight / totalWeight) *
              value.reduce(
                (sum: number, coordinate: number, k: number): number =>
                  sum + (coordinate - row.targetMm[k]!) ** 2,
                0,
              );
          }
    }
    for (const sample of input.validation ?? []) residual(sample);
    if (projectedGradient > input.gradientTolerance)
      diagnostics.push("Projected-gradient work budget exhausted");
    if (maximumMm > input.toleranceMm)
      diagnostics.push(
        "Supplied chart correspondences exceed the requested residual",
      );
    const activeEnclosureControls: number = Array.from(
      { length: unknowns },
      (_: unknown, i: number): boolean =>
        [0, 1, 2].some(
          (k: number): boolean =>
            x[3 * i + k] === lo[k] || x[3 * i + k] === hi[k],
        ),
    ).filter(Boolean).length;
    let maximumWitness: IAutoMovieRecoveryChartFit.IResult["maximumWitness"] =
      null;
    if (maximumSample) {
      const sample: NonNullable<
        IAutoMovieRecoveryChartFit.IInput["validation"]
      >[number] = maximumSample;
      const patch: IAutoMovieRecoveryChartFit.IInput["patches"][number] =
        input.patches[sample.patch]!;
      const u: number[] = basis(sample.u),
        v: number[] = basis(sample.v);
      const coefficients: number[] = Array.from(
        { length: 16 },
        (_: unknown, at: number): number => u[at % 4]! * v[Math.floor(at / 4)]!,
      );
      const terms: Map<number, number> = new Map(),
        constantMm: [number, number, number] = [0, 0, 0],
        fittedPointMm: [number, number, number] = [0, 0, 0];
      for (let at: number = 0; at < 16; at++) {
        const id: number = patch.controlIds[at]!,
          coefficient: number = coefficients[at]!;
        for (let k: number = 0; k < 3; k++) {
          constantMm[k] += coefficient * reduced.expressions[id]!.constant[k]!;
          fittedPointMm[k] += coefficient * controls[id]![k]!;
        }
        for (const term of reduced.expressions[id]!.terms)
          terms.set(
            term.id,
            (terms.get(term.id) ?? 0) + coefficient * term.weight,
          );
      }
      const row: IRecoveryChartFitReportRowItem[] = [...terms].map(
        ([id, weight]: [number, number]): {
          id: number;
          weight: number;
          valueMm: Readonly<AutoMovieVector3Tuple>;
        } => ({
          id,
          weight,
          valueMm: [
            origin[0]! + scale * x[3 * slots[id]!]!,
            origin[1]! + scale * x[3 * slots[id]! + 1]!,
            origin[2]! + scale * x[3 * slots[id]! + 2]!,
          ],
        }),
      );
      const bounds: readonly [number, number, number, number] | null =
        patch.parameterBounds ?? null;
      const patchRows: IAutoMovieRecoveryChartFit.IInput["observations"][number][] =
        input.observations.filter(
          (
            row: IAutoMovieRecoveryChartFit.IInput["observations"][number],
          ): boolean => row.patch === sample.patch,
        );
      const sampledRows: NonNullable<
        IAutoMovieRecoveryChartFit.IResult["maximumWitness"]
      >["sampledRows"] = Array.from(
        { length: Math.min(17, patchRows.length) },
        (
          _: unknown,
          i: number,
        ): NonNullable<
          IAutoMovieRecoveryChartFit.IResult["maximumWitness"]
        >["sampledRows"][number] => {
          const row: IAutoMovieRecoveryChartFit.IInput["observations"][number] =
            patchRows[
              Math.floor((i * patchRows.length) / Math.min(17, patchRows.length))
            ]!;
          return {
            u: row.u,
            v: row.v,
            targetMm: [...row.pointMm],
            physicalJet: row.physicalJet ?? null,
          };
        },
      );
      const coefficientExpressions: NonNullable<
        IAutoMovieRecoveryChartFit.IResult["maximumWitness"]
      >["coefficientExpressions"] = patch.controlIds.map(
        (
          id: number,
        ): NonNullable<
          IAutoMovieRecoveryChartFit.IResult["maximumWitness"]
        >["coefficientExpressions"][number] => ({
          constant: [...reduced.expressions[id]!.constant],
          terms: reduced.expressions[id]!.terms.map(
            (term: {
              id: number;
              weight: number;
            }): { id: number; weight: number } => ({ ...term }),
          ),
        }),
      );
      maximumWitness = {
        patch: sample.patch,
        patchId: patch.id ?? null,
        localUV: [sample.u, sample.v],
        globalUV: bounds
          ? [
              bounds[0] + sample.u * (bounds[1] - bounds[0]),
              bounds[2] + sample.v * (bounds[3] - bounds[2]),
            ]
          : null,
        leafBounds: bounds,
        targetMm: [...sample.pointMm],
        fittedPointMm,
        controlIds: [...patch.controlIds],
        controlsMm: patch.controlIds.map(
          (id: number): Readonly<AutoMovieVector3Tuple> => [...controls[id]!],
        ),
        coefficients,
        coefficientExpressions,
        sampledRows,
        constantMm,
        terms: row,
        lowerMm: [...lower],
        upperMm: [...upper],
        reachable: AutoMovieRecoveryObservation.computeReachableChartBox({
          constantMm,
          terms: row,
          lowerMm: lower,
          upperMm: upper,
          targetMm: sample.pointMm,
          toleranceMm: input.toleranceMm,
          maxTerms: maximumRowBudget,
        }),
        originalSourceFace: null,
      };
    }
    let boxSupportGap: number = 0,
      gradientInfinity: number = 0;
    for (let i: number = 0; i < unknowns; i++)
      for (let k: number = 0; k < 3; k++) {
        let product: number = 0;
        for (const [j, coefficient] of hessian[i]!)
          product += coefficient * x[3 * j + k]!;
        const gradient: number = product - rhs[3 * i + k]!,
          value: number = x[3 * i + k]!;
        gradientInfinity = Math.max(gradientInfinity, Math.abs(gradient));
        boxSupportGap -= Math.min(
          gradient * (lo[k]! - value),
          gradient * (hi[k]! - value),
        );
      }
    const optimality: IAutoMovieRecoveryChartFit.IResult["optimality"] = {
      objective: solved.objective,
      leastSquaresConstant,
      boxSupportGap,
      gradientInfinity,
      physicalObjectiveGapUpperMm2: 2 * scale * scale * boxSupportGap,
      normalizationScaleMm: scale,
      normalizationOriginMm: [origin[0]!, origin[1]!, origin[2]!],
    };
    const {
      maximumTerms,
      maximumDepth,
      minimumWeight,
      maximumWeightSumError,
    }: IAutoMovieRecoveryChartControlRelations.IResult = reduced;
    return {
      controls,
      qualified:
        dependentEnclosureViolationMm === 0 &&
        observationRank === unknowns &&
        dataRowRank === unknowns &&
        projectedGradient <= input.gradientTolerance &&
        maximumMm <= input.toleranceMm,
      iterations,
      projectedGradient,
      rmsMm: Math.sqrt(squared),
      physicalJetRmsMm: Math.sqrt(jetSquared),
      objectiveRmsMm: Math.sqrt(squared + jetSquared),
      physicalJetRows,
      solve: {
        originalLipschitz: solved.originalLipschitz,
        scaledLipschitz: solved.scaledLipschitz,
        minimumPositiveDiagonal: solved.minimumPositiveDiagonal,
        maximumDiagonal: solved.maximumDiagonal,
        restarts: solved.restarts,
      },
      maximumMm,
      maximumWitness,
      optimality,
      unknownControls: unknowns,
      observationRank,
      rankTolerance,
      gramPivotRatio,
      dataRowRank,
      dataQrDiagonalRatio,
      patchMaximumMm,
      patchFreeSupportMaximumMm,
      patchMaximumLocations,
      unsupportedControls: unseen,
      fixedSupportMaximumMm,
      freeSupportMaximumMm,
      maximumLocation,
      activeEnclosureControls,
      dependentEnclosureViolationMm,
      relationDiagnostics: {
        maximumTerms,
        maximumDepth,
        minimumWeight,
        maximumWeightSumError,
      },
      maximumRowTerms,
      hessianNonzeros: hessian.reduce(
        (sum: number, row: Map<number, number>): number => sum + row.size,
        0,
      ),
      diagnostics,
    };
  }

  /**
   * Split an oriented private source mesh along declared feature edges. Use
   * original occurrence IDs for topology and physical keys for equal positions
   * in millimetres. Report cut banks, input face lineage and any measured
   * midpoint displacement bounds. Malformed incidence, topology or collapsed
   * refinement throws.
   */
  export function createFeatureChartCuts(
    input: IAutoMovieRecoveryFeatureChartCuts.IInput,
  ): IAutoMovieRecoveryFeatureChartCuts.IResult {
    type Feature = (typeof input.featureEdges)[number];
    function fail(reason: string): never {
      throw new Error(`Unsupported feature chart cuts: ${reason}`);
    }
    function edge(a: number, b: number): string {
      return a < b ? `${a}:${b}` : `${b}:${a}`;
    }
    const count: number = input.verticesMm.length;
    if (
      count < 3 ||
      !input.triangles.length ||
      input.physicalKeys.length !== count ||
      input.occurrenceKeys.length !== count ||
      new Set(input.occurrenceKeys).size !== count ||
      [...input.physicalKeys, ...input.occurrenceKeys].some(
        (word: string): boolean => !word.length,
      ) ||
      input.verticesMm.some(
        (p: Readonly<AutoMovieVector3Tuple>): boolean => p.length !== 3,
      ) ||
      input.triangleSourceFaces.length !== input.triangles.length ||
      input.triangleSourceFaces.some((id: number): boolean => id < 0)
    )
      fail(
        "aligned observations, unique occurrence keys and original face owners are required",
      );
    const physicalPositions: Map<
      string,
      Readonly<AutoMovieVector3Tuple>
    > = new Map();
    for (let i: number = 0; i < count; i++) {
      const key: string = input.physicalKeys[i]!,
        previous: Readonly<AutoMovieVector3Tuple> | undefined =
          physicalPositions.get(key);
      if (
        previous &&
        previous.some(
          (x: number, k: number): boolean => x !== input.verticesMm[i]![k],
        )
      )
        fail("one physical key has conflicting coordinates");
      physicalPositions.set(key, input.verticesMm[i]!);
    }
    const analyze: (
      vertices: readonly Readonly<AutoMovieVector3Tuple>[],
      triangles: readonly (readonly [number, number, number])[],
    ) => IAutoMovieRecoveryObservedMeshTopology =
      AutoMovieRecoveryObservation.inspectFeatureChartTopology(fail, edge);
    const source: IAutoMovieRecoveryObservedMeshTopology = analyze(
      input.verticesMm,
      input.triangles,
    );
    if (source.components.length !== 1)
      fail("one edge-connected source component is required");
    const features: Map<string, Feature> = new Map(),
      provenance: Map<string, string> = new Map();
    for (const feature of input.featureEdges) {
      const key: string = edge(feature.a, feature.b),
        rows: IAutoMovieRecoveryDirectedEdgeIncidence[] | undefined =
          source.edges.get(key);
      if (
        feature.a === feature.b ||
        rows?.length !== 2 ||
        features.has(key) ||
        !feature.sourceEdge ||
        feature.sourceFaces.length !== 2 ||
        feature.sourceFaces[0] === feature.sourceFaces[1] ||
        feature.angleDegrees <= 0 ||
        feature.angleDegrees > 180
      )
        fail(
          "features need unique interior edges and original crease provenance",
        );
      const pair: number[] = rows
          .map(
            (row: IAutoMovieRecoveryDirectedEdgeIncidence): number =>
              input.triangleSourceFaces[row.face]!,
          )
          .sort((a: number, b: number): number => a - b),
        declared: number[] = [...feature.sourceFaces].sort(
          (a: number, b: number): number => a - b,
        );
      if (pair[0] !== declared[0] || pair[1] !== declared[1])
        fail("a feature does not separate its declared original face pair");
      const word: string = JSON.stringify(pair),
        previous: string | undefined = provenance.get(feature.sourceEdge);
      if (previous !== undefined && previous !== word)
        fail("one original feature edge has conflicting source-face provenance");
      provenance.set(feature.sourceEdge, word);
      features.set(key, feature);
    }
    function faceWords(
      triangles: readonly (readonly [number, number, number])[],
      keys: readonly string[],
    ): string[] {
      return triangles.map((t: readonly [number, number, number]): string =>
        JSON.stringify(
          t
            .map((id: number): string => keys[id]!)
            .sort(AutoMovieEngineText.compareCodeUnits),
        ),
      );
    }
    const fanLabels: (
      topology: IAutoMovieRecoveryObservedMeshTopology,
      keys: readonly string[],
      triangles: readonly (readonly [number, number, number])[],
      cuts: ReadonlyMap<string, Feature>,
    ) => Map<number, string>[] = RecoveryFeatureChartCutsFans(
      faceWords,
      AutoMovieEngineText.compareCodeUnits,
    );
    const initialFans: Map<number, string>[] = fanLabels(
      source,
      input.occurrenceKeys,
      input.triangles,
      features,
    ),
      collisions: Set<string> = new Set();
    for (const [key, feature] of features) {
      const rows: IAutoMovieRecoveryDirectedEdgeIncidence[] =
        source.edges.get(key)!;
      if (
        initialFans[feature.a]!.get(rows[0]!.face) ===
          initialFans[feature.a]!.get(rows[1]!.face) &&
        initialFans[feature.b]!.get(rows[0]!.face) ===
          initialFans[feature.b]!.get(rows[1]!.face)
      )
        collisions.add(key);
    }
    const {
      vertices,
      physical,
      occurrences,
      insertions,
      diagnostics,
      observationDisplacementUpperMm,
      triangles,
      owners,
      parents,
      expanded,
      subdivided,
    }: IAutoMovieRecoveryFeatureChartCutsSubdivide.IResult =
      AutoMovieRecoveryObservation.subdivideFeatureChartCuts(
        input,
        source,
        features,
        collisions,
        physicalPositions,
        analyze,
        fail,
        edge,
        AutoMovieEngineText.compareCodeUnits,
      );
    const labels: Map<number, string>[] = fanLabels(
      subdivided,
      occurrences,
      triangles,
      expanded,
    ),
      remap: Map<number, number>[] = Array.from(
        vertices,
        (): Map<number, number> => new Map(),
      );
    const cutVertices: Readonly<AutoMovieVector3Tuple>[] = [],
      cutPhysical: string[] = [],
      cutOccurrences: string[] = [],
      generatedKeys: Set<string> = new Set(occurrences);
    for (let vertex: number = 0; vertex < vertices.length; vertex++) {
      const words: string[] = [...new Set(labels[vertex]!.values())].sort(
        AutoMovieEngineText.compareCodeUnits,
      ),
        ids: Map<string, number> = new Map();
      words.forEach((word: string, fan: number): void => {
        const key: string =
          fan === 0
            ? occurrences[vertex]!
            : `feature-fan:${JSON.stringify([occurrences[vertex], word])}`;
        if (fan > 0 && generatedKeys.has(key))
          fail("a fan occurrence identity collides");
        generatedKeys.add(key);
        ids.set(word, cutVertices.length);
        cutVertices.push([...vertices[vertex]!]);
        cutPhysical.push(physical[vertex]!);
        cutOccurrences.push(key);
      });
      for (const [face, label] of labels[vertex]!)
        remap[vertex]!.set(face, ids.get(label)!);
    }
    const cutTriangles: [number, number, number][] = triangles.map(
      (
        t: readonly [number, number, number],
        face: number,
      ): [number, number, number] => [
        remap[t[0]]!.get(face)!,
        remap[t[1]]!.get(face)!,
        remap[t[2]]!.get(face)!,
      ],
    );
    const actual: IAutoMovieRecoveryObservedMeshTopology = analyze(
      cutVertices,
      cutTriangles,
    );
    for (let face: number = 0; face < cutTriangles.length; face++) {
      if (owners[face] !== input.triangleSourceFaces[parents[face]!])
        fail("fan materialization changed original face ownership");
      for (let k: number = 0; k < 3; k++)
        for (let axis: number = 0; axis < 3; axis++)
          if (
            !Object.is(
              cutVertices[cutTriangles[face]![k]!]![axis],
              vertices[triangles[face]![k]!]![axis],
            )
          )
            fail("fan materialization changed an observation coordinate");
    }
    for (const [key, rows] of subdivided.edges)
      if (!expanded.has(key)) {
        const images: string[] = rows.map(
          (row: IAutoMovieRecoveryDirectedEdgeIncidence): string =>
            edge(remap[row.a]!.get(row.face)!, remap[row.b]!.get(row.face)!),
        );
        if (
          images.some((word: string): boolean => word !== images[0]) ||
          actual.edges.get(images[0]!)?.length !== rows.length
        )
          fail("fan materialization cut an undeclared edge");
      }
    for (const [key, feature] of expanded) {
      const rows: IAutoMovieRecoveryDirectedEdgeIncidence[] | undefined =
        subdivided.edges.get(key);
      if (rows?.length !== 2)
        fail("an expanded feature lost its two original face incidents");
      const banks: string[] = rows.map(
        (row: IAutoMovieRecoveryDirectedEdgeIncidence): string =>
          edge(
            remap[feature.a]!.get(row.face)!,
            remap[feature.b]!.get(row.face)!,
          ),
      );
      if (
        banks[0] === banks[1] ||
        banks.some(
          (word: string): boolean => actual.edges.get(word)?.length !== 1,
        )
      )
        fail(
          "a requested feature does not have two distinct actual boundary banks",
        );
    }
    const words: string[] = faceWords(cutTriangles, cutOccurrences),
      components: number[][] = actual.components
        .map((faces: number[]): { faces: number[]; word: string } => ({
          faces,
          word: faces.reduce(
            (best: string, face: number): string =>
              AutoMovieEngineText.compareCodeUnits(words[face]!, best) < 0
                ? words[face]!
                : best,
            words[faces[0]!]!,
          ),
        }))
        .sort((a: { word: string }, b: { word: string }): number =>
          AutoMovieEngineText.compareCodeUnits(a.word, b.word),
        )
        .map((component: { faces: number[] }): number[] => component.faces);
    const charts: IAutoMovieRecoveryFeatureChartCuts.IResult["charts"] = [],
      localOf: Map<number, number> = new Map(),
      chartOf: Map<number, number> = new Map();
    const componentCycles: Map<number, number[][]> = new Map();
    for (const cycle of actual.cycles) {
      const owner: number =
          actual.faceComponent[
            actual.edges.get(edge(cycle[0]!, cycle[1]!))![0]!.face
          ]!,
        rows: number[][] = componentCycles.get(owner) ?? [];
      rows.push(cycle);
      componentCycles.set(owner, rows);
    }
    for (const component of components) {
      const ids: number[] = [
          ...new Set(
            component.flatMap((face: number): number[] => [
              ...cutTriangles[face]!,
            ]),
          ),
        ].sort((a: number, b: number): number =>
          AutoMovieEngineText.compareCodeUnits(
            cutOccurrences[a]!,
            cutOccurrences[b]!,
          ),
        ),
        local: Map<number, number> = new Map(
          ids.map((id: number, ordinal: number): [number, number] => [
            id,
            ordinal,
          ]),
        );
      const faces: number[] = [...component].sort(
        (a: number, b: number): number =>
          AutoMovieEngineText.compareCodeUnits(words[a]!, words[b]!),
      ),
        chart: number = charts.length;
      for (const [id, ordinal] of local) {
        if (chartOf.has(id))
          fail("one incident fan belongs to multiple edge components");
        localOf.set(id, ordinal);
        chartOf.set(id, chart);
      }
      const cycles: number[][] = (
        componentCycles.get(actual.faceComponent[component[0]!]!) ?? []
      ).map((cycle: number[]): number[] => {
        if (cycle.some((id: number): boolean => !local.has(id)))
          fail("one boundary crosses edge components");
        const start: number = cycle.reduce(
            (best: number, id: number): number =>
              AutoMovieEngineText.compareCodeUnits(
                cutOccurrences[id]!,
                cutOccurrences[best]!,
              ) < 0
                ? id
                : best,
            cycle[0]!,
          ),
          at: number = cycle.indexOf(start);
        return [...cycle.slice(at), ...cycle.slice(0, at)].map(
          (id: number): number => local.get(id)!,
        );
      });
      cycles.sort((a: number[], b: number[]): number =>
        AutoMovieEngineText.compareCodeUnits(
          cutOccurrences[ids[a[0]!]!]!,
          cutOccurrences[ids[b[0]!]!]!,
        ),
      );
      charts.push({
        id: `feature-chart.${chart}`,
        verticesMm: ids.map(
          (id: number): Readonly<AutoMovieVector3Tuple> => [...cutVertices[id]!],
        ),
        triangles: faces.map((face: number): [number, number, number] => [
          local.get(cutTriangles[face]![0])!,
          local.get(cutTriangles[face]![1])!,
          local.get(cutTriangles[face]![2])!,
        ]),
        physicalKeys: ids.map((id: number): string => cutPhysical[id]!),
        occurrenceKeys: ids.map((id: number): string => cutOccurrences[id]!),
        triangleSourceFaces: faces.map((face: number): number => owners[face]!),
        cycles,
      });
    }
    return AutoMovieRecoveryObservation.extractFeatureChartSeams(
      {
        subdivided,
        expanded,
        physical,
        occurrences,
        remap,
        actual,
        localOf,
        chartOf,
        charts,
        triangles,
        insertions,
        diagnostics,
        observationDisplacementUpperMm,
      },
      fail,
      edge,
      AutoMovieEngineText.compareCodeUnits,
    );
  }

  /**
   * Solve the prepared chart's sparse bounded control problem and reconstruct
   * its original millimetre coefficient registry. A warm start, when supplied,
   * must address every coefficient inside the original enclosure. An
   * unqualified reconstruction throws.
   */
  export function solveChartFit(
    input: IAutoMovieRecoveryChartFit.IInput,
    prepared: IAutoMovieRecoveryChartFitPrepare.IResult,
    system: IAutoMovieRecoveryChartFitSystem.IResult,
  ): IAutoMovieRecoveryChartFitSolve.IResult {
    const {
      lower,
      upper,
      origin,
      scale,
      slots,
      reduced,
    }: IAutoMovieRecoveryChartFitPrepare.IResult = prepared;
    const {
      hessian,
      rhs,
      diagnostics,
    }: IAutoMovieRecoveryChartFitSystem.IResult = system;
    const lo: [number, number, number] = [
      (lower[0] - origin[0]!) / scale,
      (lower[1] - origin[1]!) / scale,
      (lower[2] - origin[2]!) / scale,
    ];
    const hi: [number, number, number] = [
      (upper[0] - origin[0]!) / scale,
      (upper[1] - origin[1]!) / scale,
      (upper[2] - origin[2]!) / scale,
    ];
    const initialValues: number[] | undefined = input.initialControlsMm
      ? reduced.independent.flatMap((id: number): number[] => {
          const point: Readonly<AutoMovieVector3Tuple> | undefined =
            input.initialControlsMm![id];
          if (!point)
            throw new Error(
              "Prolonged initialization must address every independent coefficient",
            );
          return point.map(
            (value: number, k: number): number => (value - origin[k]!) / scale,
          );
        })
      : undefined;
    if (input.initialControlsMm) {
      if (input.initialControlsMm.length !== input.controls.length)
        throw new Error(
          "Prolonged initialization must retain the complete coefficient registry",
        );
      let maximumDifferenceMm: number = 0;
      for (let id: number = 0; id < reduced.expressions.length; id++) {
        const expression: (typeof reduced.expressions)[number] =
          reduced.expressions[id]!;
        const point: Readonly<AutoMovieVector3Tuple> | undefined =
          input.initialControlsMm[id];
        if (!point)
          throw new Error("Every prolonged coefficient must be present");
        const reconstructed: number[] = expression.constant.map(
          (value: number, k: number): number =>
            value +
            expression.terms.reduce(
              (sum: number, term: (typeof expression.terms)[number]): number =>
                sum + term.weight * input.initialControlsMm![term.id]![k]!,
              0,
            ),
        );
        maximumDifferenceMm = Math.max(
          maximumDifferenceMm,
          Math.hypot(
            ...reconstructed.map(
              (value: number, k: number): number => value - point[k]!,
            ),
          ),
        );
      }
      diagnostics.push(
        `Prolonged initialization affine-relation maximumDifferenceMm=${maximumDifferenceMm}; binary64 measurement, not an exact-arithmetic certificate`,
      );
      if (maximumDifferenceMm > input.toleranceMm)
        throw new Error(
          "Prolonged field is incompatible with the new coefficient relations at the declared tolerance",
        );
    }
    const solved: IAutoMovieRecoveryChartBoxSolve.IResult = AutoMovieRecoveryObservation.solveChartBox(
      {
        hessian: hessian.map((row: Map<number, number>): [number, number][] => [
          ...row,
        ]),
        rhs: [...rhs],
        lower: lo,
        upper: hi,
        maxIterations: input.maxIterations,
        gradientTolerance: input.gradientTolerance,
        initialValues,
      },
    );
    const x: Float64Array = solved.values,
      iterations: number = solved.iterations,
      projectedGradient: number = solved.projectedGradient;
    function solveAxis(id: number, k: 0 | 1 | 2): number {
      return reduced.expressions[id]!.terms.reduce(
        (sum: number, term: { id: number; weight: number }): number =>
          sum + term.weight * (origin[k]! + scale * x[3 * slots[term.id]! + k]!),
        reduced.expressions[id]!.constant[k]!,
      );
    }
    const controls: Readonly<AutoMovieVector3Tuple>[] = input.controls.map(
      (
        p: Readonly<AutoMovieVector3Tuple> | null,
        id: number,
      ): Readonly<AutoMovieVector3Tuple> =>
        p === null
          ? [solveAxis(id, 0), solveAxis(id, 1), solveAxis(id, 2)]
          : [p[0], p[1], p[2]],
    );
    const dependentEnclosureViolationMm: number = controls.reduce(
      (maximum: number, point: Readonly<AutoMovieVector3Tuple>): number =>
        Math.max(
          maximum,
          ...point.map((value: number, k: number): number =>
            Math.max(lower[k]! - value, value - upper[k]!, 0),
          ),
        ),
      0,
    );
    if (dependentEnclosureViolationMm > 0)
      diagnostics.push(
        "Affine dependent controls exceed the declared enclosure; coefficients are retained without clipping",
      );

    return {
      lo,
      hi,
      solved,
      x,
      iterations,
      projectedGradient,
      controls,
      dependentEnclosureViolationMm,
    };
  }

  /**
   * Assemble weighted sparse normal equations from admitted chart
   * correspondence rows. Include optional signed physical-gradient observations
   * in the same declared units. Keep rank results and unsupported information
   * separate from the numerical system. Malformed chart-local rows throw.
   */
  export function createChartFitSystem(
    input: IAutoMovieRecoveryChartFit.IInput,
    prepared: IAutoMovieRecoveryChartFitPrepare.IResult,
  ): IAutoMovieRecoveryChartFitSystem.IResult {
    const {
      lower,
      upper,
      origin,
      scale,
      slots,
      maximumRowBudget,
      reduced,
      unknowns,
      normalizedConstants,
      totalWeight,
    }: IAutoMovieRecoveryChartFitPrepare.IResult = prepared;
    const diagonal: Float64Array = new Float64Array(unknowns);
    const hessian: Map<number, number>[] = Array.from(
      { length: unknowns },
      (): Map<number, number> => new Map(),
    );
    const rhs: Float64Array = new Float64Array(3 * unknowns);
    let maximumRowTerms: number = 0,
      physicalJetRows: number = 0,
      leastSquaresConstant: number = 0;
    for (const sample of input.observations) {
      if (
        sample.patch < 0 ||
        sample.patch >= input.patches.length ||
        sample.pointMm.some(
          (x: number, k: number): boolean => x < lower[k]! || x > upper[k]!,
        ) ||
        sample.weight <= 0 ||
        sample.u < 0 ||
        sample.u > 1 ||
        sample.v < 0 ||
        sample.v > 1
      )
        throw new Error("Chart-local point correspondences are required");
      for (const row of RecoveryChartFitRows(sample)) {
        if (row.kind === "physical-gradient") physicalJetRows++;
        const terms: Map<number, number> = new Map();
        const target: number[] = row.targetMm.map(
          (value: number, k: number): number =>
            (value - origin[k]! * row.mass) / scale,
        );
        for (let at: number = 0; at < 16; at++) {
          const id: number = input.patches[sample.patch]!.controlIds[at]!,
            value: number = row.coefficients[at]!;
          for (const term of reduced.expressions[id]!.terms) {
            const slot: number = slots[term.id]!;
            terms.set(slot, (terms.get(slot) ?? 0) + value * term.weight);
          }
          for (let k: number = 0; k < 3; k++)
            target[k] -= value * normalizedConstants[id]![k]!;
        }
        const ids: number[] = [...terms.keys()],
          values: number[] = [...terms.values()],
          weight: number = sample.weight / totalWeight;
        maximumRowTerms = Math.max(maximumRowTerms, ids.length);
        if (maximumRowTerms > maximumRowBudget)
          throw new Error(
            "Reduced observation stencil exceeds its explicit assembly-work budget",
          );
        if (weight <= 0)
          throw new Error(
            "An observation weight cannot be represented after normalization",
          );
        leastSquaresConstant +=
          0.5 *
          weight *
          target.reduce(
            (sum: number, value: number): number => sum + value * value,
            0,
          );
        for (let i: number = 0; i < ids.length; i++) {
          const id: number = ids[i]!,
            value: number = values[i]!;
          for (let k: number = 0; k < 3; k++)
            rhs[3 * id + k] += weight * value * target[k]!;
          // One unordered product supplies both reciprocal Gram entries bit for bit.
          for (let j: number = i; j < ids.length; j++) {
            const other: number = ids[j]!,
              contribution: number = weight * value * values[j]!;
            const next: number = (hessian[id]!.get(other) ?? 0) + contribution;
            hessian[id]!.set(other, next);
            if (other !== id) hessian[other]!.set(id, next);
          }
        }
      }
    }
    hessian.forEach((row: Map<number, number>, i: number): void => {
      diagonal[i] = row.get(i) ?? 0;
    });
    const diagnostics: string[] = [
      "Numerical normal-equation rank is not an exact rank or continuous source-distance certificate; chart injectivity remains separate.",
    ];
    const unseen: number = [...diagonal].filter(
      (x: number): boolean => x === 0,
    ).length;
    if (unseen)
      diagnostics.push(
        `${unseen} unknown controls have no nonzero observation basis support`,
      );
    // A separate data-row calculation avoids inferring data conditioning from H=A^TWA.
    const orthogonal: Float64Array[] = [];
    let qrWork: number = 0,
      qrMaximum: number = 0,
      qrMinimum: number = Infinity,
      dataRowRank: number | null = 0;
    const qrTolerance: number =
      Number.EPSILON *
      Math.max(1, unknowns, input.observations.length + physicalJetRows);
    rankRows: for (const sample of unknowns > 512 ? [] : input.observations)
      for (const row of RecoveryChartFitRows(sample)) {
        if (orthogonal.length === unknowns) break rankRows;
        if (qrWork + 4 * unknowns * orthogonal.length > 50_000_000) {
          dataRowRank = null;
          break rankRows;
        }
        const vector: Float64Array = new Float64Array(unknowns),
          weight: number = Math.sqrt(sample.weight / totalWeight);
        for (let at: number = 0; at < 16; at++) {
          const id: number = input.patches[sample.patch]!.controlIds[at]!;
          for (const term of reduced.expressions[id]!.terms) {
            const slot: number = slots[term.id]!;
            if (diagonal[slot]! > 0)
              vector[slot] +=
                (weight * row.coefficients[at]! * term.weight) /
                Math.sqrt(diagonal[slot]!);
          }
        }
        const initial: number = Math.hypot(...vector);
        qrMaximum = Math.max(qrMaximum, initial);
        for (let pass: number = 0; pass < 2; pass++)
          for (const q of orthogonal) {
            let dot: number = 0;
            for (let i: number = 0; i < unknowns; i++) dot += q[i]! * vector[i]!;
            for (let i: number = 0; i < unknowns; i++) vector[i] -= dot * q[i]!;
            qrWork += 2 * unknowns;
          }
        const length: number = Math.hypot(...vector);
        if (length > qrTolerance * qrMaximum) {
          qrMinimum = Math.min(qrMinimum, length);
          orthogonal.push(
            Float64Array.from(vector, (value: number): number => value / length),
          );
        }
        dataRowRank = orthogonal.length;
      }
    if (unknowns > 512) dataRowRank = null;
    const dataQrDiagonalRatio: number | null =
      dataRowRank === null
        ? null
        : unknowns === 0
          ? 1
          : qrMaximum > 0 && orthogonal.length > 0
            ? qrMinimum / qrMaximum
            : 0;
    if (dataRowRank === null)
      diagnostics.push(
        unknowns > 512
          ? "Column-scaled data-row QR exceeds its 512-control workspace budget"
          : "Column-scaled data-row QR exceeded its 50000000 scalar-projection-operation budget",
      );
    else if (dataRowRank !== unknowns)
      diagnostics.push(
        `Numerical column-scaled data-row rank ${dataRowRank} is below ${unknowns} unknown controls`,
      );
    const rankTolerance: number =
      Number.EPSILON *
      Math.max(1, unknowns, input.observations.length + physicalJetRows);
    let observationRank: number | null = unknowns === 0 ? 0 : null,
      gramPivotRatio: number | null = unknowns === 0 ? 1 : null;
    if (unknowns > 0 && unknowns <= 512) {
      const residual: Float64Array = diagonal.slice(),
        factors: Float64Array[] = Array.from(
          { length: unknowns },
          (): Float64Array => new Float64Array(unknowns),
        ),
        selected: Set<number> = new Set();
      const largest: number = Math.max(...diagonal);
      let smallest: number = largest;
      observationRank = 0;
      for (let column: number = 0; column < unknowns; column++) {
        let pivot: number = -1;
        for (let i: number = 0; i < unknowns; i++)
          if (!selected.has(i) && (pivot < 0 || residual[i]! > residual[pivot]!))
            pivot = i;
        if (pivot < 0 || residual[pivot]! <= rankTolerance * largest) break;
        const value: number = residual[pivot]!;
        smallest = Math.min(smallest, value);
        selected.add(pivot);
        observationRank++;
        factors[pivot]![column] = Math.sqrt(value);
        for (let i: number = 0; i < unknowns; i++)
          if (!selected.has(i)) {
            let entry: number = hessian[i]!.get(pivot) ?? 0;
            for (let j: number = 0; j < column; j++)
              entry -= factors[i]![j]! * factors[pivot]![j]!;
            const factor: number = entry / factors[pivot]![column]!;
            factors[i]![column] = factor;
            residual[i] -= factor * factor;
          }
      }
      gramPivotRatio =
        largest > 0 && observationRank > 0 ? smallest / largest : 0;
    }
    if (observationRank === null)
      diagnostics.push(
        "Observation rank diagnostic exceeds its 512-control dense workspace budget",
      );
    else if (observationRank !== unknowns)
      diagnostics.push(
        `Numerical observation rank ${observationRank} is below ${unknowns} unknown controls`,
      );

    return {
      diagonal,
      hessian,
      rhs,
      maximumRowTerms,
      physicalJetRows,
      leastSquaresConstant,
      diagnostics,
      unseen,
      dataRowRank,
      dataQrDiagonalRatio,
      rankTolerance,
      observationRank,
      gramPivotRatio,
    };
  }

  /**
   * Publish a fitted rectangular leaf atlas using declared canonical boundary
   * intervals. Outer edges carry the original fitted boundary span and
   * orientation. Internal master edges keep their fitted coefficient owners.
   * Incompatible declarations or restrictions throw.
   */
  export function assembleChartLeaf(
    charts: IAutoMovieRecoveryChartLeafAssembly.ICharts,
  ): IAutoMovieRecoveryChartLeafAssembly.IResult {
    const controlsMm: Readonly<AutoMovieVector3Tuple>[] = [],
      patches: IAutoMovieBicubicAtlasGeometry["patches"] = [],
      boundaryAuthorities: NonNullable<
        IAutoMovieBicubicAtlasGeometry["boundaryAuthorities"]
      > = [],
      boundaryBindings: NonNullable<
        IAutoMovieBicubicAtlasGeometry["boundaryBindings"]
      > = [];
    const authorities: Map<
        string,
        NonNullable<IAutoMovieBicubicAtlasGeometry["boundaryAuthorities"]>[number]
      > = new Map(),
      uses: Map<string, number> = new Map();
    let maximumCanonicalRestrictionDifferenceMm: number = 0;
    for (const chart of charts) {
      const offset: number = controlsMm.length;
      controlsMm.push(...chart.controlsMm);
      for (const patch of chart.patches)
        patches.push({
          id: patch.id,
          controlIds: patch.controlIds.map((id: number): number => offset + id),
        });
      const local: Map<string, IRecoveryChartLeafAssemblyLocalEntry> = new Map();
      for (const edge of chart.leafLayout.edges) {
        let authority: string = `${chart.name}.master.${edge.id}`,
          start: number = 0,
          end: number = 1,
          normalFan: string = chart.name;
        let ids: [number, number, number, number] = [
          offset + edge.controlIds[0],
          offset + edge.controlIds[1],
          offset + edge.controlIds[2],
          offset + edge.controlIds[3],
        ];
        if (edge.line === 0 || edge.line === 1) {
          const side: number =
            edge.axis === 0
              ? edge.line === 0
                ? 0
                : 2
              : edge.line === 0
                ? 3
                : 1;
          normalFan = `${chart.name}.boundary-bank.${side}`;
          const whole: (typeof chart.boundaries)[number] & {
            pieces?: {
              start: number;
              end: number;
              knots: number[];
              boundary: (typeof chart.boundaries)[number];
            }[];
          } = chart.boundaries[side]!;
          const piece: NonNullable<typeof whole.pieces>[number] | undefined =
            whole.pieces?.find(
              (candidate: NonNullable<typeof whole.pieces>[number]): boolean =>
                edge.start >= candidate.start && edge.end <= candidate.end,
            );
          if (whole.pieces && !piece)
            throw new Error(
              "An outer leaf crosses a registered common boundary arc",
            );
          const boundary: (typeof chart.boundaries)[number] =
            piece?.boundary ?? whole;
          normalFan = `${chart.name}.arc.${boundary.id}.walk.${(side < 2 ? 1 : -1) * (boundary.reversed ? -1 : 1)}`;
          function parameter(value: number): number {
            const knot: number = (piece?.knots ?? boundary.knots).indexOf(
              value,
            );
            const local: number = piece
              ? value === piece.start
                ? 0
                : value === piece.end
                  ? 1
                  : (value - piece.start) / (piece.end - piece.start)
              : value;
            return knot >= 0
              ? boundary.canonicalKnots[
                  boundary.reversed ? boundary.knots.length - 1 - knot : knot
                ]!
              : boundary.reversed
                ? 1 - local
                : local;
          }
          const a: number = parameter(edge.start),
            b: number = parameter(edge.end),
            lower: number = Math.min(a, b),
            upper: number = Math.max(a, b);
          const span: number =
            boundary.canonicalKnots.findIndex(
              (x: number, i: number): boolean => i > 0 && lower < x,
            ) - 1;
          if (span < 0 || upper > boundary.canonicalKnots[span + 1]!)
            throw new Error(
              "An outer leaf master crosses a canonical cubic knot",
            );
          const lo: number = boundary.canonicalKnots[span]!,
            hi: number = boundary.canonicalKnots[span + 1]!;
          authority = `${boundary.id}.span.${span}`;
          start = (a - lo) / (hi - lo);
          end = (b - lo) / (hi - lo);
          const existing:
            | NonNullable<
                IAutoMovieBicubicAtlasGeometry["boundaryAuthorities"]
              >[number]
            | undefined = authorities.get(authority);
          if (existing) ids = existing.controlIds;
          else {
            const row = boundary.canonicalCurve.spans[span]!;
            function append(point: Readonly<AutoMovieVector3Tuple>): number {
              const id: number = controlsMm.length;
              controlsMm.push(point);
              return id;
            }
            ids = [
              append(row[0]),
              append(row[1]),
              append(row[2]),
              append(row[3]),
            ];
          }
        }
        if (!authorities.has(authority)) {
          const record: NonNullable<
            IAutoMovieBicubicAtlasGeometry["boundaryAuthorities"]
          >[number] = {
            id: authority,
            controlIds: ids,
          };
          authorities.set(authority, record);
          boundaryAuthorities.push(record);
        }
        local.set(edge.id, { authority, start, end, normalFan });
      }
      const byPatch: Map<string, (typeof chart.patches)[number]> = new Map(
        chart.patches.map(
          (
            patch: (typeof chart.patches)[number],
          ): [string, (typeof chart.patches)[number]] => [patch.id, patch],
        ),
      );
      const sideSlots: readonly (readonly number[])[] = [
        [0, 1, 2, 3],
        [3, 7, 11, 15],
        [12, 13, 14, 15],
        [0, 4, 8, 12],
      ];
      for (const binding of chart.leafLayout.bindings) {
        const master: IRecoveryChartLeafAssemblyMaster = local.get(
          binding.edge,
        )!;
        const start: number =
          binding.start === 0
            ? master.start
            : binding.start === 1
              ? master.end
              : (1 - binding.start) * master.start + binding.start * master.end;
        const end: number =
          binding.end === 0
            ? master.start
            : binding.end === 1
              ? master.end
              : (1 - binding.end) * master.start + binding.end * master.end;
        // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
        if (
          start === end ||
          [start, end].some(
            (value: number): boolean => Math.abs(value) === Infinity,
          )
        )
          throw new Error(
            "A positive leaf binding collapses in its public canonical chart",
          );
        const record: NonNullable<
          IAutoMovieBicubicAtlasGeometry["boundaryBindings"]
        >[number] = {
          patch: binding.patch,
          side: binding.side,
          authority: master.authority,
          start,
          end,
          normalFan: master.normalFan,
        };
        boundaryBindings.push(record);
        uses.set(master.authority, (uses.get(master.authority) ?? 0) + 1);
        const net: [number, number, number][] =
          AutoMovieEngineBernsteinSubdivision64.restrict(
            authorities
              .get(master.authority)!
              .controlIds.map((id: number): [number, number, number] => [
                ...controlsMm[id]!,
              ]),
            Math.min(start, end),
            Math.max(start, end),
          );
        if (start > end) net.reverse();
        const patch: (typeof chart.patches)[number] = byPatch.get(
          binding.patch,
        )!;
        for (let k: number = 0; k < 4; k++) {
          const point: Readonly<AutoMovieVector3Tuple> =
            chart.controlsMm[patch.controlIds[sideSlots[binding.side]![k]!]!]!;
          maximumCanonicalRestrictionDifferenceMm = Math.max(
            maximumCanonicalRestrictionDifferenceMm,
            Math.hypot(
              point[0] - net[k]![0],
              point[1] - net[k]![1],
              point[2] - net[k]![2],
            ),
          );
        }
      }
    }
    return {
      controlsMm,
      patches,
      boundaryAuthorities,
      boundaryBindings,
      maximumCanonicalRestrictionDifferenceMm,
      sharedBoundarySpans: [...uses.values()].filter(
        (count: number): boolean => count > 1,
      ).length,
      unmatchedBoundarySpans: 0,
      diagnostics: [
        "Canonical interval requests conform coarse/fine edges independently of patch tensor partitions; source-free position owners and chart analytic normal fans remain distinct.",
        "Full-path boundary identity does not establish partial-path sharing across unrelated quarter charts; those external authorities remain unqualified.",
      ],
    };
  }

  /**
   * Define bicubic control relations for a complete axis-aligned unit-square
   * leaf partition. Shared UV endpoints identify common controls. Fine
   * subdivisions of one master boundary use its restriction. Invalid coverage,
   * nonnested overlaps, inconsistent equations or exceeded control counts
   * throw.
   */
  export function createChartLeafControls(
    input: IAutoMovieRecoveryChartLeafControls.IInput,
  ): IAutoMovieRecoveryChartLeafControls.IResult {
    if (input.leaves.length === 0 || input.maxControls < 1)
      throw new Error(
        "A nonempty leaf partition and a positive safe control budget are required",
      );
    const names: Set<string> = new Set();
    const lines: Map<string, IRecoveryChartLeafControlsLinesEntry> = new Map();
    const sideKeys: string[][] = [];
    for (let p: number = 0; p < input.leaves.length; p++) {
      const leaf: (typeof input.leaves)[number] = input.leaves[p]!;
      if (
        !leaf ||
        !leaf.id.trim() ||
        names.has(leaf.id) ||
        leaf.bounds.length !== 4 ||
        ![0, 1, 2, 3].every(
          (k: number): boolean => leaf.bounds[k]! >= 0 && leaf.bounds[k]! <= 1,
        ) ||
        leaf.bounds[0] >= leaf.bounds[1] ||
        leaf.bounds[2] >= leaf.bounds[3]
      )
        throw new Error(
          "Leaf names must be unique and every normalized rectangle must have positive widths",
        );
      names.add(leaf.id);
      sideKeys.push([]);
      for (const side of [0, 1, 2, 3] as const) {
        const axis: 0 | 1 = side % 2 === 0 ? 0 : 1;
        const line: number =
          leaf.bounds[side === 0 ? 2 : side === 1 ? 1 : side === 2 ? 3 : 0]!;
        const start: number = leaf.bounds[2 * axis]!,
          end: number = leaf.bounds[2 * axis + 1]!;
        const lineKey: string = `${axis}:${line}`,
          intervalKey: string = `${start}:${end}`;
        if (!lines.has(lineKey))
          lines.set(lineKey, { axis, line, intervals: new Map() });
        const group: IRecoveryChartLeafControlsLinesEntry = lines.get(lineKey)!;
        if (!group.intervals.has(intervalKey))
          group.intervals.set(intervalKey, { start, end, uses: [] });
        group.intervals.get(intervalKey)!.uses.push({ patch: p, side });
        sideKeys[p]![side] = `${lineKey}:${intervalKey}`;
      }
    }
    for (const axis of [0, 1])
      for (const line of [0, 1])
        if (!lines.has(`${axis}:${line}`))
          throw new Error(
            "The leaf partition omits an entire unit-square boundary",
          );
    const masters: IRecoveryChartLeafControlsMaster[] = [];
    for (const [lineKey, group] of lines) {
      const intervals: [
        string,
        typeof group.intervals extends Map<string, infer T> ? T : never,
      ][] = [...group.intervals.entries()];
      intervals.sort(
        (a: (typeof intervals)[number], b: (typeof intervals)[number]): number =>
          a[1].start - b[1].start || b[1].end - a[1].end,
      );
      const stack: (typeof intervals)[number][] = [];
      const events: Map<number, [number, number]> = new Map();
      for (const entry of intervals) {
        const [key, interval]: typeof entry = entry;
        while (stack.length && stack.at(-1)![1].end <= interval.start)
          stack.pop();
        if (stack.length && interval.end > stack.at(-1)![1].end)
          throw new Error(
            "Collinear leaf edges overlap without a nested master interval",
          );
        if (!stack.length)
          masters.push({
            key: `${lineKey}:${key}`,
            axis: group.axis,
            line: group.line,
            start: interval.start,
            end: interval.end,
          });
        interval.master = `${lineKey}:${stack.length ? stack[0]![0] : key}`;
        stack.push(entry);
        for (const use of interval.uses)
          for (const [point, delta] of [
            [interval.start, 1],
            [interval.end, -1],
          ]) {
            const event: [number, number] = events.get(point!) ?? [0, 0];
            event[use.side < 2 ? 0 : 1] += delta!;
            events.set(point!, event);
          }
      }
      const points: number[] = [...events.keys()].sort(
        (a: number, b: number): number => a - b,
      );
      const exterior: boolean = group.line === 0 || group.line === 1;
      if (exterior && (points[0] !== 0 || points.at(-1) !== 1))
        throw new Error("The leaf partition leaves an exterior boundary gap");
      let positive: number = 0,
        negative: number = 0;
      for (let i: number = 0; i < points.length; i++) {
        const event: [number, number] = events.get(points[i]!)!;
        positive += event[0];
        negative += event[1];
        if (i + 1 === points.length) break;
        if (
          exterior
            ? positive + negative !== 1
            : positive + negative !== 0 && (positive !== 1 || negative !== 1)
        )
          throw new Error(
            "Atomic leaf edge coverage has a gap, overlap or unopposed interior incident",
          );
        if (
          exterior &&
          (group.axis === 0
            ? group.line === 0
              ? negative !== 0
              : positive !== 0
            : group.line === 0
              ? positive !== 0
              : negative !== 0)
        )
          throw new Error(
            "An exterior leaf edge has an invalid incident direction",
          );
      }
      if (positive !== 0 || negative !== 0)
        throw new Error("Atomic leaf edge events do not close");
    }
    let controls: number = 0;
    const ids: Map<string, number> = new Map();
    function allocate(key: string): number {
      const old: number | undefined = ids.get(key);
      if (old !== undefined) return old;
      if (controls >= input.maxControls)
        throw new Error("Leaf coefficient assembly exceeds maxControls");
      ids.set(key, controls);
      return controls++;
    }
    function corner(u: number, v: number): number {
      return allocate(`corner:${u}:${v}`);
    }
    for (const leaf of input.leaves)
      for (const u of [leaf.bounds[0], leaf.bounds[1]])
        for (const v of [leaf.bounds[2], leaf.bounds[3]]) corner(u, v);
    const edges: IAutoMovieRecoveryChartLeafControls.IResult["edges"] = [];
    const masterEdges: Map<string, (typeof edges)[number]> = new Map();
    const relationMap: Map<
      number,
      IRecoveryChartLeafControlsRelationMapEntryItem[]
    > = new Map();
    function register(
      id: number,
      row: readonly number[],
      source: readonly number[],
    ): void {
      const combined: Map<number, number> = new Map();
      for (let k: number = 0; k < 4; k++) {
        const value: number = (combined.get(source[k]!) ?? 0) + row[k]!;
        // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
        if (Math.abs(value) === Infinity)
          throw new Error("A restricted edge coefficient overflowed");
        if (value === 0) combined.delete(source[k]!);
        else combined.set(source[k]!, value);
      }
      const terms: IRecoveryChartLeafControlsTerm[] = [...combined]
        .sort((a: [number, number], b: [number, number]): number => a[0] - b[0])
        .map(
          ([control, weight]: [number, number]): {
            id: number;
            weight: number;
          } => ({ id: control, weight }),
        );
      if (terms.length === 1 && terms[0]!.id === id && terms[0]!.weight === 1)
        return;
      const previous: IRecoveryChartLeafControlsPreviousItem[] | undefined =
        relationMap.get(id);
      if (
        previous &&
        (previous.length !== terms.length ||
          previous.some(
            (term: { id: number; weight: number }, k: number): boolean =>
              term.id !== terms[k]!.id || term.weight !== terms[k]!.weight,
          ))
      )
        throw new Error(
          "One UV corner or edge control has conflicting affine relations",
        );
      if (!previous) relationMap.set(id, terms);
    }
    function split(matrix: number[][], t: number): [number[][], number[][]] {
      const triangle: number[][][] = [
        matrix.map((row: number[]): number[] => [...row]),
      ];
      for (let level: number = 1; level < 4; level++) {
        const previous: number[][] = triangle.at(-1)!,
          next: number[][] = [];
        for (let i: number = 0; i + 1 < previous.length; i++)
          next.push(
            [0, 1, 2, 3].map(
              (k: number): number =>
                (1 - t) * previous[i]![k]! + t * previous[i + 1]![k]!,
            ),
          );
        triangle.push(next);
      }
      return [
        triangle.map((row: number[][]): number[] => row[0]!),
        triangle.map((row: number[][]): number[] => row.at(-1)!).reverse(),
      ];
    }
    const identity: number[][] = [
      [1, 0, 0, 0],
      [0, 1, 0, 0],
      [0, 0, 1, 0],
      [0, 0, 0, 1],
    ];
    const pointRows: Map<string, number[]> = new Map();
    const boundaryMap: Map<number, IRecoveryChartLeafControlsBoundaryMapEntry> =
      new Map();
    for (const master of masters) {
      const a: number =
        master.axis === 0
          ? corner(master.start, master.line)
          : corner(master.line, master.start);
      const b: number =
        master.axis === 0
          ? corner(master.end, master.line)
          : corner(master.line, master.end);
      const edge: (typeof edges)[number] = {
        id: `edge.${edges.length}`,
        axis: master.axis,
        line: master.line,
        start: master.start,
        end: master.end,
        controlIds: [
          a,
          allocate(`handle:${master.key}:1`),
          allocate(`handle:${master.key}:2`),
          b,
        ],
      };
      edges.push(edge);
      masterEdges.set(master.key, edge);
      if (master.line === 0 || master.line === 1)
        for (let k: number = 0; k < 4; k++) {
          const varying: number =
            k === 0
              ? master.start
              : k === 3
                ? master.end
                : master.start + (master.end - master.start) * (k / 3);
          const value: IRecoveryChartLeafControlsValue = {
            control: edge.controlIds[k]!,
            u: master.axis === 0 ? varying : master.line,
            v: master.axis === 0 ? master.line : varying,
          };
          const previous: typeof value | undefined = boundaryMap.get(
            value.control,
          );
          if (previous && (previous.u !== value.u || previous.v !== value.v))
            throw new Error(
              "One outer master control has conflicting UV locations",
            );
          boundaryMap.set(value.control, value);
        }
    }
    const intervalControls: Map<string, [number, number, number, number]> =
      new Map();
    const intervalBindings: Map<
      string,
      IRecoveryChartLeafControlsIntervalBindingsEntry
    > = new Map();
    for (const [lineKey, group] of lines)
      for (const [key, interval] of group.intervals) {
        const fullKey: string = `${lineKey}:${key}`,
          edge: (typeof edges)[number] = masterEdges.get(interval.master!)!;
        const normalized: number[] = [interval.start, interval.end].map(
          (q: number): number =>
            q === edge.start
              ? 0
              : q === edge.end
                ? 1
                : (q - edge.start) / (edge.end - edge.start),
        );
        if (
          normalized[0]! < 0 ||
          normalized[1]! > 1 ||
          normalized[0]! >= normalized[1]! ||
          (interval.start !== edge.start && normalized[0] === 0) ||
          (interval.end !== edge.end && normalized[1] === 1)
        )
          throw new Error(
            "A nested edge interval has no representable canonical phase mapping",
          );
        intervalBindings.set(fullKey, {
          edge: edge.id,
          start: normalized[0]!,
          end: normalized[1]!,
        });
        if (fullKey === interval.master) {
          intervalControls.set(fullKey, edge.controlIds);
          continue;
        }
        const a: number =
          group.axis === 0
            ? corner(interval.start, group.line)
            : corner(group.line, interval.start);
        const b: number =
          group.axis === 0
            ? corner(interval.end, group.line)
            : corner(group.line, interval.end);
        const target: [number, number, number, number] = [
          a,
          allocate(`fine:${fullKey}:1`),
          allocate(`fine:${fullKey}:2`),
          b,
        ];
        const prefix: number[][] =
          normalized[1] === 1 ? identity : split(identity, normalized[1]!)[0];
        const matrix: number[][] =
          normalized[0] === 0
            ? prefix
            : split(prefix, normalized[0]! / normalized[1]!)[1];
        // Pin both endpoint rows to their one canonical point evaluation path.
        for (const [slot, point, phase] of [
          [0, interval.start, normalized[0]!],
          [3, interval.end, normalized[1]!],
        ]) {
          const pointKey: string = `${edge.id}:${point}`;
          if (!pointRows.has(pointKey))
            pointRows.set(pointKey, split(identity, phase!)[0][3]!);
          matrix[slot!] = pointRows.get(pointKey)!;
        }
        for (let k: number = 0; k < 4; k++)
          register(target[k]!, matrix[k]!, edge.controlIds);
        intervalControls.set(fullKey, target);
      }
    const patches: IAutoMovieRecoveryChartLeafControls.IResult["patches"] = [],
      bindings: IAutoMovieRecoveryChartLeafControls.IResult["bindings"] = [];
    const sideSlots: readonly (readonly number[])[] = [
      [0, 1, 2, 3],
      [3, 7, 11, 15],
      [12, 13, 14, 15],
      [0, 4, 8, 12],
    ];
    for (let p: number = 0; p < input.leaves.length; p++) {
      const leaf: (typeof input.leaves)[number] = input.leaves[p]!,
        controlIds: number[] = new Array(16).fill(-1);
      for (const side of [0, 1, 2, 3] as const) {
        const key: string = sideKeys[p]![side]!,
          source: [number, number, number, number] = intervalControls.get(key)!;
        for (let k: number = 0; k < 4; k++) {
          const slot: number = sideSlots[side]![k]!;
          if (controlIds[slot] !== -1 && controlIds[slot] !== source[k])
            throw new Error(
              "Patch corner identity conflicts between its incident sides",
            );
          controlIds[slot] = source[k]!;
        }
        bindings.push({ patch: leaf.id, side, ...intervalBindings.get(key)! });
      }
      for (const slot of [5, 6, 9, 10])
        controlIds[slot] = allocate(`interior:${leaf.id}:${slot}`);
      patches.push({ id: leaf.id, controlIds });
    }
    const state: Uint8Array = new Uint8Array(controls);
    for (const id of relationMap.keys())
      if (state[id] !== 2) {
        const stack: IRecoveryChartLeafControlsStackItem[] = [{ id, next: 0 }];
        state[id] = 1;
        while (stack.length) {
          const frame: IRecoveryChartLeafControlsFrame = stack.at(-1)!,
            terms: IRecoveryChartLeafControlsTermsTerm[] = relationMap.get(
              frame.id,
            )!;
          if (frame.next === terms.length) {
            state[frame.id] = 2;
            stack.pop();
            continue;
          }
          const target: number = terms[frame.next++]!.id;
          if (!relationMap.has(target)) continue;
          if (state[target] === 1)
            throw new Error(
              "Leaf coefficient relations contain a dependency cycle",
            );
          if (state[target] === 0) {
            state[target] = 1;
            stack.push({ id: target, next: 0 });
          }
        }
      }
    for (const control of boundaryMap.keys())
      if (relationMap.has(control))
        throw new Error(
          "An outer master control is dependent and cannot be fixed independently",
        );
    return {
      controls,
      patches,
      relations: [...relationMap].map(
        ([id, terms]: [number, { id: number; weight: number }[]]): {
          id: number;
          terms: { id: number; weight: number }[];
        } => ({ id, terms }),
      ),
      edges,
      bindings,
      boundary: [...boundaryMap.values()],
    };
  }

  /**
   * Fit a boundary collar and its bicubic leaf fields to observed
   * piecewise-linear source positions. Supply a chart enclosure and fit, row
   * and refinement budgets. An optional millimetre exchange length adds
   * physical-gradient rows. Attempted refinements retain the previous candidate
   * unless the objective improves without increasing original position RMS.
   */
  export function fitChartLeaf(
    input: IAutoMovieRecoveryChartLeafFit.IInput,
  ): IAutoMovieRecoveryChartLeafFit.IResult {
    const splits: NonNullable<
        IAutoMovieRecoveryChartCollar.IInput["splits"]
      >[number][] = [],
      residualsMm: number[] = [],
      areaRmsMm: (number | null)[] = [],
      attemptedPatches: number[] = [];
    let previous: IAutoMovieRecoveryChartLeafFit.IResult | undefined,
      retainedEnclosureMm:
        | IAutoMovieRecoveryChartFit.IInput["enclosureMm"]
        | undefined;
    for (let round: number = 0; ; round++)
      try {
        const layout: IAutoMovieRecoveryChartCollar.IResult = AutoMovieRecoveryObservation.prepareChartCollar(
          {
            knots: input.knots,
            maxLeaves: input.maxPatches,
            splits,
          },
        );
        const registry: IAutoMovieRecoveryChartLeafControls.IResult = AutoMovieRecoveryObservation.createChartLeafControls(
          {
            leaves: layout.leaves,
            maxControls: 16 * input.maxPatches,
          },
        );
        const patches: IRecoveryChartLeafFitPatch[] = registry.patches.map(
          (
            patch: IAutoMovieRecoveryChartLeafControls.IResult["patches"][number],
          ): { id: string; controlIds: number[] } => ({
            id: `${input.name}.${patch.id}`,
            controlIds: patch.controlIds,
          }),
        );
        const controls: (Readonly<AutoMovieVector3Tuple> | null)[] =
          AutoMovieRecoveryShape.prepareChartLeafBoundary(input, registry);
        let initialControlsMm: Readonly<AutoMovieVector3Tuple>[] | undefined,
          prolongationDifferenceMm: number = 0;
        if (previous) {
          const values: (Readonly<AutoMovieVector3Tuple> | null)[] = new Array(
            registry.controls,
          ).fill(null);
          for (let index: number = 0; index < layout.leaves.length; index++) {
            const bounds: readonly number[] = layout.leaves[index]!.bounds;
            const old: number = previous.leafLayout.leaves.findIndex(
              (leaf: (typeof layout.leaves)[number]): boolean =>
                bounds[0]! >= leaf.bounds[0] &&
                bounds[1]! <= leaf.bounds[1] &&
                bounds[2]! >= leaf.bounds[2] &&
                bounds[3]! <= leaf.bounds[3],
            );
            if (old < 0)
              throw new Error(
                "A refinement leaf is not contained in its retained predecessor",
              );
            const source: (typeof layout.leaves)[number] =
              previous.leafLayout.leaves[old]!;
            const u: number[] = [bounds[0]!, bounds[1]!].map(
              (q: number): number =>
                (q - source.bounds[0]) / (source.bounds[1] - source.bounds[0]),
            );
            const v: number[] = [bounds[2]!, bounds[3]!].map(
              (q: number): number =>
                (q - source.bounds[2]) / (source.bounds[3] - source.bounds[2]),
            );
            const rows: [number, number, number][][] = Array.from(
              { length: 4 },
              (_: unknown, j: number): [number, number, number][] =>
                AutoMovieEngineBernsteinSubdivision64.restrict(
                  Array.from(
                    { length: 4 },
                    (_: unknown, i: number): [number, number, number] =>
                      ((
                        c: Readonly<AutoMovieVector3Tuple>,
                      ): [number, number, number] => [c[0], c[1], c[2]])(
                        previous!.controlsMm[
                          previous!.patches[old]!.controlIds[4 * j + i]!
                        ]!,
                      ),
                  ),
                  u[0]!,
                  u[1]!,
                ),
            );
            for (let i: number = 0; i < 4; i++) {
              const column: [number, number, number][] =
                AutoMovieEngineBernsteinSubdivision64.restrict(
                  rows.map(
                    (row: [number, number, number][]): [number, number, number] =>
                      row[i]!,
                  ),
                  v[0]!,
                  v[1]!,
                );
              for (let j: number = 0; j < 4; j++) {
                const id: number = patches[index]!.controlIds[4 * j + i]!,
                  point: Readonly<AutoMovieVector3Tuple> = column[j]!,
                  prior: Readonly<AutoMovieVector3Tuple> | null = values[id]!;
                if (prior)
                  prolongationDifferenceMm = Math.max(
                    prolongationDifferenceMm,
                    Math.hypot(
                      ...point.map(
                        (x: number, k: number): number => x - prior[k]!,
                      ),
                    ),
                  );
                else values[id] = point;
              }
            }
          }
          initialControlsMm = values.map(
            (
              point: Readonly<AutoMovieVector3Tuple> | null,
              id: number,
            ): Readonly<AutoMovieVector3Tuple> => {
              const value: Readonly<AutoMovieVector3Tuple> | null =
                controls[id] ?? point;
              if (!value)
                throw new Error("A prolonged coefficient has no predecessor");
              return value;
            },
          );
        }
        function locate(uv: readonly number[]): number {
        const found: number = layout.leaves.findIndex(
            (
              leaf: IAutoMovieRecoveryChartCollar.IResult["leaves"][number],
            ): boolean =>
              uv[0]! >= leaf.bounds[0] &&
              uv[0]! <= leaf.bounds[1] &&
              uv[1]! >= leaf.bounds[2] &&
              uv[1]! <= leaf.bounds[3],
          );
        if (found < 0)
            throw new Error(
              "A private correspondence lies outside the covering collar",
            );
        return found;
      }
        const observations: IAutoMovieRecoveryChartFit.IInput["observations"][number][] =
          [];
        function add(
          uv: readonly number[],
          pointMm: Readonly<AutoMovieVector3Tuple>,
          weight: number,
        ): void {
        const patch: number = locate(uv),
            r: readonly number[] = layout.leaves[patch]!.bounds;
        observations.push({
          patch,
          u: (uv[0]! - r[0]!) / (r[1]! - r[0]!),
          v: (uv[1]! - r[2]!) / (r[3]! - r[2]!),
          pointMm,
          weight,
        });
      }
        const weights: Float64Array = new Float64Array(input.verticesMm.length);
        let sourceAreaMm2: number = 0;
        for (const t of input.triangles) {
          const a: Readonly<AutoMovieVector3Tuple> = input.verticesMm[t[0]]!,
            b: Readonly<AutoMovieVector3Tuple> = input.verticesMm[t[1]]!,
            c: Readonly<AutoMovieVector3Tuple> = input.verticesMm[t[2]]!;
          const x: number[] = b.map(
            (value: number, k: number): number => value - a[k]!,
          ),
            y: number[] = c.map(
              (value: number, k: number): number => value - a[k]!,
            );
          const area: number =
            Math.hypot(
              x[1]! * y[2]! - x[2]! * y[1]!,
              x[2]! * y[0]! - x[0]! * y[2]!,
              x[0]! * y[1]! - x[1]! * y[0]!,
            ) / 2;
          if (area <= 0)
            throw new Error("Positive private source triangles are required");
          sourceAreaMm2 += area;
          for (const id of t) weights[id] += area / 3;
          add(
            [0, 1].map(
              (k: number): number =>
                t.reduce(
                  (sum: number, id: number): number =>
                    sum + input.parameters[id]![k]!,
                  0,
                ) / 3,
            ),
            [
              (a[0]! + b[0]! + c[0]!) / 3,
              (a[1]! + b[1]! + c[1]!) / 3,
              (a[2]! + b[2]! + c[2]!) / 3,
            ],
            area,
          );
        }
        input.verticesMm.forEach(
          (point: Readonly<AutoMovieVector3Tuple>, id: number): void => {
            if (weights[id]! > 0) add(input.parameters[id]!, point, weights[id]!);
          },
        );
        const all: Readonly<AutoMovieVector3Tuple>[] = [
          ...input.verticesMm,
          ...controls.filter(
            (
              p: Readonly<AutoMovieVector3Tuple> | null,
            ): p is Readonly<AutoMovieVector3Tuple> => p !== null,
          ),
        ];
        function extreme(
          pick: (a: number, b: number) => number,
          seed: number,
          k: 0 | 1 | 2,
        ): number {
        return all.reduce(
          (x: number, p: Readonly<AutoMovieVector3Tuple>): number =>
            pick(x, p[k]),
          seed,
        );
      }
        const lower: Readonly<AutoMovieVector3Tuple> = [
          extreme(Math.min, Infinity, 0),
          extreme(Math.min, Infinity, 1),
          extreme(Math.min, Infinity, 2),
        ];
        const upper: Readonly<AutoMovieVector3Tuple> = [
          extreme(Math.max, -Infinity, 0),
          extreme(Math.max, -Infinity, 1),
          extreme(Math.max, -Infinity, 2),
        ];
        // The initial problem owns the box; restricted boundary hulls cannot shrink it.
        retainedEnclosureMm ??= { lower, upper };
        let area: IAutoMovieRecoveryChartAreaObservations.IResult | undefined,
          reason: string | null = null;
        try {
          area = AutoMovieRecoveryObservation.collectChartAreaObservations({
            verticesMm: input.verticesMm,
            triangles: input.triangles,
            parameters: input.parameters,
            u: [0, 1],
            v: [0, 1],
            rectangles: layout.leaves.map(
              (
                leaf: IAutoMovieRecoveryChartCollar.IResult["leaves"][number],
              ): [number, number, number, number] => leaf.bounds,
            ),
            maxObservations: input.maxObservationRows,
            physicalGradientLengthMm: input.physicalGradientLengthMm,
          });
        } catch (failure: unknown) {
          reason = failure instanceof Error ? failure.message : String(failure);
        }
        const joint: IAutoMovieRecoveryChartFit.IResult = AutoMovieRecoveryChartFit.fit({
          controls,
          patches: patches.map(
            (
              patch: (typeof patches)[number],
              index: number,
            ): IAutoMovieRecoveryChartFit.IInput["patches"][number] => ({
              ...patch,
              parameterBounds: layout.leaves[index]!.bounds,
            }),
          ),
          relations: registry.relations,
          relationBudget: { maxTerms: 256, maxDepth: 64 },
          observations: area?.observations ?? observations,
          validation: observations,
          initialControlsMm,
          enclosureMm: retainedEnclosureMm,
          toleranceMm: input.toleranceMm,
          gradientTolerance: 1e-10,
          maxIterations: input.maxIterations,
        });
        if (previous)
          joint.diagnostics.push(
            `Previous field initialized by tensor de Casteljau restriction; maximum duplicate-owner binary64 differenceMm=${prolongationDifferenceMm}; initialization is not an exact-arithmetic certificate`,
          );
        if (reason) {
          joint.qualified = false;
          joint.diagnostics.push(
            `Area rows unavailable; retained point-fit candidate: ${reason}`,
          );
        }
        residualsMm.push(joint.maximumMm);
        areaRmsMm.push(area ? joint.rmsMm : null);
        attemptedPatches.push(patches.length);
        const {
          controls: controlsMm,
          ...report
        }: IAutoMovieRecoveryChartFit.IResult = joint;
        const candidate: IAutoMovieRecoveryChartLeafFit.IResult = {
          controlsMm,
          patches,
          qualified:
            input.curves.every(
              (curve: IAutoMoviePolylineFit): boolean => curve.toleranceMet,
            ) && joint.qualified,
          joint: report,
          leafLayout: {
            leaves: layout.leaves,
            edges: registry.edges,
            bindings: registry.bindings.map(
              (
                binding: IAutoMovieRecoveryChartLeafControls.IResult["bindings"][number],
              ): IAutoMovieRecoveryChartLeafControls.IResult["bindings"][number] => ({
                ...binding,
                patch: `${input.name}.${binding.patch}`,
              }),
            ),
          },
          areaObservation: {
            qualified: area !== undefined,
            rows: area?.observations.length ?? observations.length,
            sourceAreaMm2,
            quadratureMinimumRows: 49 * input.triangles.length,
            integratedAreaMm2: area?.integratedAreaMm2 ?? null,
            maximumRelativeAreaDiscrepancy:
              area?.maximumRelativeAreaDiscrepancy ?? null,
            reason,
          },
          refinement: {
            rounds: round,
            reason: joint.qualified
              ? "requested-observation-residual-met"
              : "collar-fit-unqualified",
            residualsMm: [...residualsMm],
            areaRmsMm: [...areaRmsMm],
            attemptedPatches: [...attemptedPatches],
          },
        };
        if (
          previous &&
          (!area ||
            joint.rmsMm > previous.joint.rmsMm ||
            joint.objectiveRmsMm >= previous.joint.objectiveRmsMm)
        ) {
          previous.refinement = {
            ...candidate.refinement,
            reason:
              "local-refinement-did-not-improve-declared-objective-without-area-regression",
          };
          return previous;
        }
        const deficient: boolean =
          (joint.observationRank !== null &&
            joint.observationRank < joint.unknownControls) ||
          (joint.dataRowRank !== null &&
            joint.dataRowRank < joint.unknownControls);
        if (
          !area ||
          joint.freeSupportMaximumMm <= input.toleranceMm ||
          deficient ||
          joint.unsupportedControls > 0 ||
          joint.optimality.physicalObjectiveGapUpperMm2 >
            input.toleranceMm ** 2 ||
          round >= input.maxRefinements
        )
          return candidate;
        let planned: typeof layout.leaves = layout.leaves;
        const wave: typeof splits = [];
        const marked: number[] = patches
          .map((_: (typeof patches)[number], i: number): number => i)
          .filter(
            (i: number): boolean =>
              joint.patchFreeSupportMaximumMm[i]! > input.toleranceMm,
          )
          .sort(
            (a: number, b: number): number =>
              joint.patchFreeSupportMaximumMm[b]! -
                joint.patchFreeSupportMaximumMm[a]! || a - b,
          );
        for (const index of marked) {
          const original: (typeof layout.leaves)[number] = layout.leaves[index]!,
            location: [number, number] | null =
              joint.patchMaximumLocations[index]!;
          if (!location) continue;
          let trial: typeof planned = planned;
          const additions: typeof splits = [];
          try {
            for (const axis of [0, 1] as const) {
              const phase: number =
                original.bounds[2 * axis]! +
                location[axis] *
                  (original.bounds[2 * axis + 1]! - original.bounds[2 * axis]!);
              const affected: typeof planned = trial.filter(
                (leaf: (typeof planned)[number]): boolean =>
                  leaf.bounds[0] >= original.bounds[0] &&
                  leaf.bounds[1] <= original.bounds[1] &&
                  leaf.bounds[2] >= original.bounds[2] &&
                  leaf.bounds[3] <= original.bounds[3] &&
                  phase > leaf.bounds[2 * axis]! &&
                  phase < leaf.bounds[2 * axis + 1]!,
              );
              for (const leaf of affected) {
                if (
                  !trial.some(
                    (current: (typeof trial)[number]): boolean =>
                      current.id === leaf.id,
                  )
                )
                  continue;
                const closed: IAutoMovieRecoveryChartRefinementClosure.IResult =
                  AutoMovieRecoveryObservation.closeChartRefinement({
                    leaves: trial,
                    request: { leaf: leaf.id, axis, parameter: phase },
                    maxLeaves: input.maxPatches,
                  });
                trial = closed.leaves;
                additions.push(
                  ...closed.splits.map(
                    (
                      split: (typeof closed.splits)[number],
                    ): (typeof splits)[number] => ({
                      leaf: split.leaf,
                      axis: split.axis,
                      parameter: split.parameter,
                    }),
                  ),
                );
              }
            }
            planned = trial;
            wave.push(...additions);
          } catch (error: unknown) {
            joint.diagnostics.push(
              `Residual split and interface closure rejected atomically: ${error instanceof Error ? error.message : String(error)}`,
            );
          }
        }
        if (!wave.length) {
          candidate.refinement.reason = "no-residual-split-closure-within-budget";
          return candidate;
        }
        previous = candidate;
        splits.push(...wave);
      } catch (failure: unknown) {
        if (!previous) throw failure;
        previous.refinement = {
          rounds: round,
          reason:
            "local-refinement-closure-or-budget-failed-prior-area-best-retained",
          residualsMm: [...residualsMm],
          areaRmsMm: [...areaRmsMm],
          attemptedPatches: [...attemptedPatches],
        };
        previous.joint.diagnostics.push(
          `Local refinement failed atomically: ${failure instanceof Error ? failure.message : String(failure)}`,
        );
        return previous;
      }
  }

  /**
   * Build two physical tangent observation directions for one affine source
   * triangle and a leaf. Supply millimetre vertices, positive-oriented UV
   * coordinates and a positive leaf. The exchange length converts the
   * derivative targets to millimetres. Unresolved geometry or arithmetic
   * throws.
   */
  export function createChartPhysicalJet(
    input: IAutoMovieRecoveryChartPhysicalJet.IInput,
  ): IAutoMovieRecoveryChartPhysicalJet.IResult {
    if (
      input.pointsMm.length !== 3 ||
      input.parameters.length !== 3 ||
      input.bounds.length !== 4 ||
      input.pointsMm.some((p: readonly number[]): boolean => p.length !== 3) ||
      input.parameters.some((p: readonly number[]): boolean => p.length !== 2) ||
      input.lengthMm <= 0
    )
      throw new Error(
        "Source triangle, UV addresses, leaf bounds and positive physical length are required",
      );
    const hu: number = input.bounds[1] - input.bounds[0],
      hv: number = input.bounds[3] - input.bounds[2];
    if (hu <= 0 || hv <= 0)
      throw new Error("A positive representable affine leaf is required");
    const a: number[] = input.pointsMm[1].map(
      (x: number, k: number): number => x - input.pointsMm[0][k]!,
    );
    const b: number[] = input.pointsMm[2].map(
      (x: number, k: number): number => x - input.pointsMm[0][k]!,
    );
    const ua: number = input.parameters[1][0] - input.parameters[0][0],
      va: number = input.parameters[1][1] - input.parameters[0][1];
    const ub: number = input.parameters[2][0] - input.parameters[0][0],
      vb: number = input.parameters[2][1] - input.parameters[0][1];
    const determinantUv: number = ua * vb - va * ub;
    const r11: number = Math.hypot(...a),
      bLength: number = Math.hypot(...b);
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    if (
      determinantUv <= 0 ||
      r11 <= 0 ||
      bLength <= 0 ||
      determinantUv === Infinity ||
      r11 === Infinity ||
      bLength === Infinity
    )
      throw new Error(
        "Positive representable UV orientation and noncollapsed physical edges are required",
      );
    const q1: number[] = a.map((x: number): number => x / r11);
    let r12: number = q1.reduce(
      (sum: number, x: number, k: number): number => sum + x * b[k]!,
      0,
    );
    const remainder: number[] = b.map(
      (x: number, k: number): number => x - r12 * q1[k]!,
    );
    const correction: number = q1.reduce(
      (sum: number, x: number, k: number): number => sum + x * remainder[k]!,
      0,
    );
    r12 += correction;
    for (let k: number = 0; k < 3; k++) remainder[k] -= correction * q1[k]!;
    const r22: number = Math.hypot(...remainder);
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    if (
      r22 <= Number.EPSILON * bLength ||
      r22 === Infinity ||
      Math.abs(r12) === Infinity
    )
      throw new Error(
        "The physical tangent frame is unresolved at binary64 angular precision",
      );
    const q2: number[] = remainder.map((x: number): number => x / r22);
    const sourceAreaMm2: number = r11 >= r22
      ? (r11 / 2) * r22
      : r11 * (r22 / 2);
    const tangentScaleRatio: number = Math.min(r11, r22) / Math.max(r11, r22);
    const reconstructionErrorMm: number = Math.max(
      Math.hypot(...a.map((x: number, k: number): number => x - q1[k]! * r11)),
      Math.hypot(
        ...b.map(
          (x: number, k: number): number => x - q1[k]! * r12 - q2[k]! * r22,
        ),
      ),
    );
    const shear: number = r12 / r11;
    const t00: number = ua / r11,
      t10: number = va / r11;
    const transverseU: number = ub - ua * shear,
      transverseV: number = vb - va * shear;
    const t01: number = transverseU / r22,
      t11: number = transverseV / r22;
    if (
      (ua !== 0 && t00 === 0) ||
      (va !== 0 && t10 === 0) ||
      (transverseU !== 0 && t01 === 0) ||
      (transverseV !== 0 && t11 === 0)
    )
      throw new Error("A nonzero UV-to-physical frame entry underflowed");
    // Equivalent product orders avoid a lost intermediate when the final row is representable.
    function scaled(value: number, width: number): number {
      if (value === 0) return 0;
      const candidates: number[] = [
        (input.lengthMm * value) / width,
        (input.lengthMm / width) * value,
        (value / width) * input.lengthMm,
      ];
      const found: number | undefined = candidates.find(
        (x: number): boolean => x !== 0,
      );
      if (found === undefined)
        throw new Error(
          "A nonzero physical derivative weight is not representable",
        );
      return found;
    }
    function direction(
      u: number,
      v: number,
      q: readonly number[],
    ): IRecoveryChartPhysicalJetDirectionResult {
      return {
        du: scaled(u, hu),
        dv: scaled(v, hv),
        targetMm: [
          input.lengthMm * q[0]!,
          input.lengthMm * q[1]!,
          input.lengthMm * q[2]!,
        ],
      };
    }
    const directions: [
      { du: number; dv: number; targetMm: [number, number, number] },
      { du: number; dv: number; targetMm: [number, number, number] },
    ] = [direction(t00, t10, q1), direction(t01, t11, q2)];
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    if (
      sourceAreaMm2 <= 0 ||
      tangentScaleRatio <= 0 ||
      sourceAreaMm2 === Infinity ||
      reconstructionErrorMm === Infinity ||
      directions.some(
        (d: (typeof directions)[number]): boolean =>
          (d.du === 0 && d.dv === 0) ||
          [d.du, d.dv, ...d.targetMm].some(
            (value: number): boolean => Math.abs(value) === Infinity,
          ),
      )
    )
      throw new Error("The physical tangent observation is not representable");
    return {
      directions,
      sourceAreaMm2,
      determinantUv,
      tangentScaleRatio,
      reconstructionErrorMm,
    };
  }

  /**
   * Split a unit-square rectangular leaf and propagate opposite interface
   * endpoints until every shared interval is nested or disjoint. Use global UV
   * split positions and stable leaf IDs. Invalid coverage, colliding child IDs
   * or an exceeded leaf budget throw without changing the input.
   */
  export function closeChartRefinement(
    input: IAutoMovieRecoveryChartRefinementClosure.IInput,
  ): IAutoMovieRecoveryChartRefinementClosure.IResult {
    type Leaf =
      IAutoMovieRecoveryChartRefinementClosure.IResult["leaves"][number];
    type Split =
      IAutoMovieRecoveryChartRefinementClosure.IResult["splits"][number];
    type Edge = { leaf: string; start: number; end: number };
    type Line = {
      axis: 0 | 1;
      value: number;
      positive: Edge[];
      negative: Edge[];
    };
    if (input.leaves.length === 0 || input.maxLeaves < input.leaves.length)
      throw new Error(
        "A covering private partition, split request and safe leaf budget are required",
      );
    const leaves: Map<string, Leaf> = new Map(),
      names: Set<string> = new Set(),
      splits: Split[] = [];
    for (const leaf of input.leaves) {
      if (
        !leaf ||
        !leaf.id.trim() ||
        names.has(leaf.id) ||
        !leaf.root.trim() ||
        leaf.level < 0 ||
        leaf.bounds.length !== 4 ||
        !leaf.bounds.every((x: number): boolean => x >= 0 && x <= 1) ||
        leaf.bounds[0] >= leaf.bounds[1] ||
        leaf.bounds[2] >= leaf.bounds[3]
      )
        throw new Error(
          "Private leaves need unique names, roots, safe levels and positive unit rectangles",
        );
      names.add(leaf.id);
      leaves.set(leaf.id, {
        id: leaf.id,
        root: leaf.root,
        level: leaf.level,
        bounds: [leaf.bounds[0], leaf.bounds[1], leaf.bounds[2], leaf.bounds[3]],
      });
    }
    function coverage(): void {
      const rows: Leaf[] = [...leaves.values()];
      const ys: number[] = [
        ...new Set(
          rows.flatMap((leaf: Leaf): number[] => [
            leaf.bounds[2],
            leaf.bounds[3],
          ]),
        ),
      ].sort((a: number, b: number): number => a - b);
      const indices: Map<number, number> = new Map(
        ys.map((y: number, i: number): [number, number] => [y, i]),
      );
      const events: IRecoveryChartRefinementClosureEvent[] = rows.flatMap(
        (leaf: Leaf): { x: number; lo: number; hi: number; delta: number }[] =>
          [1, -1].map(
            (
              delta: number,
              side: number,
            ): { x: number; lo: number; hi: number; delta: number } => ({
              x: leaf.bounds[side]!,
              lo: indices.get(leaf.bounds[2])!,
              hi: indices.get(leaf.bounds[3])! - 1,
              delta,
            }),
          ),
      );
      events.sort(
        (a: (typeof events)[number], b: (typeof events)[number]): number =>
          a.x - b.x,
      );
      if (
        ys[0] !== 0 ||
        ys.at(-1) !== 1 ||
        events[0]!.x !== 0 ||
        events.at(-1)!.x !== 1
      )
        throw new Error(
          "Private rectangles do not reach every unit-square boundary",
        );
      const minimum: number[] = new Array(4 * ys.length).fill(0),
        maximum: number[] = minimum.slice(),
        lazy: number[] = minimum.slice();
      function add(
        node: number,
        lo: number,
        hi: number,
        a: number,
        b: number,
        delta: number,
      ): void {
        if (a <= lo && hi <= b) {
          minimum[node]! += delta;
          maximum[node]! += delta;
          lazy[node]! += delta;
          return;
        }
        const middle: number = Math.floor((lo + hi) / 2);
        if (a <= middle) add(2 * node, lo, middle, a, b, delta);
        if (b > middle) add(2 * node + 1, middle + 1, hi, a, b, delta);
        minimum[node] =
          lazy[node]! + Math.min(minimum[2 * node]!, minimum[2 * node + 1]!);
        maximum[node] =
          lazy[node]! + Math.max(maximum[2 * node]!, maximum[2 * node + 1]!);
      }
      for (let at: number = 0; at < events.length; ) {
        const x: number = events[at]!.x;
        do {
          const event: (typeof events)[number] = events[at++]!;
          add(1, 0, ys.length - 2, event.lo, event.hi, event.delta);
        } while (at < events.length && events[at]!.x === x);
        if (
          at < events.length
            ? minimum[1] !== 1 || maximum[1] !== 1
            : minimum[1] !== 0 || maximum[1] !== 0
        )
          throw new Error(
            "Private rectangle coverage has a positive-area gap or overlap",
          );
      }
    }
    coverage();
    function split(request: Split): void {
      const parent: Leaf | undefined = leaves.get(request.leaf);
      if (!parent || (request.axis !== 0 && request.axis !== 1))
        throw new Error(
          "A closure split requires a retained leaf, axis and global phase",
        );
      const lower: number = 2 * request.axis,
        upper: number = lower + 1;
      if (
        request.parameter <= parent.bounds[lower]! ||
        request.parameter >= parent.bounds[upper]!
      )
        throw new Error("A closure split is not representably inside its leaf");
      if (leaves.size >= input.maxLeaves)
        throw new Error("Private interface closure exceeds maxLeaves");
      if (names.has(`${parent.id}.0`) || names.has(`${parent.id}.1`))
        throw new Error(
          "Closure child levels or names cannot be represented uniquely",
        );
      leaves.delete(parent.id);
      for (const side of [0, 1] as const) {
        const id: string = `${parent.id}.${side}`,
          bounds: Leaf["bounds"] = [...parent.bounds];
        bounds[side === 0 ? upper : lower] = request.parameter;
        names.add(id);
        leaves.set(id, {
          id,
          root: parent.root,
          level: parent.level + 1,
          bounds,
        });
      }
      splits.push({ ...request });
    }
    split({ ...input.request, reason: "requested" });
    for (;;) {
      const lines: Map<string, Line> = new Map();
      for (const leaf of leaves.values())
        for (const side of [0, 1, 2, 3] as const) {
          const axis: 0 | 1 = side % 2 === 0 ? 0 : 1,
            value: number =
              leaf.bounds[side === 0
                ? 2
                : side === 1
                  ? 1
                  : side === 2
                    ? 3
                    : 0]!;
          if (value === 0 || value === 1) continue;
          const key: string = `${axis}:${value}`;
          if (!lines.has(key))
            lines.set(key, { axis, value, positive: [], negative: [] });
          lines
            .get(key)!
            [
              side < 2 ? "positive" : "negative"
            ].push({ leaf: leaf.id, start: leaf.bounds[2 * axis]!, end: leaf.bounds[2 * axis + 1]! });
        }
      let next: Split | undefined;
      for (const line of [...lines.values()].sort(
        (a: Line, b: Line): number => a.axis - b.axis || a.value - b.value,
      )) {
        function order(a: Edge, b: Edge): number {
          return (
            a.start - b.start ||
            a.end - b.end ||
            AutoMovieEngineText.compareCodeUnits(a.leaf, b.leaf)
          );
        }
        line.positive.sort(order);
        line.negative.sort(order);
        for (
          let a: number = 0, b: number = 0;
          a < line.positive.length && b < line.negative.length;
        ) {
          const first: Edge = line.positive[a]!,
            second: Edge = line.negative[b]!;
          if (
            first.start < second.start &&
            second.start < first.end &&
            first.end < second.end
          )
            next = {
              leaf: second.leaf,
              axis: line.axis,
              parameter: first.end,
              reason: "interface-closure",
            };
          else if (
            second.start < first.start &&
            first.start < second.end &&
            second.end < first.end
          )
            next = {
              leaf: first.leaf,
              axis: line.axis,
              parameter: second.end,
              reason: "interface-closure",
            };
          if (next) break;
          if (first.end <= second.end) a++;
          if (second.end <= first.end) b++;
        }
        if (next) break;
      }
      if (!next) break;
      split(next);
    }
    coverage();
    return {
      leaves: [...leaves.values()].sort((a: Leaf, b: Leaf): number =>
        AutoMovieEngineText.compareCodeUnits(a.id, b.id),
      ),
      splits,
      diagnostics: [
        `Private interface closure applied ${splits.length - 1} propagated splits after one requested split; exact rectangle coverage and opposed laminar intervals checked`,
        "Coefficient C0 constraints, field prolongation, added degrees of freedom and source correspondence require separate consumer validation",
      ],
    };
  }

  /**
   * Prepare private scalar-clipped source-cell observations. Keep the supplied
   * source incidence and heights unchanged across queries. Each query supplies
   * the complete original face population intersecting its closed interval in
   * ascending order. Results report unclassified connectivity, boundary and
   * contact evidence.
   */
  export function createEventRegion(
    source: IAutoMovieRecoveryEventRegion.ISource,
  ): (
    query: IAutoMovieRecoveryEventRegion.IQuery,
  ) => IAutoMovieRecoveryEventRegion.IResult {
    /*
     * Prepare private scalar-clipped source-cell ownership and boundary incidence
     * observations. Every query supplies all faces with max(height)>=before and
     * min(height)<=after, in original face order. The implicit cell is that face's
     * barycentric domain intersected with the closed scalar interval; no source
     * triangle array or generated mesh is returned. Source and returned private
     * addresses must be discarded before engine publication. Original source edges
     * share declared incidence; cut edges remain face occurrences, so coincident or
     * parallel cut edges are not welded. Raw and canonical incidence are explicit
     * alternatives, not assumed equivalent. Plane strata require one external owner
     * when adjacent slabs are combined. Connectivity/topology never establishes a
     * regular or event chart: every component remains unclassified, with all
     * unsupported evidence retained.
     */
    const prepared: IAutoMovieRecoveryEventRegionSource.IResult =
      AutoMovieRecoveryObservation.createEventRegionSource(source);
    return (
      query: IAutoMovieRecoveryEventRegion.IQuery,
    ): IAutoMovieRecoveryEventRegion.IResult => {
      const work: IAutoMovieRecoveryEventRegionCells.IResult =
        AutoMovieRecoveryObservation.createEventRegionCells(
          source,
          prepared,
          query,
        );
      const topology: IAutoMovieRecoveryEventRegionTopology.IResult =
        AutoMovieRecoveryObservation.createEventRegionTopology(
          source,
          prepared,
          work,
        );
      return AutoMovieRecoveryObservation.createEventRegionPorts(
        source,
        prepared,
        work,
        topology,
        query,
      );
    };
  }

  /**
   * Clip the supplied ordered original faces against finite closed scalar
   * bounds in one prepared event-region source. Return temporary private cells
   * and their original face and edge associations. Invalid bounds, candidate
   * addresses or lost source-edge support throw.
   */
  export function createEventRegionCells(
    source: IAutoMovieRecoveryEventRegion.ISource,
    prepared: IAutoMovieRecoveryEventRegionSource.IResult,
    query: IAutoMovieRecoveryEventRegion.IQuery,
  ): IAutoMovieRecoveryEventRegionCells.IResult {
    const {
      address,
      pair,
      ranks,
      collapsed,
      duplicate,
    }: IAutoMovieRecoveryEventRegionSource.IResult = prepared;
    const lower: number = query.beforeMm,
      upper: number = query.afterMm;
    if (lower >= upper)
      throw new Error("Increasing event-region bounds are required");
    const result: IAutoMovieRecoveryEventRegion.IResult = {
      incidence: source.incidence,
      boundsMm: [lower, upper],
      coverage: {
        candidateFaces: query.candidates.length,
        outsideCandidates: 0,
        completeness: "caller-premise",
      },
      nodes: [],
      aliases: [],
      cells: [],
      occurrences: [],
      components: [],
      contacts: [],
      ports: [],
      issues: [],
    };
    const nodeMap: Map<string, IAutoMovieRecoverySourceCellNode> = new Map(),
      cellNodes: Map<number, IAutoMovieRecoverySourceCellNode[]> = new Map(),
      faceCells: Map<number, number> = new Map();
    function issue(
      code: AutoMovieRecoverySourceTopologyIssueCode,
      cells: number[],
      occurrences: string[] = [],
      ports: string[] = [],
    ): number {
      const id: number = result.issues.length;
      result.issues.push({
        code,
        cells: [...new Set(cells)],
        faces: [
          ...new Set(cells.map((i: number): number => result.cells[i].face)),
        ],
        occurrences,
        ports,
      });
      return id;
    }
    function vertex(id: number): IAutoMovieRecoverySourceCellNode {
      return {
        id: `v:${id}`,
        incidenceId: `v:${address(id)}`,
        vertices: [id],
        scalar: source.heights[id],
      };
    }
    function clip(
      polygon: IAutoMovieRecoverySourceCellNode[],
      level: number,
      above: boolean,
    ): IAutoMovieRecoverySourceCellNode[] {
      const output: IAutoMovieRecoverySourceCellNode[] = [];
      for (let i: number = 0; i < polygon.length; i++) {
        const a: IAutoMovieRecoverySourceCellNode =
            polygon[(i + polygon.length - 1) % polygon.length],
          b: IAutoMovieRecoverySourceCellNode = polygon[i];
        const insideA: boolean = above ? a.scalar >= level : a.scalar <= level,
          insideB: boolean = above ? b.scalar >= level : b.scalar <= level;
        // On-plane endpoints are retained by their own corner occurrence, not emitted twice.
        // Repeated original corners remain repeated; they are evidence of a collapsed face.
        if (insideA !== insideB && a.scalar !== level && b.scalar !== level) {
          const vertices: number[] = [
            ...new Set([...a.vertices, ...b.vertices]),
          ].sort((a: number, b: number): number => a - b);
          if (vertices.length !== 2)
            throw new Error("Scalar clipping lost its original edge support");
          output.push({
            id: `x:${pair(vertices[0], vertices[1])}:${level}`,
            incidenceId: `x:${pair(address(vertices[0]), address(vertices[1]))}:${level}`,
            vertices,
            scalar: level,
          });
        }
        if (insideB) output.push(b);
      }
      return output;
    }
    let previous: number = -1;
    for (const face of query.candidates) {
      if (face <= previous || face >= source.triangles.length)
        throw new Error(
          "Event candidates must be increasing original face addresses",
        );
      previous = face;
      const triangle: Triangle = source.triangles[face],
        heights: number[] = triangle.map(
          (v: number): number => source.heights[v],
        );
      const polygon: IAutoMovieRecoverySourceCellNode[] = clip(
        clip(triangle.map(vertex), lower, true),
        upper,
        false,
      );
      if (!polygon.length) {
        result.coverage.outsideCandidates++;
        continue;
      }
      const min: number = Math.min(...heights),
        max: number = Math.max(...heights);
      // Dimension belongs to the abstract reference triangle, even when source geometry collapses.
      const contactCount: number =
        max === lower && min < lower
          ? heights.filter((h: number): boolean => h === lower).length
          : min === upper && max > upper
            ? heights.filter((h: number): boolean => h === upper).length
            : 3;
      const dimension: Cell["dimension"] =
        contactCount === 1 ? 0 : contactCount === 2 ? 1 : 2;
      const plane: number | undefined =
        dimension < 2
          ? polygon[0].scalar
          : min === max && (min === lower || min === upper)
            ? min
            : undefined;
      const cell: Cell = {
        id: result.cells.length,
        face,
        dimension,
        sourceGeometryRank: ranks[face]! < 1 ? 0 : ranks[face] === 1 ? 1 : 2,
        scalarKind:
          dimension < 2
            ? "boundary-contact"
            : min !== max
              ? "varying"
              : min === lower
                ? "flat-before"
                : min === upper
                  ? "flat-after"
                  : "flat-interior",
        stratum:
          plane === undefined
            ? { kind: "open-slab", beforeMm: lower, afterMm: upper }
            : { kind: "plane", coordinateMm: plane },
        nodes: polygon.map((p: IAutoMovieRecoverySourceCellNode): string => p.id),
        component: null,
        orientationFlip: null,
      };
      result.cells.push(cell);
      cellNodes.set(cell.id, polygon);
      faceCells.set(face, cell.id);
      for (const node of polygon)
        if (!nodeMap.has(node.id)) nodeMap.set(node.id, node);
      if (collapsed.has(face)) issue("collapsed-declared-incidence", [cell.id]);
      if (duplicate.has(face)) issue("duplicate-face-occurrence", [cell.id]);
      if (ranks[face] < 2) issue("source-geometry-rank-below-two", [cell.id]);
      if (min === max) issue("flat-source-face", [cell.id]);
    }
    result.nodes = [...nodeMap.values()];
    result.aliases = result.nodes
      .filter(
        (node: IAutoMovieRecoverySourceCellNode): boolean =>
          node.id !== node.incidenceId,
      )
      .map(
        (
          node: IAutoMovieRecoverySourceCellNode,
        ): IAutoMovieRecoveryEventRegion.IResult["aliases"][number] => ({
          rawNode: node.id,
          incidenceId: node.incidenceId,
        }),
      );

    return { result, lower, upper, nodeMap, cellNodes, faceCells, issue };
  }

  /**
   * Attach observed boundary ports and contacts to a classified private
   * connectivity query. Use the same source, cell and topology records. Return
   * original support and qualification reasons; port metadata alone carries no
   * fitted chart.
   */
  export function createEventRegionPorts(
    source: IAutoMovieRecoveryEventRegion.ISource,
    prepared: IAutoMovieRecoveryEventRegionSource.IResult,
    work: IAutoMovieRecoveryEventRegionCells.IResult,
    topology: IAutoMovieRecoveryEventRegionTopology.IResult,
    query: IAutoMovieRecoveryEventRegion.IQuery,
  ): IAutoMovieRecoveryEventRegion.IResult {
    const { size, address, pair }: IAutoMovieRecoveryEventRegionSource.IResult =
      prepared;
    const {
      result,
      faceCells,
      cellNodes,
      issue,
    }: IAutoMovieRecoveryEventRegionCells.IResult = work;
    const {
      edges,
      cellOccurrences,
      vertexComponents,
      vertexCells,
    }: IAutoMovieRecoveryEventRegionTopology.IResult = topology;
    for (const [vertex, members] of vertexComponents)
      if (members.size > 1)
        issue("point-contact-between-edge-components", [
          ...vertexCells.get(vertex)!,
        ]);
    for (const cell of result.cells)
      if (cell.dimension < 2)
        result.contacts.push({
          cell: cell.id,
          touchingComponents: [
            ...new Set(
              cellNodes
                .get(cell.id)!
                .flatMap((p: Node): number[] => [
                  ...(vertexComponents.get(p.incidenceId) ?? []),
                ]),
            ),
          ].sort((a: number, b: number): number => a - b),
        });
    const portIds: Set<string> = new Set();
    for (const port of query.ports) {
      if (
        !port.id ||
        portIds.has(port.id) ||
        !["before", "after", "physical"].includes(port.side)
      )
        throw new Error(
          "Distinct named ports and explicit boundary sides are required",
        );
      const reference: PortReference = port.reference;
      if (
        reference.kind === "boundary"
          ? !reference.name
          : reference.section < 0 ||
            !(reference.kind === "contact"
              ? reference.observation >= 0
              : (reference.kind === "closed" || reference.kind === "open") &&
                reference.curve >= 0)
      )
        throw new Error("A port requires a typed source-free reference");
      portIds.add(port.id);
      const support: Set<number> = new Set(port.faces);
      if (
        [...support].some(
          (face: number): boolean => face < 0 || face >= source.triangles.length,
        )
      )
        throw new Error("Port support requires original source face addresses");
      const portEdges: Set<string> = new Set(
        (port.edges ?? []).map((edge: readonly [number, number]): string => {
          if (
            edge.length !== 2 ||
            edge.some((v: number): boolean => v < 0 || v >= size)
          )
            throw new Error(
              "Port edges require original source vertex addresses",
            );
          return `e:${pair(address(edge[0]), address(edge[1]))}`;
        }),
      );
      const cells: number[] = [...support]
        .flatMap((face: number): number[] =>
          faceCells.has(face) ? [faceCells.get(face)!] : [],
        )
        .sort((a: number, b: number): number => a - b);
      const components: number[] = [
        ...new Set(
          cells.flatMap((id: number): number[] =>
            result.cells[id].component === null
              ? []
              : [result.cells[id].component!],
          ),
        ),
      ].sort((a: number, b: number): number => a - b);
      const occurrences: string[] = cells
        .flatMap((cell: number): Occurrence[] => cellOccurrences.get(cell) ?? [])
        .filter(
          (row: Occurrence): boolean =>
            (port.side === "physical"
              ? row.physicalBoundary &&
                (!portEdges.size || portEdges.has(row.edge))
              : row.side === port.side) && edges.get(row.edge)!.length === 1,
        )
        .map((row: Occurrence): string => row.id);
      const status: IAutoMovieRecoveryEventRegion.IResult["ports"][number]["status"] =
        components.length > 1
          ? "ambiguous"
          : components.length === 1 && occurrences.length
            ? "unique-component"
            : cells.length &&
                cells.every(
                  (id: number): boolean => result.cells[id].dimension < 2,
                )
              ? "contact-only"
              : "missing";
      result.ports.push({
        id: port.id,
        reference: port.reference,
        cells,
        components,
        occurrences,
        status,
      });
      if (status === "ambiguous" || status === "missing")
        issue(
          status === "ambiguous"
            ? "port-ambiguous-ownership"
            : "port-missing-ownership",
          cells,
          occurrences,
          [port.id],
        );
    }
    const claims: Map<string, string[]> = new Map();
    const occurrenceById: Map<string, Occurrence> = new Map(
      result.occurrences.map((row: Occurrence): [string, Occurrence] => [
        row.id,
        row,
      ]),
    );
    for (const port of result.ports)
      for (const occurrence of port.occurrences) {
        if (!claims.has(occurrence)) claims.set(occurrence, []);
        claims.get(occurrence)!.push(port.id);
      }
    for (const [id, ports] of claims)
      if (ports.length > 1) {
        const occurrence: Occurrence = occurrenceById.get(id)!;
        issue(
          "overlapping-port-boundary-claims",
          [occurrence.cell],
          [id],
          ports,
        );
      }
    result.issues.forEach((entry: Issue, i: number): void => {
      const components: Set<number> = new Set(
        entry.cells.flatMap((id: number): number[] =>
          result.cells[id].component === null
            ? []
            : [result.cells[id].component!],
        ),
      );
      for (const component of components)
        result.components[component].issueIds.push(i);
    });
    return result;
  }

  /**
   * Prepare source incidence, exact duplicate/collapse evidence and scalar
   * ranks for reusable event-region queries. Supply ordered source geometry and
   * aligned finite millimetre heights. Malformed source addresses or
   * inconsistent scalar data throw.
   */
  export function createEventRegionSource(
    source: IAutoMovieRecoveryEventRegion.ISource,
  ): IAutoMovieRecoveryEventRegionSource.IResult {
    const size: number = source.verticesMm.length;
    if (
      size === 0 ||
      source.heights.length !== size ||
      source.canon.length !== size
    )
      throw new Error("An aligned nonempty private source is required");
    // Binary64 coordinates are integers in units of 2^-1074 mm.
    function integer(x: number): bigint {
      const { significand, exponent }: IAutoMovieBinary64Dyadic =
        AutoMovieEngineMath.decomposeFiniteBinary64(x);
      return significand << BigInt(exponent + 1074);
    }
    const encoded: bigint[][] = [];
    for (let i: number = 0; i < size; i++) {
      const p: V = source.verticesMm[i],
        canonical: number = source.canon[i];
      if (
        p.length !== 3 ||
        canonical < 0 ||
        canonical >= size ||
        source.canon[canonical] !== canonical
      )
        throw new Error(
          "Private source positions, heights and canonical addresses must align",
        );
      if (
        source.incidence === "canonical" &&
        (source.heights[i] !== source.heights[canonical] ||
          p.some(
            (x: number, k: number): boolean =>
              x !== source.verticesMm[canonical][k],
          ))
      )
        throw new Error(
          "Canonical incidence must preserve exact positions and scalar heights",
        );
      encoded.push(p.map(integer));
    }
    const ranks: Uint8Array = new Uint8Array(source.triangles.length);
    const duplicate: Set<number> = new Set(),
      collapsed: Set<number> = new Set();
    const firstFaces: Map<string, number> = new Map(),
      sourceEdges: Map<string, number> = new Map();
    function address(vertex: number): number {
      return source.incidence === "raw" ? vertex : source.canon[vertex];
    }
    function pair(a: number, b: number): string {
      return a < b ? `${a}:${b}` : `${b}:${a}`;
    }
    for (let i: number = 0; i < source.triangles.length; i++) {
      const t: Triangle = source.triangles[i];
      if (t.length !== 3 || t.some((v: number): boolean => v < 0 || v >= size))
        throw new Error(
          "Private source faces require valid original vertex addresses",
        );
      const ids: number[] = t.map(address),
        key: string = [...ids]
          .sort((a: number, b: number): number => a - b)
          .join(":");
      for (let k: number = 0; k < 3; k++) {
        const edge: string = `e:${pair(ids[k], ids[(k + 1) % 3])}`;
        sourceEdges.set(edge, (sourceEdges.get(edge) ?? 0) + 1);
      }
      if (new Set(ids).size !== 3) collapsed.add(i);
      if (firstFaces.has(key)) {
        duplicate.add(firstFaces.get(key)!);
        duplicate.add(i);
      } else firstFaces.set(key, i);
      const p: bigint[] = encoded[t[0]],
        u: bigint[] = encoded[t[1]].map(
          (x: bigint, k: number): bigint => x - p[k],
        ),
        v: bigint[] = encoded[t[2]].map(
          (x: bigint, k: number): bigint => x - p[k],
        );
      ranks[i] = [
        u[1] * v[2] - u[2] * v[1],
        u[2] * v[0] - u[0] * v[2],
        u[0] * v[1] - u[1] * v[0],
      ].some((x: bigint): boolean => x !== 0n)
        ? 2
        : [...u, ...v].some((x: bigint): boolean => x !== 0n)
          ? 1
          : 0;
    }
    encoded.length = 0;
    firstFaces.clear();

    return { size, ranks, duplicate, collapsed, sourceEdges, address, pair };
  }

  /**
   * Describe components and boundary incidence in one clipped cell query.
   * Report orientability, vertex links, cycles and local unsupported conditions
   * from the supplied private incidence. Keep topology and later chart
   * qualification separate.
   */
  export function createEventRegionTopology(
    _source: IAutoMovieRecoveryEventRegion.ISource,
    prepared: IAutoMovieRecoveryEventRegionSource.IResult,
    work: IAutoMovieRecoveryEventRegionCells.IResult,
  ): IAutoMovieRecoveryEventRegionTopology.IResult {
    const {
      address,
      pair,
      sourceEdges,
      collapsed,
    }: IAutoMovieRecoveryEventRegionSource.IResult = prepared;
    const {
      result,
      lower,
      upper,
      nodeMap,
      cellNodes,
      issue,
    }: IAutoMovieRecoveryEventRegionCells.IResult = work;
    const parent: number[] = result.cells.map(
      (_: Cell, i: number): number => i,
    );
    const rank: Uint8Array = new Uint8Array(parent.length);
    function root(id: number): number {
      let r: number = id;
      while (parent[r] !== r) r = parent[r];
      while (parent[id] !== id) {
        const next: number = parent[id];
        parent[id] = r;
        id = next;
      }
      return r;
    }
    function join(a: number, b: number): void {
      let u: number = root(a),
        v: number = root(b);
      if (u === v) return;
      if (rank[u] < rank[v] || (rank[u] === rank[v] && u > v)) [u, v] = [v, u];
      parent[v] = u;
      if (rank[u] === rank[v]) rank[u]++;
    }
    const edges: Map<string, IAutoMovieRecoverySourceHalfedge[]> = new Map(),
      cellOccurrences: Map<number, IAutoMovieRecoverySourceHalfedge[]> =
        new Map();
    for (const cell of result.cells) {
      if (cell.dimension !== 2) continue;
      const nodes: Node[] = cellNodes.get(cell.id)!;
      for (let i: number = 0; i < nodes.length; i++) {
        const a: Node = nodes[i],
          b: Node = nodes[(i + 1) % nodes.length],
          support: number[] = [...new Set([...a.vertices, ...b.vertices])];
        const side: IAutoMovieRecoverySourceHalfedge["side"] =
          a.scalar === lower && b.scalar === lower
            ? "before"
            : a.scalar === upper && b.scalar === upper
              ? "after"
              : "physical";
        const edge: string =
          support.length <= 2
            ? `e:${pair(address(support[0]), address(support.at(-1)!))}`
            : `f:${cell.face}:${side}`;
        const occurrence: IAutoMovieRecoverySourceHalfedge = {
          id: `${cell.id}.${i}`,
          cell: cell.id,
          face: cell.face,
          from: a.id,
          to: b.id,
          edge,
          side,
          physicalBoundary: sourceEdges.get(edge) === 1,
          component: -1,
        };
        result.occurrences.push(occurrence);
        if (!edges.has(edge)) edges.set(edge, []);
        edges.get(edge)!.push(occurrence);
        if (!cellOccurrences.has(cell.id)) cellOccurrences.set(cell.id, []);
        cellOccurrences.get(cell.id)!.push(occurrence);
      }
    }
    for (const uses of edges.values())
      for (let i: number = 1; i < uses.length; i++)
        join(uses[0].cell, uses[i].cell);
    const components: Map<number, Component> = new Map();
    for (const cell of result.cells)
      if (cell.dimension === 2) {
        const r: number = root(cell.id);
        if (!components.has(r)) {
          const component: Component = {
            id: result.components.length,
            cells: [],
            faces: [],
            classification: "unclassified",
            topology: {
              vertices: 0,
              edges: 0,
              faces: 0,
              euler: null,
              manifold: false,
              orientable: null,
              inputOrientationConsistent: true,
              boundaryCycles: 0,
              genus: null,
            },
            cycles: [],
            unresolvedBoundary: [],
            issueIds: [],
          };
          components.set(r, component);
          result.components.push(component);
        }
        const component: Component = components.get(r)!;
        cell.component = component.id;
        component.cells.push(cell.id);
        component.faces.push(cell.face);
      }
    const componentOccurrences: Map<number, IAutoMovieRecoverySourceHalfedge[]> =
      new Map();
    for (const occurrence of result.occurrences) {
      occurrence.component = result.cells[occurrence.cell].component!;
      if (!componentOccurrences.has(occurrence.component))
        componentOccurrences.set(occurrence.component, []);
      componentOccurrences.get(occurrence.component)!.push(occurrence);
    }
    function incidence(raw: string): string {
      return nodeMap.get(raw)!.incidenceId;
    }
    const vertexComponents: Map<string, Set<number>> = new Map(),
      vertexCells: Map<string, Set<number>> = new Map();
    for (const component of result.components) {
      const uses: IAutoMovieRecoverySourceHalfedge[] =
        componentOccurrences.get(component.id) ?? [];
      const byEdge: Map<string, IAutoMovieRecoverySourceHalfedge[]> = new Map(),
        vertices: Set<string> = new Set();
      for (const use of uses) {
        if (!byEdge.has(use.edge)) byEdge.set(use.edge, []);
        byEdge.get(use.edge)!.push(use);
        for (const raw of [use.from, use.to]) {
          const id: string = incidence(raw);
          vertices.add(id);
          if (!vertexComponents.has(id)) vertexComponents.set(id, new Set());
          vertexComponents.get(id)!.add(component.id);
          if (!vertexCells.has(id)) vertexCells.set(id, new Set());
          vertexCells.get(id)!.add(use.cell);
        }
      }
      const boundary: IAutoMovieRecoverySourceHalfedge[] = [],
        adjacency: Map<number, IRecoveryEventRegionTopologyAdjacencyEntryItem[]> =
          new Map();
      let manifold: boolean = true,
        simpleCells: boolean = true;
      for (const cell of component.cells) {
        const ids: string[] = cellNodes
          .get(cell)!
          .map((p: Node): string => p.incidenceId);
        if (
          ids.length < 3 ||
          collapsed.has(result.cells[cell].face) ||
          new Set(ids).size !== ids.length
        ) {
          simpleCells = false;
          manifold = false;
          issue("repeated-cell-incidence-vertex", [cell]);
        }
      }
      for (const rows of byEdge.values()) {
        if (rows.length === 1) boundary.push(rows[0]);
        if ((sourceEdges.get(rows[0].edge) ?? 0) > 2)
          issue(
            "nonmanifold-source-edge",
            rows.map((r: IAutoMovieRecoverySourceHalfedge): number => r.cell),
            rows.map((r: IAutoMovieRecoverySourceHalfedge): string => r.id),
          );
        if (rows.length > 2) {
          manifold = false;
          issue(
            "nonmanifold-edge-incidence",
            rows.map((r: IAutoMovieRecoverySourceHalfedge): number => r.cell),
            rows.map((r: IAutoMovieRecoverySourceHalfedge): string => r.id),
          );
        }
        if (rows.length === 2) {
          const same: boolean =
            incidence(rows[0].from) === incidence(rows[1].from);
          if (same) component.topology.inputOrientationConsistent = false;
          for (let i: number = 0; i < 2; i++) {
            if (!adjacency.has(rows[i].cell)) adjacency.set(rows[i].cell, []);
            adjacency
              .get(rows[i].cell)!
              .push({ cell: rows[1 - i].cell, flip: same });
          }
        }
      }
      const flips: Map<number, boolean> = new Map();
      let orientable: boolean = true;
      for (const start of component.cells)
        if (!flips.has(start)) {
          flips.set(start, false);
          const queue: number[] = [start];
          for (let i: number = 0; i < queue.length; i++) {
            const current: boolean = flips.get(queue[i])!;
            for (const link of adjacency.get(queue[i]) ?? []) {
              const next: boolean = current !== link.flip;
              if (!flips.has(link.cell)) {
                flips.set(link.cell, next);
                queue.push(link.cell);
              } else if (flips.get(link.cell) !== next) orientable = false;
            }
          }
        }
      const boundaryVertices: Set<string> = new Set(
        boundary.flatMap((row: IAutoMovieRecoverySourceHalfedge): string[] => [
          incidence(row.from),
          incidence(row.to),
        ]),
      );
      const links: Map<string, IRecoveryEventRegionTopologyLinksEntryItem[]> =
        new Map();
      for (const cell of component.cells) {
        const rows: IAutoMovieRecoverySourceHalfedge[] =
          cellOccurrences.get(cell) ?? [];
        for (let i: number = 0; i < rows.length; i++) {
          const id: string = incidence(rows[i].from);
          if (!links.has(id)) links.set(id, []);
          links.get(id)!.push({
            a: rows[(i + rows.length - 1) % rows.length].edge,
            b: rows[i].edge,
          });
        }
      }
      for (const [vertex, rows] of links) {
        const graph: Map<string, string[]> = new Map();
        for (const edge of rows) {
          if (!graph.has(edge.a)) graph.set(edge.a, []);
          if (!graph.has(edge.b)) graph.set(edge.b, []);
          graph.get(edge.a)!.push(edge.b);
          graph.get(edge.b)!.push(edge.a);
        }
        const queue: string[] = [graph.keys().next().value!],
          seen: Set<string> = new Set(queue);
        for (let i: number = 0; i < queue.length; i++)
          for (const next of graph.get(queue[i])!)
            if (!seen.has(next)) {
              seen.add(next);
              queue.push(next);
            }
        const degrees: number[] = [...graph.values()].map(
          (list: string[]): number => list.length,
        ),
          ends: number = degrees.filter((d: number): boolean => d === 1).length;
        if (
          seen.size !== graph.size ||
          degrees.some((d: number): boolean => d < 1 || d > 2) ||
          ends !== (boundaryVertices.has(vertex) ? 2 : 0)
        ) {
          manifold = false;
          issue(
            "nonmanifold-vertex-link",
            [...vertexCells.get(vertex)!].filter(
              (id: number): boolean =>
                result.cells[id].component === component.id,
            ),
          );
        }
      }
      const boundaryAt: Map<string, IAutoMovieRecoverySourceHalfedge[]> =
        new Map();
      for (const row of boundary)
        for (const id of [incidence(row.from), incidence(row.to)]) {
          if (!boundaryAt.has(id)) boundaryAt.set(id, []);
          boundaryAt.get(id)!.push(row);
        }
      const visited: Set<string> = new Set();
      for (const first of boundary)
        if (!visited.has(first.id)) {
          const queue: IAutoMovieRecoverySourceHalfedge[] = [first],
            members: Set<string> = new Set([first.id]),
            expanded: Set<string> = new Set();
          for (let i: number = 0; i < queue.length; i++)
            for (const vertex of [
              incidence(queue[i].from),
              incidence(queue[i].to),
            ])
              if (!expanded.has(vertex)) {
                expanded.add(vertex);
                for (const next of boundaryAt.get(vertex)!)
                  if (!members.has(next.id)) {
                    members.add(next.id);
                    queue.push(next);
                  }
              }
          for (const row of queue) visited.add(row.id);
          if (
            queue.some(
              (row: IAutoMovieRecoverySourceHalfedge): boolean =>
                incidence(row.from) === incidence(row.to) ||
                [incidence(row.from), incidence(row.to)].some(
                  (id: string): boolean => boundaryAt.get(id)!.length !== 2,
                ),
            )
          ) {
            component.unresolvedBoundary.push(
              ...queue.map((r: IAutoMovieRecoverySourceHalfedge): string => r.id),
            );
            issue(
              "boundary-is-not-a-simple-cycle",
              queue.map((r: IAutoMovieRecoverySourceHalfedge): number => r.cell),
              queue.map((r: IAutoMovieRecoverySourceHalfedge): string => r.id),
            );
            continue;
          }
          const cycle: Component["cycles"][number] = {
            occurrences: [],
            nodes: [],
            orientation: manifold && orientable ? "coherent" : "unqualified",
          };
          let row: IAutoMovieRecoverySourceHalfedge = first,
            at: string = incidence(
              orientable && flips.get(first.cell) ? first.to : first.from,
            );
          do {
            const direction: 1 | -1 = incidence(row.from) === at ? 1 : -1;
            cycle.occurrences.push({ id: row.id, direction });
            cycle.nodes.push(at);
            at = incidence(direction === 1 ? row.to : row.from);
            row = boundaryAt
              .get(at)!
              .find(
                (candidate: IAutoMovieRecoverySourceHalfedge): boolean =>
                  candidate.id !== row.id,
              )!;
          } while (row.id !== first.id);
          component.cycles.push(cycle);
        }
      const euler: number | null = simpleCells
        ? vertices.size - byEdge.size + component.cells.length
        : null;
      const closedBoundary: boolean = component.unresolvedBoundary.length === 0;
      // Twice the genus is an integer count; an odd one names no surface.
      const twiceGenus: number | null =
        manifold && orientable && closedBoundary && euler !== null
          ? 2 - component.cycles.length - euler
          : null;
      const genus: number | null =
        twiceGenus !== null && twiceGenus % 2 === 0 ? twiceGenus / 2 : null;
      component.topology = {
        vertices: vertices.size,
        edges: byEdge.size,
        faces: component.cells.length,
        euler,
        manifold,
        orientable: manifold ? orientable : null,
        inputOrientationConsistent: component.topology.inputOrientationConsistent,
        boundaryCycles: component.cycles.length,
        genus: genus !== null && genus >= 0 ? genus : null,
      };
      for (const cell of component.cells)
        result.cells[cell].orientationFlip =
          manifold && orientable ? flips.get(cell)! : null;
      if (!orientable) issue("orientation-parity-obstruction", component.cells);
      if (!component.topology.inputOrientationConsistent)
        issue("input-face-directions-inconsistent", component.cells);
    }

    return { edges, cellOccurrences, vertexComponents, vertexCells, incidence };
  }

  /**
   * Compute one unnormalized oriented face cross product in original triangle
   * order. Supply indexed source positions in millimetres. Each output vector
   * has square-millimetre components and magnitude twice the face area.
   */
  export function computeAtlasObservationNormals(
    input: IAutoMovieRecoveryAtlasObservationInput,
  ): number[][] {
    return input.triangles.map(
      (triangle: readonly [number, number, number]): number[] => {
        const a: Readonly<AutoMovieVector3Tuple> = input.verticesMm[triangle[0]]!,
          b: Readonly<AutoMovieVector3Tuple> = input.verticesMm[triangle[1]]!,
          c: Readonly<AutoMovieVector3Tuple> = input.verticesMm[triangle[2]]!;
        const u: number[] = b.map((x: number, k: number): number => x - a[k]!),
          v: number[] = c.map((x: number, k: number): number => x - a[k]!);
        return [
          u[1]! * v[2]! - u[2]! * v[1]!,
          u[2]! * v[0]! - u[0]! * v[2]!,
          u[0]! * v[1]! - u[1]! * v[0]!,
        ];
      },
    );
  }

  /**
   * Describe maximal declared feature paths and both coherent cut banks. Supply
   * the prepared original edge, face and occurrence associations. Return source
   * lineage along each path so its reverse bank retains the same physical
   * identity.
   */
  export function extractFeatureChartSeams(
    context: IAutoMovieRecoveryFeatureChartCutsSeams.IContext,
    fail: (reason: string) => never,
    edge: (a: number, b: number) => string,
    lex: (a: string, b: string) => number,
  ): IAutoMovieRecoveryFeatureChartCuts.IResult {
    const {
      subdivided,
      expanded,
      physical,
      occurrences,
      remap,
      actual,
      localOf,
      chartOf,
      charts,
      triangles,
      insertions,
      diagnostics,
      observationDisplacementUpperMm,
    }: {
      subdivided: IAutoMovieRecoveryObservedMeshTopology;
      expanded: Map<string, IAutoMovieRecoveryIndexedCrease>;
      physical: string[];
      occurrences: string[];
      remap: Map<number, number>[];
      actual: IAutoMovieRecoveryObservedMeshTopology;
      localOf: Map<number, number>;
      chartOf: Map<number, number>;
      charts: IAutoMovieRecoveryFeatureChartCuts.IResult["charts"];
      triangles: [number, number, number][];
      insertions: IAutoMovieRecoveryFeatureChartCuts.IResult["insertions"];
      diagnostics: string[];
      observationDisplacementUpperMm: number;
    } = context;
    type Arc = {
      vertices: number[];
      edges: string[];
      closed: boolean;
      word: string;
    };
    const featureAt: Map<number, string[]> = new Map(),
      visited: Set<string> = new Set(),
      arcs: Arc[] = [],
      physicalBoundary: Set<number> = new Set(subdivided.cycles.flat());
    function vertexWord(id: number): string {
      return JSON.stringify([physical[id], occurrences[id]]);
    }
    for (const [key, feature] of expanded)
      for (const id of [feature.a, feature.b]) {
        const rows: string[] = featureAt.get(id) ?? [];
        rows.push(key);
        featureAt.set(id, rows);
      }
    // Two feature edges at an existing physical boundary have three incident fans.
    // They cannot continue one two-bank arc through that boundary junction.
    function junction(id: number): boolean {
      return featureAt.get(id)!.length !== 2 || physicalBoundary.has(id);
    }
    function installArc(path: number[], edges: string[], closed: boolean): void {
      const forward: string = JSON.stringify(path.map(vertexWord)),
        reverse: string = JSON.stringify([...path].reverse().map(vertexWord)),
        reversed: boolean = reverse < forward;
      arcs.push({
        vertices: reversed ? [...path].reverse() : path,
        edges: reversed ? [...edges].reverse() : edges,
        closed,
        word: reversed ? reverse : forward,
      });
    }
    function walk(first: number, firstEdge: string): void {
      const path: number[] = [first],
        edges: string[] = [];
      let current: number = first,
        key: string = firstEdge;
      for (;;) {
        if (visited.has(key)) fail("a maximal feature chain revisits an edge");
        visited.add(key);
        edges.push(key);
        const feature: IAutoMovieRecoveryIndexedCrease = expanded.get(key)!,
          next: number = feature.a === current ? feature.b : feature.a;
        path.push(next);
        if (next === first) {
          if (!junction(first)) installArc(path, edges, true);
          else {
            const anchor: number = path
                .slice(1, -1)
                .reduce(
                  (best: number, id: number): number =>
                    lex(vertexWord(id), vertexWord(best)) < 0 ? id : best,
                  path[1]!,
                ),
              at: number = path.indexOf(anchor);
            if (at <= 0 || at >= path.length - 1)
              fail(
                "a junction-return feature loop lacks a distinct interior arc anchor",
              );
            installArc(path.slice(0, at + 1), edges.slice(0, at), false);
            installArc(path.slice(at), edges.slice(at), false);
            diagnostics.push(
              `junction-return-loop-split:${JSON.stringify({ junction: physical[first], anchor: physical[anchor] })}`,
            );
          }
          break;
        }
        const outgoing: string[] = featureAt.get(next)!;
        if (junction(next)) {
          installArc(path, edges, false);
          break;
        }
        current = next;
        key = outgoing[0] === key ? outgoing[1]! : outgoing[0]!;
      }
    }
    const orderedVertices: number[] = [...featureAt.keys()].sort(
      (a: number, b: number): number => lex(vertexWord(a), vertexWord(b)),
    );
    for (const id of orderedVertices)
      featureAt.get(id)!.sort((a: string, b: string): number => {
        const x: IAutoMovieRecoveryIndexedCrease = expanded.get(a)!,
          y: IAutoMovieRecoveryIndexedCrease = expanded.get(b)!;
        return lex(
          vertexWord(x.a === id ? x.b : x.a),
          vertexWord(y.a === id ? y.b : y.a),
        );
      });
    for (const id of orderedVertices)
      if (junction(id))
        for (const key of featureAt.get(id)!)
          if (!visited.has(key)) walk(id, key);
    for (const id of orderedVertices)
      for (const key of featureAt.get(id)!) if (!visited.has(key)) walk(id, key);
    arcs.sort((a: Arc, b: Arc): number => lex(a.word, b.word));
    const seams: IAutoMovieRecoveryFeatureChartCuts.IResult["seams"] = [];
    for (const arc of arcs) {
      const banks: [number[], number[]] = [[], []];
      for (let k: number = 0; k < arc.edges.length; k++) {
        const a: number = arc.vertices[k]!,
          b: number = arc.vertices[k + 1]!,
          rows: IAutoMovieRecoveryDirectedEdgeIncidence[] = subdivided.edges.get(
            arc.edges[k]!,
          )!;
        const forward: IAutoMovieRecoveryDirectedEdgeIncidence | undefined =
            rows.find(
              (row: IAutoMovieRecoveryDirectedEdgeIncidence): boolean =>
                row.a === a && row.b === b,
            ),
          backward: IAutoMovieRecoveryDirectedEdgeIncidence | undefined =
            rows.find(
              (row: IAutoMovieRecoveryDirectedEdgeIncidence): boolean =>
                row.a === b && row.b === a,
            );
        if (!forward || !backward)
          fail("a feature arc lacks opposite coherent source incidents");
        for (let bank: number = 0; bank < 2; bank++) {
          const row: IAutoMovieRecoveryDirectedEdgeIncidence =
              bank === 0 ? forward! : backward!,
            from: number = remap[a]!.get(row.face)!,
            to: number = remap[b]!.get(row.face)!;
          const actualRows:
            | IAutoMovieRecoveryDirectedEdgeIncidence[]
            | undefined = actual.edges.get(edge(from, to));
          if (
            actualRows?.length !== 1 ||
            actualRows[0]!.a !== (bank === 0 ? from : to) ||
            actualRows[0]!.b !== (bank === 0 ? to : from)
          )
            fail(
              "a feature bank disagrees with actual coherent boundary incidence",
            );
          if (banks[bank]!.length && banks[bank]!.at(-1) !== from)
            fail("a degree-two feature bank changes its incident fan");
          if (!banks[bank]!.length) banks[bank]!.push(from);
          banks[bank]!.push(to);
        }
      }
      function bind(path: number[]): IRecoveryFeatureChartCutsSeamsBindResult {
        const chart: number = chartOf.get(path[0]!)!;
        if (
          path.some((id: number): boolean => chartOf.get(id) !== chart) ||
          (arc.closed && path[0] !== path.at(-1))
        )
          fail("a maximal feature bank is not one supported chart path");
        return {
          chart,
          path: path.map((id: number): number => localOf.get(id)!),
        };
      }
      const bindings: IAutoMovieRecoveryFeatureChartCuts.IResult["seams"][number]["banks"] =
        [bind(banks[0]), bind(banks[1])];
      seams.push({
        id: `feature-arc.${seams.length}`,
        kind: "crease",
        closed: arc.closed,
        physicalPath: arc.vertices.map((id: number): string => physical[id]!),
        banks: bindings,
      });
    }
    if (
      visited.size !== expanded.size ||
      charts.reduce(
        (sum: number, chart: (typeof charts)[number]): number =>
          sum + chart.triangles.length,
        0,
      ) !== triangles.length
    )
      fail("feature or source-triangle ownership is incomplete");
    diagnostics.push(
      "Private cut charts retain actual boundary cycles; disk topology, UV injectivity, compact curve fitting, shared partial-arc authority and generated normal fans remain separate qualifications.",
    );
    return {
      charts,
      seams,
      insertions,
      observationDisplacementUpperMm,
      diagnostics,
    };
  }

  /**
   * Insert conforming midpoint observations along colliding declared feature
   * edges. Positions and displacement bounds use millimetres. Keep source face
   * and physical key lineage across the split. A rounded midpoint that
   * collapses to an endpoint fails through the supplied handler.
   */
  export function subdivideFeatureChartCuts(
    input: IAutoMovieRecoveryFeatureChartCuts.IInput,
    source: IAutoMovieRecoveryObservedMeshTopology,
    features: Map<string, IAutoMovieRecoveryIndexedCrease>,
    collisions: Set<string>,
    physicalPositions: Map<string, Readonly<AutoMovieVector3Tuple>>,
    analyze: (
      vertices: readonly Readonly<AutoMovieVector3Tuple>[],
      triangles: readonly (readonly [number, number, number])[],
    ) => IAutoMovieRecoveryObservedMeshTopology,
    fail: (reason: string) => never,
    edge: (a: number, b: number) => string,
    lex: (a: string, b: string) => number,
  ): IAutoMovieRecoveryFeatureChartCutsSubdivide.IResult {
    const vertices: Readonly<AutoMovieVector3Tuple>[] = input.verticesMm.map(
      (p: Readonly<AutoMovieVector3Tuple>): Readonly<AutoMovieVector3Tuple> => [
        ...p,
      ],
    ),
      physical: string[] = [...input.physicalKeys],
      occurrences: string[] = [...input.occurrenceKeys],
      occurrenceSet: Set<string> = new Set(occurrences);
    const insertions: IAutoMovieRecoveryFeatureChartCuts.IResult["insertions"] =
        [],
      diagnostics: string[] = [],
      midpoints: Map<string, number> = new Map(),
      bits: DataView = new DataView(new ArrayBuffer(8));
    let observationDisplacementUpperMm: number = 0;
    // Binary64 coordinates are integers in units of 2^-1074 mm. Their exact mean
    // and its rounding error therefore use units of 2^-1075 mm below.
    function integer(value: number): bigint {
      const { significand, exponent }: IAutoMovieBinary64Dyadic =
        AutoMovieEngineMath.decomposeFiniteBinary64(value);
      return significand << BigInt(exponent + 1074);
    }
    // Retain 53 significant bits and at least the binary64 subnormal quantum.
    // Midpoints round nearest with ties to even; nonnegative error bounds round up.
    function roundedHalfUnits(value: bigint, upward: boolean): number {
      if (value === 0n) return 0;
      const sign: number = value < 0n ? -1 : 1,
        magnitude: bigint = value < 0n ? -value : value,
        shift: number = Math.max(1, magnitude.toString(2).length - 53),
        mask: bigint = (1n << BigInt(shift)) - 1n;
      let high: bigint = magnitude >> BigInt(shift);
      const remainder: bigint = magnitude & mask,
        half: bigint = 1n << BigInt(shift - 1);
      if (
        upward
          ? remainder > 0n
          : remainder > half || (remainder === half && (high & 1n) !== 0n)
      )
        high++;
      return sign * Number(high) * 2 ** (shift - 1075);
    }
    // Not `adjacentFloat64`: a nonnegative bound at the largest finite value
    // rounds outward into Infinity, which the overflow refusal below reports.
    // The shared finite stepper throws there instead.
    function nextUp(value: number): number {
      if (value === 0) return Number.MIN_VALUE;
      bits.setFloat64(0, value);
      bits.setBigUint64(0, bits.getBigUint64(0) + 1n);
      return bits.getFloat64(0);
    }
    const orderedCollisions: string[] = [...collisions].sort(
      (a: string, b: string): number =>
        lex(
          JSON.stringify([
            features.get(a)!.sourceEdge,
            ...[
              occurrences[features.get(a)!.a]!,
              occurrences[features.get(a)!.b]!,
            ].sort(lex),
          ]),
          JSON.stringify([
            features.get(b)!.sourceEdge,
            ...[
              occurrences[features.get(b)!.a]!,
              occurrences[features.get(b)!.b]!,
            ].sort(lex),
          ]),
        ),
    );
    for (const word of orderedCollisions) {
      const feature: IAutoMovieRecoveryIndexedCrease = features.get(word)!,
        a: number = feature.a,
        b: number = feature.b,
        midpoint = (k: 0 | 1 | 2): number =>
          roundedHalfUnits(
            integer(vertices[a]![k]!) + integer(vertices[b]![k]!),
            false,
          ),
        point: Readonly<AutoMovieVector3Tuple> = [
          midpoint(0),
          midpoint(1),
          midpoint(2),
        ];
      // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
      if (
        point.some((value: number): boolean => Math.abs(value) === Infinity) ||
        [a, b].some((id: number): boolean =>
          point.every((x: number, k: number): boolean => x === vertices[id]![k]),
        )
      )
        fail("a rounded conforming midpoint collapses to an endpoint");
      const length: number = Math.hypot(
          ...vertices[b]!.map(
            (x: number, k: number): number => x - vertices[a]![k]!,
          ),
        ),
        fraction: number = point.reduce(
          (sum: number, x: number, k: number): number =>
            sum +
            ((x - vertices[a]![k]!) / length) *
              ((vertices[b]![k]! - vertices[a]![k]!) / length),
          0,
        );
      if (
        fraction <= 0 ||
        fraction >= 1 ||
        point.some(
          (x: number, k: number): boolean =>
            x < Math.min(vertices[a]![k]!, vertices[b]![k]!) ||
            x > Math.max(vertices[a]![k]!, vertices[b]![k]!),
        )
      )
        fail("a rounded midpoint is not a strict interior edge observation");
      const edgeKeys: [string, string] =
          lex(physical[a]!, physical[b]!) <= 0
            ? [physical[a]!, physical[b]!]
            : [physical[b]!, physical[a]!],
        key: string = `feature-midpoint:${JSON.stringify([feature.sourceEdge, ...edgeKeys])}`,
        occurrence: string = `feature-midpoint-occurrence:${JSON.stringify([feature.sourceEdge, ...[occurrences[a]!, occurrences[b]!].sort(lex)])}`;
      const previous: Readonly<AutoMovieVector3Tuple> | undefined =
        physicalPositions.get(key);
      if (
        (previous &&
          previous.some((x: number, k: number): boolean => x !== point[k])) ||
        occurrenceSet.has(occurrence)
      )
        fail("a midpoint identity conflicts with an existing observation");
      const errors: number[] = point.map((x: number, k: number): number => {
        const difference: bigint =
          2n * integer(x) - integer(vertices[a]![k]!) - integer(vertices[b]![k]!);
        return roundedHalfUnits(difference < 0n ? -difference : difference, true);
      });
      // Upward sums give an L1 bound, which also bounds Euclidean point displacement.
      let normUpper: number = 0;
      for (const error of errors)
        if (error > 0) normUpper = nextUp(normUpper + error);
      // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
      if (normUpper === Infinity)
        fail("a midpoint rounding bound is unrepresentable");
      observationDisplacementUpperMm = Math.max(
        observationDisplacementUpperMm,
        normUpper,
      );
      diagnostics.push(
        `midpoint-rounding:${JSON.stringify({ key, coordinateUpperMm: errors, positionNormUpperMm: normUpper })}`,
      );
      midpoints.set(word, vertices.length);
      vertices.push(point);
      physical.push(key);
      occurrences.push(occurrence);
      occurrenceSet.add(occurrence);
      physicalPositions.set(key, point);
      insertions.push({
        edgeKeys,
        fractionFromFirst: 0.5,
        key,
        pointMm: point,
      });
    }
    const triangles: [number, number, number][] = [],
      owners: number[] = [],
      parents: number[] = [];
    input.triangles.forEach(
      (t: readonly [number, number, number], face: number): void => {
        const cuts: number[] = [0, 1, 2].filter((k: number): boolean =>
          midpoints.has(edge(t[k]!, t[(k + 1) % 3]!)),
        );
        // Two colliding cuts cannot meet: their common vertex would have two cut fans.
        if (cuts.length > 1)
          fail("colliding feature edges unexpectedly share an incident triangle");
        const k: number | undefined = cuts[0],
          children: [number, number, number][] =
            k === undefined
              ? [[...t]]
              : [
                  [
                    t[k]!,
                    midpoints.get(edge(t[k]!, t[(k + 1) % 3]!))!,
                    t[(k + 2) % 3]!,
                  ],
                  [
                    midpoints.get(edge(t[k]!, t[(k + 1) % 3]!))!,
                    t[(k + 1) % 3]!,
                    t[(k + 2) % 3]!,
                  ],
                ];
        for (const child of children) {
          triangles.push(child);
          owners.push(input.triangleSourceFaces[face]!);
          parents.push(face);
        }
      },
    );
    const expanded: Map<string, IAutoMovieRecoveryIndexedCrease> = new Map();
    for (const feature of features.values()) {
      const middle: number | undefined = midpoints.get(
        edge(feature.a, feature.b),
      );
      if (middle === undefined) expanded.set(edge(feature.a, feature.b), feature);
      else {
        expanded.set(edge(feature.a, middle), { ...feature, b: middle });
        expanded.set(edge(middle, feature.b), { ...feature, a: middle });
      }
    }
    const subdivided: IAutoMovieRecoveryObservedMeshTopology = midpoints.size
      ? analyze(vertices, triangles)
      : source,
      measuredAreas: number[] = new Array(input.triangles.length).fill(0);
    triangles.forEach(
      (_: readonly [number, number, number], face: number): void => {
        const parent: number = parents[face]!,
          n: Readonly<AutoMovieVector3Tuple> = subdivided.normals[face]!,
          old: Readonly<AutoMovieVector3Tuple> = source.normals[parent]!;
        if (
          n.reduce(
            (sum: number, x: number, k: number): number => sum + x * old[k]!,
            0,
          ) <= 0
        )
          fail("a subdivided triangle changed coherent geometric winding");
        measuredAreas[parent] += subdivided.areas[face]!;
      },
    );
    for (let face: number = 0; face < measuredAreas.length; face++) {
      const difference: number = measuredAreas[face]! - source.areas[face]!;
      // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
      if (Math.abs(difference) === Infinity)
        fail("a measured subdivision area discrepancy is unrepresentable");
      if (difference !== 0)
        diagnostics.push(
          `subdivision-area-difference-mm2:${JSON.stringify({ sourceFace: input.triangleSourceFaces[face], privateTriangle: face, difference })}`,
        );
    }

    return {
      vertices,
      physical,
      occurrences,
      insertions,
      diagnostics,
      observationDisplacementUpperMm,
      triangles,
      owners,
      parents,
      expanded,
      subdivided,
    };
  }

  /**
   * Creates a feature-chart topology observer with the supplied edge identity
   * and failure policies.
   *
   * The observer accepts oriented triangles with safe integer addresses in the
   * supplied millimetre positions. It reports measured areas, unit normals,
   * boundary cycles and edge-connected components in source order. Malformed or
   * unrepresentable topology calls the supplied failure handler.
   */
  export function inspectFeatureChartTopology(
    fail: (reason: string) => never,
    edge: (a: number, b: number) => string,
  ): (
    vertices: readonly Readonly<AutoMovieVector3Tuple>[],
    triangles: readonly (readonly [number, number, number])[],
  ) => IAutoMovieRecoveryObservedMeshTopology {
    function analyze(
      vertices: readonly Readonly<AutoMovieVector3Tuple>[],
      triangles: readonly (readonly [number, number, number])[],
    ): IAutoMovieRecoveryObservedMeshTopology {
      const incident: number[][] = Array.from(vertices, (): number[] => []),
        vertexEdges: string[][] = Array.from(vertices, (): string[] => []);
      const adjacent: number[][] = Array.from(triangles, (): number[] => []);
      const areas: number[] = [],
        normals: Readonly<AutoMovieVector3Tuple>[] = [];
      const { edges, links }: prepareRecoveryChartIncidence.IIncidence =
        prepareRecoveryChartIncidence({
          vertices,
          triangles,
          edgeKey: edge,
          fail,
          invalidArea: "a triangle area is collapsed",
          duplicate: "duplicate triangles are unsupported",
          onFace: (
            face: number,
            triangle: readonly [number, number, number],
            { normal, length, areaMm2 }: measureRecoveryChartFace.IMeasured,
          ): void => {
            areas.push(areaMm2);
            normals.push([
              normal[0] / length,
              normal[1] / length,
              normal[2] / length,
            ]);
            for (const vertex of triangle) incident[vertex]!.push(face);
          },
        });
      if (incident.some((rows: number[]): boolean => !rows.length))
        fail("unused vertices do not belong to a chart");
      const next: Map<number, number> = new Map(),
        incoming: Set<number> = new Set();
      for (const [key, rows] of edges) {
        const row: IAutoMovieRecoveryDirectedEdgeIncidence = rows[0]!;
        vertexEdges[row.a]!.push(key);
        vertexEdges[row.b]!.push(key);
        const p: Readonly<AutoMovieVector3Tuple> = vertices[row.a]!,
          q: Readonly<AutoMovieVector3Tuple> = vertices[row.b]!,
          length: number = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
        if (length <= 0) fail("an edge length is collapsed");
        if (rows.length === 1) {
          if (next.has(row.a) || incoming.has(row.b))
            fail("boundary arcs branch at one occurrence");
          next.set(row.a, row.b);
          incoming.add(row.b);
        } else if (
          rows.length !== 2 ||
          row.a !== rows[1]!.b ||
          row.b !== rows[1]!.a
        )
          fail("edge incidence is nonmanifold or winding is incoherent");
        else {
          adjacent[row.face]!.push(rows[1]!.face);
          adjacent[rows[1]!.face]!.push(row.face);
        }
      }
      for (let id: number = 0; id < vertices.length; id++) {
        const link: Map<number, Set<number>> = links[id]!,
          first: number = link.keys().next().value!,
          visited: Set<number> = new Set([first]),
          queue: number[] = [first];
        for (let k: number = 0; k < queue.length; k++)
          for (const to of link.get(queue[k]!)!)
            if (!visited.has(to)) {
              visited.add(to);
              queue.push(to);
            }
        const degrees: number[] = [...link.values()].map(
          (set: Set<number>): number => set.size,
        ),
          ends: number = degrees.filter(
            (degree: number): boolean => degree === 1,
          ).length;
        if (
          visited.size !== link.size ||
          degrees.some((degree: number): boolean => degree < 1 || degree > 2) ||
          (next.has(id)
            ? ends !== 2 || !incoming.has(id)
            : ends !== 0 || incoming.has(id))
        )
          fail("a vertex link is not a boundary path or interior circle");
      }
      const cycles: number[][] = [],
        visited: Set<number> = new Set();
      for (const first of next.keys()) {
        if (visited.has(first)) continue;
        const cycle: number[] = [];
        let at: number = first;
        do {
          if (visited.has(at) || !next.has(at))
            fail("boundary traversal does not form disjoint cycles");
          visited.add(at);
          cycle.push(at);
          at = next.get(at)!;
        } while (at !== first);
        if (cycle.length < 3)
          fail("a boundary cycle has fewer than three occurrences");
        cycles.push(cycle);
      }
      const components: number[][] = [],
        faceComponent: Int32Array = new Int32Array(triangles.length).fill(-1);
      for (let face: number = 0; face < triangles.length; face++)
        if (faceComponent[face] === -1) {
          const queue: number[] = [face],
            id: number = components.length;
          faceComponent[face] = id;
          for (let k: number = 0; k < queue.length; k++)
            for (const to of adjacent[queue[k]!]!)
              if (faceComponent[to] === -1) {
                faceComponent[to] = id;
                queue.push(to);
              }
          components.push(queue);
        }
      return {
        edges,
        vertexEdges,
        incident,
        components,
        faceComponent,
        cycles,
        areas,
        normals,
      };
    }

    return analyze;
  }

  /**
   * Prepare private four-sided charts from the declared feature-cut source.
   * Keep original face and physical key ancestry in millimetres. Closed or
   * unqualified components and exhausted chart capacity remain explicit
   * unsupported records.
   */
  export function prepareFeatureChart(
    input: IAutoMovieRecoveryFeatureChartPreparation.IInput,
  ): IAutoMovieRecoveryFeatureChartPreparation.IResult {
    /*
     * Prepare privately cut feature banks for a common four-arc boundary network.
     * Unique occurrence keys guide auxiliary cuts; repeated physical keys retain
     * source identity without welding private fans. Every output remains an
     * observation chart. Closed components and failed topology or disk admissions
     * stay unsupported.
     */
    if (input.maxCharts < 0)
      throw new Error(
        "Feature preparation needs an explicit remaining chart budget",
      );
    const cut: IAutoMovieRecoveryFeatureChartCuts.IResult = AutoMovieRecoveryObservation.createFeatureChartCuts(
      input,
    ),
      charts: IAutoMovieRecoveryFeatureChartPreparation.IResult["charts"] = [],
      unsupported: IAutoMovieRecoveryFeatureChartPreparation.IResult["unsupported"] =
        [];
    for (let i: number = 0; i < cut.charts.length; i++) {
      const chart: IAutoMovieRecoveryFeatureChartCuts.IResult["charts"][number] =
          cut.charts[i]!,
        name: string = `${input.name}.feature.${i}`;
      try {
        if (charts.length >= input.maxCharts)
          throw new Error("feature-chart-work-prefix-exhausted");
        if (!chart.cycles.length)
          throw new Error(
            "Closed feature component requires a separate observation cut strategy",
          );
        let verticesMm: Readonly<AutoMovieVector3Tuple>[] = chart.verticesMm,
          triangles: [number, number, number][] = chart.triangles,
          physicalKeys: string[] = chart.physicalKeys,
          cycle: number[] = chart.cycles[0]!;
        if (chart.cycles.length > 1) {
          const physical: Map<string, string> = new Map(
            chart.occurrenceKeys.map(
              (key: string, id: number): [string, string] => [
                key,
                chart.physicalKeys[id]!,
              ],
            ),
          );
          const disk: IAutoMovieRecoveryMultiBoundaryChart.IResult = AutoMovieRecoveryObservation.analyzeMultiBoundaryChart(
            {
              verticesMm,
              triangles,
              vertexKeys: chart.occurrenceKeys,
              cycles: chart.cycles,
            },
          );
          verticesMm = disk.verticesMm;
          triangles = disk.triangles;
          physicalKeys = disk.vertexKeys.map(
            (key: string): string => physical.get(key)!,
          );
          cycle = disk.boundaryCycle;
          if (physicalKeys.some((key: string): boolean => !key))
            throw new Error("An auxiliary cut lost original physical identity");
        }
        const disk: IAutoMovieRecoveryDiskChart.IResult = AutoMovieRecoveryObservation.prepareDiskChart(
          {
            verticesMm,
            triangles,
            vertexKeys: physicalKeys,
            boundaryCycle: cycle,
            cornerDegrees: input.cornerDegrees,
          },
        );
        charts.push({
          name,
          verticesMm: disk.verticesMm,
          triangles: disk.triangles,
          physicalKeys: disk.vertexKeys,
          sides: disk.sides,
          insertions: disk.insertedBoundaryVertices,
          sourceFaces: [...new Set(chart.triangleSourceFaces)],
        });
      } catch (failure: unknown) {
        unsupported.push({
          chart: name,
          sourceFaces: [...new Set(chart.triangleSourceFaces)],
          reason: failure instanceof Error ? failure.message : String(failure),
        });
      }
    }
    return {
      charts,
      unsupported,
      featureArcs: cut.seams.length,
      observationDisplacementUpperMm: cut.observationDisplacementUpperMm,
      diagnostics: [
        ...cut.diagnostics,
        "Feature arc count refers to the validated pre-quarter cut charts; original bank ordinal paths are not final boundary-network witnesses.",
      ],
    };
  }

  /**
   * Project an input onto the declared saved observation policy. Retain
   * explicit values and vector references. An omitted optional critical policy
   * stays absent. Source geometry and extra runtime properties stay with the
   * caller.
   */
  export function createObservationPolicy(
    input: IAutoMovieRecoveryInput,
  ): Omit<IAutoMovieRecoveryInput, "verticesMm" | "triangles"> {
    return {
      axis: input.axis,
      reference: input.reference,
      stepMm: input.stepMm,
      toleranceMm: input.toleranceMm,
      chordToleranceMm: input.chordToleranceMm,
      maxSections: input.maxSections,
      maxSpans: input.maxSpans,
      exactCoordinateAliases: input.exactCoordinateAliases,
      sourceOrientationSign: input.sourceOrientationSign,
      cornerDegrees: input.cornerDegrees,
      ...(input.criticalPolicy === undefined
        ? {}
        : { criticalPolicy: input.criticalPolicy }),
    };
  }

  /**
   * Encode computed `NaN`, positive infinity and negative infinity as distinct
   * JSON strings. Preserve finite measurements in their original units and
   * signed zero in memory.
   */
  export function encodeDiagnosticNumber(
    value: number,
  ): AutoMovieDiagnosticNumber {
    // Output encoding of a computed value into the Interface sentinel, not input validation.
    if (Number.isNaN(value)) return "NaN";
    if (Math.abs(value) !== Infinity) return value;
    return value > 0 ? "+Infinity" : "-Infinity";
  }

  /**
   * Filter a borrowed finite row-major grayscale raster with sigma in pixels.
   * Omit derivative to smooth; select `x` or `y` for a first derivative along
   * that pixel axis. Return a new raster of the same dimensions. Supply
   * positive dimensions, matching storage and positive sigma.
   */
  export function filterImageGaussian(
    source: Float64Array,
    width: number,
    height: number,
    sigma: number,
    derivative: "none" | "x" | "y" = "none",
  ): Float64Array {
    /*
     * Filter one finite grayscale chart with separable sampled Gaussian kernels.
     * First derivatives use the derivative of the Gaussian, not a finite difference
     * of an unrelated blur. Four-sigma truncation and half-sample reflection follow
     * scipy.ndimage's documented Gaussian-filter chart used by the experiment.
     * https://docs.scipy.org/doc/scipy/reference/generated/scipy.ndimage.gaussian_filter.html
     */
    const radius: number = Math.round(4 * sigma);
    const gaussian: Float64Array = new Float64Array(2 * radius + 1);
    let total: number = 0;
    for (let offset: number = -radius; offset <= radius; offset++) {
      const value: number = Math.exp(-0.5 * (offset / sigma) ** 2);
      gaussian[offset + radius] = value;
      total += value;
    }
    for (let at: number = 0; at < gaussian.length; at++) gaussian[at] /= total;
    const differentiated: Float64Array =
      derivative === "none"
        ? gaussian
        : gaussian.map(
            (weight: number, at: number): number =>
              weight * ((at - radius) / (sigma * sigma)),
          );
    const verticalWeights: Float64Array =
      derivative === "y" ? differentiated : gaussian;
    const horizontalWeights: Float64Array =
      derivative === "x" ? differentiated : gaussian;
    function reflected(at: number, length: number): number {
      const period: number = 2 * length;
      const wrapped: number = ((at % period) + period) % period;
      return wrapped < length ? wrapped : period - wrapped - 1;
    }
    // Apply vertical then horizontal, matching the numerical observation chart.
    const intermediate: Float64Array = new Float64Array(source.length);
    const result: Float64Array = new Float64Array(source.length);
    for (let y: number = 0; y < height; y++) {
      for (let x: number = 0; x < width; x++) {
        let value: number = 0;
        for (let offset: number = -radius; offset <= radius; offset++) {
          value +=
            source[reflected(y + offset, height) * width + x]! *
            verticalWeights[offset + radius]!;
        }
        intermediate[y * width + x] = value;
      }
    }
    for (let y: number = 0; y < height; y++) {
      for (let x: number = 0; x < width; x++) {
        let value: number = 0;
        for (let offset: number = -radius; offset <= radius; offset++) {
          value +=
            intermediate[y * width + reflected(x + offset, width)]! *
            horizontalWeights[offset + radius]!;
        }
        result[y * width + x] = value;
      }
    }
    return result;
  }

  /**
   * Bound the positions reachable by a single affine chart row in millimetres.
   *
   * Repeated control IDs combine in input order using binary64 addition. The
   * resulting coefficients and the common box values define an exact dyadic
   * calculation. Endpoints round outward and `minimumDistanceMm` is
   * approximate. `infeasibleAtTolerance` uses the exact strict comparison for
   * this row, so equality is admitted. Joint feasibility across rows requires a
   * separate fit.
   *
   * @throws If the row has unordered bounds, negative control IDs, a
   *   nonpositive tolerance, or an invalid or exceeded raw-term limit.
   */
  export function computeReachableChartBox(
    input: IAutoMovieAffineBoxBound.IInput,
  ): IAutoMovieAffineBoxBound.IResult {
    if (
      input.lowerMm.some(
        (x: number, k: number): boolean => x > input.upperMm[k]!,
      ) ||
      input.toleranceMm <= 0 ||
      input.maxTerms < 1 ||
      input.terms.length > input.maxTerms
    )
      throw new Error(
        "An ordered box, positive tolerance and bounded terms are required",
      );
    type Dyadic = { n: bigint; e: number };
    function exact(x: number): Dyadic {
      const value: IAutoMovieBinary64Dyadic =
        AutoMovieEngineMath.decomposeFiniteBinary64(x);
      return { n: value.significand, e: value.exponent };
    }
    function add(a: Dyadic, b: Dyadic): Dyadic {
      const e: number = Math.min(a.e, b.e);
      return { n: (a.n << BigInt(a.e - e)) + (b.n << BigInt(b.e - e)), e };
    }
    function product(a: Dyadic, b: Dyadic): Dyadic {
      return { n: a.n * b.n, e: a.e + b.e };
    }
    function difference(a: Dyadic, b: Dyadic): Dyadic {
      return add(a, { n: -b.n, e: b.e });
    }
    function outward(a: Dyadic, direction: -1 | 1): number {
      if (a.n === 0n) return 0;
      const negative: boolean = a.n < 0n,
        magnitude: bigint = negative ? -a.n : a.n;
      const leading: number = magnitude.toString(2).length - 1 + a.e,
        quantum: number = Math.max(-1074, leading - 52);
      const shift: number = a.e - quantum;
      let units: bigint =
        shift >= 0 ? magnitude << BigInt(shift) : magnitude >> BigInt(-shift);
      const remainder: boolean =
        shift < 0 && magnitude !== units << BigInt(-shift);
      if (remainder && (negative ? direction < 0 : direction > 0)) units++;
      return (negative ? -1 : 1) * Number(units) * 2 ** quantum;
    }
    const combined: Map<number, number> = new Map();
    for (const term of input.terms) {
      if (term.id < 0) throw new Error("Nonnegative control IDs are required");
      combined.set(term.id, (combined.get(term.id) ?? 0) + term.weight);
    }
    let weightSum: number = 0,
      absoluteWeightSum: number = 0;
    for (const weight of combined.values()) {
      weightSum += weight;
      absoluteWeightSum += Math.abs(weight);
    }
    const weights: Dyadic[] = [...combined.values()].map(exact);
    const lower: Dyadic[] = input.lowerMm.map(exact),
      upper: Dyadic[] = input.upperMm.map(exact);
    const lows: Dyadic[] = input.constantMm.map(exact),
      highs: Dyadic[] = input.constantMm.map(exact);
    for (const weight of weights)
      for (let k: number = 0; k < 3; k++) {
        lows[k] = add(
          lows[k]!,
          product(weight, weight.n < 0n ? upper[k]! : lower[k]!),
        );
        highs[k] = add(
          highs[k]!,
          product(weight, weight.n < 0n ? lower[k]! : upper[k]!),
        );
      }
    let squared: Dyadic = { n: 0n, e: 0 };
    const gaps: number[] = [];
    for (let k: number = 0; k < 3; k++) {
      const target: Dyadic = exact(input.targetMm[k]!),
        below: Dyadic = difference(lows[k]!, target),
        above: Dyadic = difference(target, highs[k]!);
      const gap: Dyadic =
        below.n > 0n ? below : above.n > 0n ? above : { n: 0n, e: 0 };
      squared = add(squared, product(gap, gap));
      gaps.push(outward(gap, -1));
    }
    const tolerance: Dyadic = exact(input.toleranceMm),
      minimumDistanceMm: number = Math.hypot(...gaps);
    return {
      lowerMm: [
        outward(lows[0]!, -1),
        outward(lows[1]!, -1),
        outward(lows[2]!, -1),
      ],
      upperMm: [
        outward(highs[0]!, 1),
        outward(highs[1]!, 1),
        outward(highs[2]!, 1),
      ],
      minimumDistanceMm,
      infeasibleAtTolerance:
        difference(squared, product(tolerance, tolerance)).n > 0n,
      weightSum,
      absoluteWeightSum,
      terms: combined.size,
      diagnostic:
        "Exact dyadic single-row predicate after binary64 duplicate combination; outward endpoint views and approximate distance do not certify joint fit, source support or closest-surface distance.",
    };
  }
}

interface IExtractRecoveryImageFeaturesPyramidItem {
  width: number;
  height: number;
  dx: Float64Array;
  dy: Float64Array;
}

interface IExtractRecoveryImageFeaturesCandidate {
  x: number;
  y: number;
  response: number;
  level: number;
  angle: number;
  radiusSquared: number;
}

interface IObserveRecoveryAtlasInventoryItem {
  chart: string;
  component: string;
  vertices: number;
  triangles: number;
  boundaryObservations: number;
  feature: boolean;
}

interface IObserveRecoveryAtlasPlaneOwnershipItem {
  identity: string;
  ownerInterval: number;
  localOccurrence: string;
}

/*
 * A raw contour's address: its saved coordinate and raw contour ordinal.
 */
function address(coordinateMm: number, contourIndex: number): string {
  return `${coordinateMm}/${contourIndex}`;
}

/*
 * Whether a saved section's frame equals the resumed plane frame exactly.
 */
function sameFrame(
  saved: IAutoMovieRecoverySavedSection["frame"],
  actual: IAutoMovieRecoveryContourResume["frame"],
): boolean {
  return (["originMm", "n", "u", "v"] as const).every(
    (key: keyof typeof actual): boolean =>
      saved[key].every(
        (value: number, index: number): boolean => value === actual[key][index],
      ),
  );
}

interface IRecoveryAtlasObservationCreasesFeatureEdge {
  from: string;
  to: string;
  sourceEdge: string;
  sourceFaces: [number, number];
  angleDegrees: number;
}

type Prepared = IAutoMovieRecoveryChartBatch.IInput["charts"][number];

interface IRecoveryAtlasObservationChartSeam {
  path: number[];
  lengthMm: number;
}

interface IRecoveryAtlasObservationChartDiskConstruction {
  cutEdges: number;
  duplicatedFanVertices: number;
  insertedBoundaryVertices: number;
  subdividedFixedSideChords: number;
  perimeterMm: number;
  anchorTurningDegrees: number;
  sourceAreaDifferenceMm2: number;
}

interface IRecoveryAtlasObservationChartCycle {
  side: "before" | "after";
  nodes: number[];
}

interface IRecoveryAtlasObservationPublishFitReportJoint {
  maximumMm: number;
  diagnostics: string[];
}

interface IRecoveryAtlasObservationPublishAssembly {
  diagnostics: string[];
  failed: true;
}

interface IRecoveryAtlasObservationPublishFitReport {
  id: string;
  qualified: boolean;
  externalBoundaryAuthorityQualified: boolean;
  patches: string[];
  joint: IRecoveryAtlasObservationPublishFitReportJoint;
  sourceAreaMm2: number | null;
}

interface IRecoveryAnnularChartEdgesEntryItem {
  face: number;
  a: number;
  b: number;
}

interface IRecoveryAnnularChartRow {
  face: number;
  a: number;
  b: number;
}

interface IRecoveryAnnularChartRowsRow {
  face: number;
  a: number;
  b: number;
}

interface IRecoveryDiskChartCutsEntryItem {
  id: number;
  offset: bigint;
}

interface IRecoveryDiskChartRow {
  id: number;
  offset: bigint;
}

interface IRecoveryDiskChartRowsRow {
  id: number;
  offset: bigint;
}

interface IRecoveryMultiBoundaryChartRow {
  a: number;
  b: number;
  face: number;
}

interface IRecoveryMultiBoundaryChartHeapItem {
  vertex: number;
  distance: number;
}

interface IRecoveryMultiBoundaryChartPopResult {
  vertex: number;
  distance: number;
}

interface IRecoveryMultiBoundaryChartResult {
  vertex: number;
  distance: number;
}

interface IRecoveryMultiBoundaryChartLast {
  vertex: number;
  distance: number;
}

interface IRecoveryMultiBoundaryChartCurrent {
  vertex: number;
  distance: number;
}

interface IRecoveryMultiBoundaryChartRowsRow {
  a: number;
  b: number;
  face: number;
}

interface IRecoveryChartCollarRoot {
  id: string;
  bounds: [number, number, number, number];
}

interface IRecoveryChartAssemblyPatch {
  id: string;
  controlIds: number[];
}

interface IRecoveryChartAssemblySpansEntry {
  net: AutoMovieCubicBezierControls3;
  uses: number;
  boundary: string;
}

interface IRecoveryChartAssemblySpan {
  net: AutoMovieCubicBezierControls3;
  uses: number;
  boundary: string;
}

interface IRecoveryChartBoundaryCornersEntry {
  id: string;
  point: Readonly<AutoMovieVector3Tuple>;
}

interface IRecoveryChartBoundaryPrevious {
  id: string;
  point: Readonly<AutoMovieVector3Tuple>;
}

interface IRecoveryChartBoundaryCorner {
  id: string;
  point: Readonly<AutoMovieVector3Tuple>;
}

interface IRecoveryChartBoundaryAcceptedItem {
  span: number;
  first: number;
  last: number;
  parameters: readonly number[];
}

interface IRecoveryChartBoundaryNetworkAugmentAncestry {
  base: string;
  fraction: number;
}

interface IRecoveryChartBoundaryNetworkBindingsGraphEntry {
  a: string;
  b: string;
  charts: Set<string>;
}

interface IRecoveryChartBoundaryNetworkBindingsArc {
  word: string[];
  boundary: IAutoMovieRecoveryChartBoundary.IFittedBoundary;
  length: number;
}

interface IRecoveryChartBoundaryNetworkBindingsPiece {
  start: number;
  end: number;
  knots: number[];
  boundary: IAutoMovieRecoveryChartBoundary.IFittedBoundary;
}

interface IRecoveryChartBoundaryNetworkRegistryCutsEntry {
  endpoints: [string, string];
  values: Map<number, IAutoMovieRecoveryBoundaryCut>;
}

interface IRecoveryChartBoundaryNetworkRegistryInsertionKeysEntry {
  base: string;
  fraction: number;
}

interface IRecoveryChartBoundaryNetworkRegistryOld {
  base: string;
  fraction: number;
}

interface IRecoveryChartBoundaryNetworkRegistryAncestry {
  base: string;
  fraction: number;
}

interface IRecoveryChartControlRelationsEntryItem {
  id: number;
  weight: number;
}

interface IRecoveryChartControlRelationsStackItem {
  id: number;
  next: number;
}

interface IRecoveryChartControlRelationsFrame {
  id: number;
  next: number;
}

interface IRecoveryChartControlRelationsTerm {
  id: number;
  weight: number;
}

interface IRecoveryChartControlRelationsTermsTerm {
  id: number;
  weight: number;
}

interface IRecoveryChartFitReportRowItem {
  id: number;
  weight: number;
  valueMm: Readonly<AutoMovieVector3Tuple>;
}

interface IRecoveryChartLeafAssemblyLocalEntry {
  authority: string;
  start: number;
  end: number;
  normalFan: string;
}

interface IRecoveryChartLeafAssemblyMaster {
  authority: string;
  start: number;
  end: number;
  normalFan: string;
}

interface IRecoveryChartLeafControlsLinesEntryIntervalsEntryUse {
  patch: number;
  side: 0 | 1 | 2 | 3;
}

interface IRecoveryChartLeafControlsMaster {
  key: string;
  axis: 0 | 1;
  line: number;
  start: number;
  end: number;
}

interface IRecoveryChartLeafControlsRelationMapEntryItem {
  id: number;
  weight: number;
}

interface IRecoveryChartLeafControlsTerm {
  id: number;
  weight: number;
}

interface IRecoveryChartLeafControlsPreviousItem {
  id: number;
  weight: number;
}

interface IRecoveryChartLeafControlsBoundaryMapEntry {
  control: number;
  u: number;
  v: number;
}

interface IRecoveryChartLeafControlsValue {
  control: number;
  u: number;
  v: number;
}

interface IRecoveryChartLeafControlsIntervalBindingsEntry {
  edge: string;
  start: number;
  end: number;
}

interface IRecoveryChartLeafControlsStackItem {
  id: number;
  next: number;
}

interface IRecoveryChartLeafControlsFrame {
  id: number;
  next: number;
}

interface IRecoveryChartLeafControlsLinesEntryIntervalsEntry {
  start: number;
  end: number;
  uses: IRecoveryChartLeafControlsLinesEntryIntervalsEntryUse[];
  master?: string;
}

interface IRecoveryChartLeafControlsLinesEntry {
  axis: 0 | 1;
  line: number;
  intervals: Map<string, IRecoveryChartLeafControlsLinesEntryIntervalsEntry>;
}

interface IRecoveryChartLeafControlsTermsTerm {
  id: number;
  weight: number;
}

interface IRecoveryChartLeafFitPatch {
  id: string;
  controlIds: number[];
}

interface IRecoveryChartPhysicalJetDirectionResult {
  du: number;
  dv: number;
  targetMm: [number, number, number];
}

interface IRecoveryChartRefinementClosureEvent {
  x: number;
  lo: number;
  hi: number;
  delta: number;
}

type Triangle = IAutoMovieRecoveryEventRegion.ISource["triangles"][number];

type Cell = IAutoMovieRecoveryEventRegion.IResult["cells"][number];

type Node = IAutoMovieRecoveryEventRegion.IResult["nodes"][number];

type Occurrence = IAutoMovieRecoveryEventRegion.IResult["occurrences"][number];

type Issue = IAutoMovieRecoveryEventRegion.IResult["issues"][number];

type PortReference =
  IAutoMovieRecoveryEventRegion.IQuery["ports"][number]["reference"];

type V = IAutoMovieRecoveryEventRegion.ISource["verticesMm"][number];

type Component = IAutoMovieRecoveryEventRegion.IResult["components"][number];

interface IRecoveryEventRegionTopologyAdjacencyEntryItem {
  cell: number;
  flip: boolean;
}

interface IRecoveryEventRegionTopologyLinksEntryItem {
  a: string;
  b: string;
}

interface IRecoveryFeatureChartCutsSeamsBindResult {
  chart: number;
  path: number[];
}
