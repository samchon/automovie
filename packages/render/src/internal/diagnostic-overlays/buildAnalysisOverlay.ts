import type {
  IAutoMovieAnalysisMetric,
  IAutoMovieAnalysisSample,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderAnalysisOverlayObject } from "../../scene/inspection/IAutoMovieRenderAnalysisOverlayObject";
import type { IDrawFault } from "../draw-faults/IDrawFault";
import { setDrawFault } from "../draw-faults/setDrawFault";
import { analysisRampColor } from "../render-modes/analysisRampColor";
import { markSceneHelper } from "../render-modes/markSceneHelper";
import type { IBuildAnalysisOverlayObjectColor } from "./IBuildAnalysisOverlayObjectColor";
import type { IBuildAnalysisOverlayObjectProps } from "./IBuildAnalysisOverlayObjectProps";
import type { IBuildAnalysisOverlayObjectPropsDomain } from "./IBuildAnalysisOverlayObjectPropsDomain";

/**
 * Draw one solved analysis metric as a field of coloured points.
 *
 * The points are the run's recorded samples of the metric; no measurement is
 * recomputed, so a run without samples of it gives a field without points, with a
 * fault on the object that says why.
 * The ramp spans the drawn samples unless the caller pins a domain, so two
 * instants of one study can share one scale. A field whose values are all
 * equal is drawn at the middle of the ramp. A point keeps its size in pixels at
 * every distance unless the caller states one in metres. A size that is not above
 * zero and a domain that ends below its start are left out, each with a fault.
 *
 * @param props The run, the metric key, and the optional point size, ramp
 *   domain and borrowed material.
 * @returns The point field, its sample count and range, and a release that
 *   keeps a borrowed material.
 */
export function buildAnalysisOverlay(
  props: IBuildAnalysisOverlayObjectProps,
): IAutoMovieRenderAnalysisOverlayObject {
  const { run }: IBuildAnalysisOverlayObjectProps = props;
  const faults: IDrawFault[] = [];
  const metric: IAutoMovieAnalysisMetric | undefined = run.outcome.success
    ? run.outcome.metrics.find(
        (entry: IAutoMovieAnalysisMetric): boolean => entry.key === props.metric,
      )
    : undefined;
  const samples: IAutoMovieAnalysisSample[] = run.outcome.success
    ? run.outcome.samples.filter(
        (sample: IAutoMovieAnalysisSample): boolean => sample.key === props.metric,
      )
    : [];
  if (samples.length === 0)
    faults.push({
      code: "analysis-without-field",
      message: `The analysis "${run.id}" has no field of "${props.metric}" to draw: ${
        !run.outcome.success
          ? run.outcome.reason
          : metric === undefined
            ? "it does not carry this metric"
            : (metric.gap?.reason ?? "it recorded no spatial sample")
      }`,
    });
  const sized: boolean = props.size !== undefined && props.size > 0;
  if (props.size !== undefined && !sized)
    faults.push({
      code: "analysis-point-size",
      message: `The points of the analysis "${run.id}" are ${DEFAULT_POINT_PIXELS} pixels wide instead of ${props.size} m.`,
    });
  const size: number = sized ? props.size! : DEFAULT_POINT_PIXELS;

  let min: number = samples.length === 0 ? 0 : Infinity;
  let max: number = samples.length === 0 ? 0 : -Infinity;
  for (const { value } of samples) {
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  const { domain }: IBuildAnalysisOverlayObjectProps = props;
  if (domain !== undefined && domain.max >= domain.min)
    ({ min, max } = domain);
  else if (domain !== undefined)
    faults.push({
      code: "analysis-domain",
      message: `The colours of the analysis "${run.id}" span its samples from ${min} to ${max}, because the domain from ${domain.min} to ${domain.max} ends below its start.`,
    });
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
      sizeAttenuation: sized,
    });
  const object: THREE.Points<
    THREE.BufferGeometry<
      THREE.NormalBufferAttributes,
      THREE.BufferGeometryEventMap
    >,
    THREE.PointsMaterial,
    THREE.Object3DEventMap
  > = new THREE.Points(geometry, material);
  for (const fault of faults) setDrawFault(object, fault);
  markSceneHelper(object);
  object.name = `analysis:${run.id}:${props.metric}`;
  object.userData.autoMovieAnalysis = {
    run: run.id,
    domain: run.domain,
    metric: props.metric,
    unit: metric?.unit ?? null,
    status: metric?.status ?? null,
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
    range: (): IBuildAnalysisOverlayObjectPropsDomain => ({ min, max }),
  };
}

/** Width in pixels of a point whose size the caller leaves open. */
const DEFAULT_POINT_PIXELS: number = 6;
