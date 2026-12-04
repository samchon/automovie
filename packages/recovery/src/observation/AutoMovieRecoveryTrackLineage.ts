import { AutoMovieEngineMath, AutoMovieEngineMatrix3 } from "@automovie/engine";
import type {
  IAutoMovieRecoveryCameraChartCreation,
  IAutoMovieRecoveryCameraMapBudget,
  IAutoMovieRecoveryCameraMapPolicy,
  IAutoMovieRecoveryCameraPairEstimate,
  IAutoMovieRecoveryCameraPairInput,
  IAutoMovieRecoveryCameraSceneInput,
  IAutoMovieRecoveryImageFeaturesExtraction,
  IAutoMovieRecoveryImageFeaturesMatching,
  IAutoMovieRecoveryMapObservation,
  IAutoMovieRecoveryMapPose,
  IAutoMovieRecoveryScenePointEvaluation,
  IAutoMovieRecoverySceneTriangulation,
  IAutoMovieRecoveryTrackLinkage,
  IAutoMovieRecoveryTrackPair,
  IAutoMovieSingularDecomposition,
} from "@automovie/interface";

import { AutoMovieRecoveryCameraMap } from "./AutoMovieRecoveryCameraMap";
import { countRecoveryImageDescriptorComparisons } from "../internal/image-descriptors/countRecoveryImageDescriptorComparisons";

/** Public operations for Auto Movie Recovery Track Lineage. */
export namespace AutoMovieRecoveryTrackLineage {
  /**
   * Triangulate a track from observations in already registered views. The
   * point and depths use the common map gauge, and its pixel errors and
   * parallax are measured against declared limits. Repeated views, unregistered
   * observations or insufficient support produce reasons without a point.
   */
  export function triangulateSceneTrack(
    observations: readonly IAutoMovieRecoveryMapObservation[],
    poses: readonly (IAutoMovieRecoveryMapPose | null)[],
    charts: readonly IAutoMovieRecoveryCameraChartCreation.IResult[],
    policy: IAutoMovieRecoveryCameraMapPolicy,
    budget: IAutoMovieRecoveryCameraMapBudget,
  ): IAutoMovieRecoverySceneTriangulation {
    if (
      observations.length < 2 ||
      observations.length * 8 > budget.maxLinearEntries ||
      new Set(
        observations.map(
          (observation: IAutoMovieRecoveryMapObservation): number =>
            observation.viewIndex,
        ),
      ).size !== observations.length
    )
      return {
        point: null,
        reasons: ["insufficient-distinct-point-observations"],
      };
    const rows: number[][] = [];
    for (const observation of observations) {
      const pose: IAutoMovieRecoveryMapPose | null | undefined =
        poses[observation.viewIndex];
      const chart: IAutoMovieRecoveryCameraChartCreation.IResult | undefined =
        charts[observation.viewIndex];
      if (!pose || !chart)
        return { point: null, reasons: ["unregistered-point-observation"] };
      const ray: [number, number, number] = AutoMovieEngineMatrix3.apply(
        chart.inverse,
        [...observation.pixel, 1],
      );
      for (let axis: number = 0; axis < 2; axis++)
        rows.push([
          ...Array.from(
            { length: 3 },
            (_: unknown, column: number): number =>
              (ray[axis]! / ray[2]) * pose.rotation[6 + column]! -
              pose.rotation[3 * axis + column]!,
          ),
          (ray[axis]! / ray[2]) * pose.translation[2] - pose.translation[axis]!,
        ]);
    }
    let factors: IAutoMovieSingularDecomposition;
    try {
      factors = AutoMovieEngineMath.decomposeSingularMatrix(rows, {
        maxEntries: budget.maxLinearEntries,
        maxSweeps: budget.maxSingularSweeps,
        orthogonalityTolerance: 1e-12,
      });
    } catch (error: unknown) {
      if (
        !(error instanceof Error) ||
        error.name !== "Error" ||
        !error.message.startsWith("singular-matrix:")
      )
        throw error;
      return {
        point: null,
        reasons: [`point-design-refusal: ${error.message}`],
      };
    }
    if (
      factors.singularValues[2]! / factors.singularValues[0]! <
        policy.minimumDesignSingularRatio ||
      factors.singularValues[3]! / factors.singularValues[2]! >
        policy.maximumDltNullRatio
    )
      return { point: null, reasons: ["unresolved-point-design"] };
    const homogeneous: number[] = factors.rightColumns[3]!;
    if (homogeneous[3] === 0)
      return { point: null, reasons: ["point-at-infinity"] };
    const point: [number, number, number] = [
      homogeneous[0]! / homogeneous[3]!,
      homogeneous[1]! / homogeneous[3]!,
      homogeneous[2]! / homogeneous[3]!,
    ];
    // A near-zero homogeneous weight overflows the point it divides.
    // Detects overflow of this code's own arithmetic, so no NaN reaches the solvers.
    if (point.some((value: number): boolean => Math.abs(value) === Infinity))
      return { point: null, reasons: ["overflowed-point"] };
    const measured: IAutoMovieRecoveryScenePointEvaluation =
      AutoMovieRecoveryCameraMap.evaluateScenePoint(
        point,
        observations,
        poses,
        charts,
        policy,
      );
    return {
      point: measured.accepted ? point : null,
      reasons: measured.reasons,
    };
  }

  /**
   * Match two admitted descriptor populations by unique reciprocal nearest
   * choices and a strict first-to-second distance ratio. Fewer than two target
   * descriptors yield no match or comparison work. A nonempty search checks its
   * comparison cap before traversal. Returned matches keep their source feature
   * indices and original pixel coordinates.
   */
  export function matchImageFeatures(
    first: readonly IAutoMovieRecoveryImageFeaturesExtraction.IResult["points"][number][],
    second: readonly IAutoMovieRecoveryImageFeaturesExtraction.IResult["points"][number][],
    ratio: number,
    maxPairs: number,
  ): IAutoMovieRecoveryImageFeaturesMatching.IResult {
    const pairs: number = countRecoveryImageDescriptorComparisons(
      first.length,
      second.length,
    );
    if (pairs > maxPairs)
      throw new Error("camera-matches: descriptor pair budget exhausted");
    if (pairs === 0) return [];
    const forward: Float64Array = new Float64Array(first.length).fill(Infinity);
    const forwardSecond: Float64Array = new Float64Array(first.length).fill(
      Infinity,
    );
    const forwardIndex: Int32Array = new Int32Array(first.length).fill(-1);
    const reverse: Float64Array = new Float64Array(second.length).fill(
      Infinity,
    );
    const reverseSecond: Float64Array = new Float64Array(second.length).fill(
      Infinity,
    );
    const reverseIndex: Int32Array = new Int32Array(second.length).fill(-1);
    for (let i: number = 0; i < first.length; i++) {
      for (let j: number = 0; j < second.length; j++) {
        let squared: number = 0;
        for (let channel: number = 0; channel < 128; channel++) {
          const difference: number =
            first[i]!.descriptor[channel]! - second[j]!.descriptor[channel]!;
          squared += difference * difference;
        }
        if (squared < forward[i]!) {
          forwardSecond[i] = forward[i]!;
          forward[i] = squared;
          forwardIndex[i] = j;
        } else if (squared < forwardSecond[i]!) forwardSecond[i] = squared;
        if (squared < reverse[j]!) {
          reverseSecond[j] = reverse[j]!;
          reverse[j] = squared;
          reverseIndex[j] = i;
        } else if (squared < reverseSecond[j]!) reverseSecond[j] = squared;
      }
    }
    const matches: IAutoMovieRecoveryImageFeaturesMatching.IResult = [];
    for (let i: number = 0; i < first.length; i++) {
      const j: number = forwardIndex[i]!;
      if (
        j < 0 ||
        reverseIndex[j] !== i ||
        reverse[j]! >= reverseSecond[j]! ||
        forward[i]! >= ratio * ratio * forwardSecond[i]!
      )
        continue;
      matches.push({
        firstIndex: i,
        secondIndex: j,
        first: [first[i]!.point[0], first[i]!.point[1]],
        second: [second[j]!.point[0], second[j]!.point[1]],
        squaredDescriptorDistance: forward[i]!,
        descriptorDistanceRatio: Math.sqrt(forward[i]! / forwardSecond[i]!),
      });
    }
    return matches;
  }

  /**
   * Qualify the explicit relative seed for registered views zero and one.
   * Supply their admitted charts and matches and the globally linked tracks.
   * Only direct reciprocal pairs that survive global identity lineage enter the
   * seed's conditional pose evidence.
   */
  export function initializeSceneSeed(
    input: IAutoMovieRecoveryCameraSceneInput,
    features: readonly IAutoMovieRecoveryImageFeaturesExtraction.IResult[],
    charts: readonly IAutoMovieRecoveryCameraChartCreation.IResult[],
    pairs: readonly IAutoMovieRecoveryTrackPair[],
    tracks: IAutoMovieRecoveryTrackLinkage["tracks"],
    checkpoint: (phase: string, completed: number, total: number) => void,
  ): IAutoMovieRecoveryCameraPairEstimate {
    const seedKeys: Set<string> = new Set();
    for (const track of tracks) {
      const first: IAutoMovieRecoveryMapObservation | undefined =
        track.observations.find(
          (observation: IAutoMovieRecoveryMapObservation): boolean =>
            observation.viewIndex === 0,
        );
      const second: IAutoMovieRecoveryMapObservation | undefined =
        track.observations.find(
          (observation: IAutoMovieRecoveryMapObservation): boolean =>
            observation.viewIndex === 1,
        );
      if (first && second)
        seedKeys.add(`${first.featureIndex}:${second.featureIndex}`);
    }
    const pair: (typeof pairs)[number] | undefined = pairs.find(
      (item: (typeof pairs)[number]): boolean =>
        item.first === 0 && item.second === 1,
    );
    if (!pair) throw new Error("camera-scene: explicit seed matches required");
    const reverseKeys: Set<string> = new Set(
      pair.reverse.map(
        (match: (typeof pair.reverse)[number]): string =>
          `${match.secondIndex}:${match.firstIndex}`,
      ),
    );
    const seedInput: IAutoMovieRecoveryCameraPairInput = {
      schema: "automovie-recovery-camera-pair-v1",
      objectId: input.objectId,
      rigidity: input.rigidity,
      cohort: input.cohort,
      views: input.views.slice(0, 2),
      policy: input.seedPolicy,
      budget: input.seedBudget,
    };
    return AutoMovieRecoveryCameraMap.createCameraEstimate(
      seedInput,
      features.slice(0, 2),
      pair.forward.filter(
        (match: (typeof pair.forward)[number]): boolean =>
          seedKeys.has(`${match.firstIndex}:${match.secondIndex}`) &&
          reverseKeys.has(`${match.firstIndex}:${match.secondIndex}`),
      ),
      [charts[0]!, charts[1]!],
      checkpoint,
    );
  }
}
