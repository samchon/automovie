import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionLegendEntry,
  IAutoMovieMark,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import { AutoMovieRenderThreeKind } from "./AutoMovieRenderThreeKind";
import type { IAutoMovieRenderInspectionDiagnosticOverlay } from "./IAutoMovieRenderInspectionDiagnosticOverlay";
import type { IAutoMovieRenderInspectionDiagnosticsProps } from "./IAutoMovieRenderInspectionDiagnosticsProps";
import type { IAutoMovieRenderInspectionOverlay } from "./IAutoMovieRenderInspectionOverlay";
import { buildInspectionMarks } from "../internal/diagnostic-overlays/buildInspectionMarks";
import { createInspectionDotsImplementation } from "../internal/diagnostic-overlays/createInspectionDotsImplementation";

/*
 * The review overlay uses red, in sRGB.
 */
const COLOR: number = 0xff0000;

/*
 * Possible errors that have a located point appear in amber.
 */
const POSSIBLE_COLOR: number = 0xe6a300;

/*
 * Half the side of a witness cube, in world metres.
 */
const HALF_SIDE_METRES: number = 0.025;

/*
 * Endpoints of each edge, relative to the cube centre.
 */
const EDGES: readonly (readonly [
  number,
  number,
  number,
  number,
  number,
  number,
])[] = [
  [-1, -1, -1, 1, -1, -1],
  [-1, 1, -1, 1, 1, -1],
  [-1, -1, 1, 1, -1, 1],
  [-1, 1, 1, 1, 1, 1],
  [-1, -1, -1, -1, 1, -1],
  [1, -1, -1, 1, 1, -1],
  [-1, -1, 1, -1, 1, 1],
  [1, -1, 1, 1, 1, 1],
  [-1, -1, -1, -1, -1, 1],
  [1, -1, -1, 1, -1, 1],
  [-1, 1, -1, -1, 1, 1],
  [1, 1, -1, 1, 1, 1],
];

/** Public operations for Auto Movie Render Inspection Overlay. */
export namespace AutoMovieRenderInspectionOverlay {
  /** Named input contract for creating inspection point marks. */
  /** Point stroke width and depth behavior. */
  export interface ICreateDotsOptions {
    /** Inspection stroke width in screen pixels. */
    stroke: number;
    /** Whether the points ignore depth. */
    xray: boolean;
  }
  /** Point buffers and their draw options. */
  export interface ICreateDotsProps {
    /** XYZ position buffer, one point per triple. */
    positions: Float32Array;
    /** Matching linear RGB colour buffer. */
    colors: Float32Array;
    /** Point stroke width and depth behavior. */
    options: ICreateDotsOptions;
  }
  /**
   * Create one screen-sized, unlit point per xyz vertex with its matching
   * colour. Position and colour buffers remain shared with the returned object
   * so the caller can update positions in place. Points are three stroke widths
   * across. Xray disables depth testing; otherwise the shader leads points
   * toward camera.
   *
   * @throws {Error} When buffer lengths differ or are not xyz triples.
   */
  export function createDots(props: ICreateDotsProps): THREE.Points {
    return createInspectionDotsImplementation(
      props.positions,
      props.colors,
      props.options,
    );
  }
  /**
   * Create a witness-cube overlay that review pictures share.
   *
   * Each picture draws a translucent red wire cube at every confirmed error's
   * measured point and an amber one at every possible error's, in world space,
   * through the existing stroke renderer. Findings with interval-only or
   * other-time evidence remain in the report for review at their own time.
   * While the number of cubes, their colours and the stroke stay the same, the
   * cubes are moved by rewriting their vertices in place; otherwise they are
   * built again and the previous ones released. The overlay is attached to the
   * scene only for the caller's render, including when it throws.
   *
   * @returns The overlay; dispose it when the pictures end.
   */
  export function createDiagnosticOverlay(): IAutoMovieRenderInspectionDiagnosticOverlay {
    let kept: IKept | undefined;
    return {
      render: (
        props: IAutoMovieRenderInspectionDiagnosticsProps,
      ): IAutoMovieInspectionLegendEntry[] => {
        const witnesses: ICreateInspectionDiagnosticOverlayWitness[] = select(
          props.diagnostics,
        );
        if (witnesses.length === 0) {
          props.render();
          return [];
        }
        const signature: string = `${props.stroke}|${witnesses
          .map(({ color }: { color: number }): number => color)
          .join(",")}`;
        if (kept === undefined || kept.signature !== signature) {
          kept?.overlay.dispose();
          kept = undefined;
          const marks: ICreateInspectionDiagnosticOverlayMark[] = witnesses.map(
            (
              witness: { point: IAutoMovieVector3; color: number },
              index: number,
            ): { mark: IAutoMovieMark; color: number } => ({
              mark: cube(witness.point, index, witness.color),
              color: witness.color,
            }),
          );
          const overlay: IAutoMovieRenderInspectionOverlay = buildInspectionMarks(
            [{ anchor: null, marks }],
            {
              stroke: props.stroke,
              xray: true,
            },
          );
          for (const child of overlay.object.children)
            if (AutoMovieRenderThreeKind.isMesh(child))
              for (const material of [child.material].flat())
                material.opacity = 0.78;
          kept = { overlay, marks, signature, width: 0, height: 0 };
        } else
          witnesses.forEach(
            (
              witness: { point: IAutoMovieVector3; color: number },
              index: number,
            ): void => place(kept!.marks[index]!.mark, witness.point),
          );
        if (kept.width !== props.width || kept.height !== props.height) {
          kept.overlay.resize(props.width, props.height);
          kept.width = props.width;
          kept.height = props.height;
        }
        const object: THREE.Object3D = kept.overlay.object;
        props.scene.add(object);
        try {
          object.updateWorldMatrix(true, false);
          kept.overlay.update();
          props.render();
        } finally {
          props.scene.remove(object);
        }
        return legendOf(witnesses);
      },
      dispose: (): void => {
        kept?.overlay.dispose();
        kept = undefined;
      },
    };
  }

  /** Inspection stroke width and depth behavior. */
  export interface IStrokeOptions {
    /** Inspection stroke width in screen pixels. */
    stroke: number;
    /** Whether the strokes ignore depth. */
    xray: boolean;
  }
}

/*
 * The cubes built for one sequence of colours and stroke.
 */
interface IKept {
  overlay: IAutoMovieRenderInspectionOverlay;
  marks: IKept.IMark[];
  signature: string;
  width: number;
  height: number;
}

/** Named shapes of `IKept`. */
namespace IKept {
  export interface IMark {
    mark: IAutoMovieMark;
    color: number;
  }
}

/*
 * The located error witnesses of the sample's own time, in finding order, with
 * their colours.
 */
function select(
  diagnostics: IAutoMovieInspectionDiagnostics | undefined,
): ISelectResultItem[] {
  const out: ISelectOutItem[] = [];
  if (diagnostics === undefined) return out;
  for (const finding of diagnostics.findings) {
    const { point, time } = finding.witness;
    if (
      finding.category !== "error" ||
      point === undefined ||
      (time !== undefined && time.filmTime !== diagnostics.time.filmTime)
    )
      continue;
    out.push({
      point,
      color: finding.confidence === "confirmed" ? COLOR : POSSIBLE_COLOR,
    });
  }
  return out;
}

/*
 * Legend entries for the confirmed and possible cubes drawn.
 */
function legendOf(
  witnesses: readonly ILegendOfWitness[],
): IAutoMovieInspectionLegendEntry[] {
  const confirmed: number = witnesses.filter(
    ({ color }: { color: number }): boolean => color === COLOR,
  ).length;
  const legend: IAutoMovieInspectionLegendEntry[] = [];
  if (confirmed !== 0)
    legend.push({ label: "production error", color: COLOR, count: confirmed });
  if (confirmed !== witnesses.length)
    legend.push({
      label: "possible production error",
      color: POSSIBLE_COLOR,
      count: witnesses.length - confirmed,
    });
  return legend;
}

/*
 * The twelve edges of one cube, centred on a measured world point.
 */
function cube(
  centre: IAutoMovieVector3,
  index: number,
  color: number,
): IAutoMovieMark {
  const points: number[] = new Array<number>(EDGES.length * 6);
  const mark: IAutoMovieMark = {
    path: `production/diagnostic/${index}`,
    kind: "production/diagnostic",
    label: "production error",
    color,
    shape: { type: "segments", points },
    flagged: true,
    anchor: null,
  };
  place(mark, centre);
  return mark;
}

/*
 * Rewrite a cube's segment coordinates in place around a new centre.
 */
function place(mark: IAutoMovieMark, centre: IAutoMovieVector3): void {
  if (mark.shape.type !== "segments") return;
  const points: number[] = mark.shape.points;
  EDGES.forEach(
    (
      [ax, ay, az, bx, by, bz]: readonly [
        number,
        number,
        number,
        number,
        number,
        number,
      ],
      edge: number,
    ): void => {
      const at: number = edge * 6;
      points[at] = centre.x + ax * HALF_SIDE_METRES;
      points[at + 1] = centre.y + ay * HALF_SIDE_METRES;
      points[at + 2] = centre.z + az * HALF_SIDE_METRES;
      points[at + 3] = centre.x + bx * HALF_SIDE_METRES;
      points[at + 4] = centre.y + by * HALF_SIDE_METRES;
      points[at + 5] = centre.z + bz * HALF_SIDE_METRES;
    },
  );
}

interface ICreateInspectionDiagnosticOverlayWitness {
  point: IAutoMovieVector3;
  color: number;
}

interface ICreateInspectionDiagnosticOverlayMark {
  mark: IAutoMovieMark;
  color: number;
}

interface ISelectResultItem {
  point: IAutoMovieVector3;
  color: number;
}

interface ISelectOutItem {
  point: IAutoMovieVector3;
  color: number;
}

interface ILegendOfWitness {
  color: number;
}
