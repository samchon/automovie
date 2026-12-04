import type {
  IAutoMovieAnalysisMetric,
  IAutoMovieAnalysisRun,
  IAutoMovieAnalysisSample,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderAnalysisOverlayObject } from "./IAutoMovieRenderAnalysisOverlayObject";
import { analysisRampColor } from "../internal/render-modes/analysisRampColor";

/** Public operations for an analysis result's point overlay. */
export namespace AutoMovieRenderAnalysisOverlay {
  /** Inputs for drawing one selected metric from an analysis run. */
  export interface IBuildProps {
    /** Solved run containing the selected metric and spatial samples. */
    run: IAutoMovieAnalysisRun;
    /** Metric key whose spatial field is drawn. */
    metric: string;
    /**
     * Point size in world metres when this call creates the material; defaults
     * to `0.1`.
     */
    size?: number;
    /** Ramp domain; defaults to the selected samples' minimum and maximum. */
    domain?: IBuildPropsDomain;
    /** Optional caller-owned point material. */
    material?: THREE.PointsMaterial;
  }

  /** The domain object of {@link IBuildProps}. */
  export type IBuildPropsDomain = { min: number; max: number };

  /** Build and return a drawable point field for one solved analysis metric. */
  export function build(
    props: IBuildAnalysisOverlayObjectProps,
  ): IAutoMovieRenderAnalysisOverlayObject {
    /*
     * Draw one analysis result as a field of coloured points.
     *
     * The overlay consumes the artifact's selected metric samples rather than
     * recomputing the measurement. That is also why it refuses more than it draws:
     * an `unsupported` or `not-run` run, a metric key the run never carried, a
     * metric that produced no value, and a metric with no spatial field each throw
     * with the run's own reason attached. A picture is the most persuasive artifact
     * a review sees, and a heatmap of an analysis nobody ran would be the most
     * effective way to launder a missing result.
     *
     * The ramp is normalized over the drawn samples unless the caller pins a
     * domain, which is what lets two instants of the same study be compared against
     * one scale instead of each being stretched to its own. A field whose values
     * are all equal is drawn at the middle of the ramp rather than dividing by a
     * zero span.
     */
    const run: IAutoMovieAnalysisRun = props.run;
    if (!run.outcome.success)
      throw new Error(
        `analysis run "${run.id}" is "${run.outcome.type}", so it has no field to draw: ${run.outcome.reason}`,
      );
    const metric: IAutoMovieAnalysisMetric | undefined = run.outcome.metrics.find(
      (entry: IAutoMovieAnalysisMetric): boolean => entry.key === props.metric,
    );
    if (metric === undefined)
      throw new Error(
        `analysis run "${run.id}" carries no metric "${props.metric}" to draw`,
      );
    if (metric.value === null)
      throw new Error(
        `analysis run "${run.id}" produced no value for "${props.metric}", so it has no field to draw: ${metric.gap!.reason}`,
      );
    const samples: IAutoMovieAnalysisSample[] = run.outcome.samples.filter(
      (sample: IAutoMovieAnalysisSample): boolean => sample.key === props.metric,
    );
    if (samples.length === 0)
      throw new Error(
        `analysis run "${run.id}" measured "${props.metric}" but recorded no spatial samples of it, so there is no field to draw`,
      );
    const size: number = props.size ?? 0.1;
    if (size <= 0)
      throw new Error(
        `an analysis overlay point size must be above zero, but was ${size}`,
      );

    const values: number[] = samples.map(
      (sample: IAutoMovieAnalysisSample): number => sample.value,
    );
    const min: number = props.domain?.min ?? Math.min(...values);
    const max: number = props.domain?.max ?? Math.max(...values);
    if (max < min)
      throw new Error(
        `an analysis overlay ramp domain must be a range with max at or above min, but was [${min}, ${max}]`,
      );
    const span: number = max - min;

    const positions: Float32Array<ArrayBuffer> = new Float32Array(
      samples.length * 3,
    );
    const colors: Float32Array<ArrayBuffer> = new Float32Array(
      samples.length * 3,
    );
    samples.forEach((sample: IAutoMovieAnalysisSample, index: number): void => {
      positions[index * 3] = sample.position.x;
      positions[index * 3 + 1] = sample.position.y;
      positions[index * 3 + 2] = sample.position.z;
      // A flat field has no spread to normalize, so it is drawn at the middle of
      // the ramp: the alternative is a division by zero that paints every sample
      // the same accidental colour.
      const color: IBuildAnalysisOverlayObjectColor = analysisRampColor(
        span === 0 ? 0.5 : (sample.value - min) / span,
      );
      colors[index * 3] = color.r;
      colors[index * 3 + 1] = color.g;
      colors[index * 3 + 2] = color.b;
    });

    const geometry: THREE.BufferGeometry<
      THREE.NormalBufferAttributes,
      THREE.BufferGeometryEventMap
    > = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geometry.computeBoundingSphere();
    const owned: boolean = props.material === undefined;
    const material: THREE.PointsMaterial =
      props.material ??
      new THREE.PointsMaterial({
        size,
        vertexColors: true,
        sizeAttenuation: true,
      });
    const object: THREE.Points<
      THREE.BufferGeometry<
        THREE.NormalBufferAttributes,
        THREE.BufferGeometryEventMap
      >,
      THREE.PointsMaterial,
      THREE.Object3DEventMap
    > = new THREE.Points(geometry, material);
    object.name = `analysis:${run.id}:${props.metric}`;
    object.userData.autoMovieAnalysis = {
      run: run.id,
      domain: run.domain,
      metric: metric.key,
      unit: metric.unit,
      status: metric.status,
      min,
      max,
      digest: run.digest,
    };
    return {
      object,
      dispose: (): void => {
        geometry.dispose();
        if (owned) material.dispose();
      },
      count: (): number => samples.length,
      range: (): IBuildAnalysisOverlayObjectRangeResult => ({ min, max }),
    };
  }
}

interface IBuildAnalysisOverlayObjectPropsDomain {
  min: number;
  max: number;
}

interface IBuildAnalysisOverlayObjectColor {
  r: number;
  g: number;
  b: number;
}

interface IBuildAnalysisOverlayObjectRangeResult {
  min: number;
  max: number;
}

interface IBuildAnalysisOverlayObjectProps {
  /*
   * Run to draw.
   */
  run: IAutoMovieAnalysisRun;
  /*
   * Metric key whose spatial field is drawn.
   */
  metric: string;
  /*
   * Point size in world metres for the material this call creates; defaults to
   * `0.1`. A lent material keeps its own size, because the caller that
   * built it already decided.
   */
  size?: number;
  /*
   * Explicit ramp domain; defaults to the drawn samples' own range.
   */
  domain?: IBuildAnalysisOverlayObjectPropsDomain;
  /*
   * Point material; a vertex-coloured default is created when absent.
   */
  material?: THREE.PointsMaterial;
}
