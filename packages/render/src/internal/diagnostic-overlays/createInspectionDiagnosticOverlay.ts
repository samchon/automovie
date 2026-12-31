import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionLegendEntry,
  IAutoMovieMark,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderInspectionDiagnosticOverlay } from "../../scene/inspection/IAutoMovieRenderInspectionDiagnosticOverlay";
import type { IAutoMovieRenderInspectionDiagnosticsProps } from "../../scene/inspection/IAutoMovieRenderInspectionDiagnosticsProps";
import type { IAutoMovieRenderInspectionOverlay } from "../../scene/inspection/IAutoMovieRenderInspectionOverlay";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { isLineSegments2 } from "../three-kinds/isLineSegments2";
import { isMesh } from "../three-kinds/isMesh";
import type { ICreateInspectionDiagnosticOverlayWitness } from "./ICreateInspectionDiagnosticOverlayWitness";
import type { IKeptInspectionMark } from "./IKeptInspectionMark";
import type { IKeptInspectionOverlay } from "./IKeptInspectionOverlay";
import { buildInspectionMarks } from "./buildInspectionMarks";
import { createInspectionCubeFills } from "./createInspectionCubeFills";
import { cube } from "./cube";
import { legendOf } from "./legendOf";
import { outlineFindingParts } from "./outlineFindingParts";
import { placeInspectionCube } from "./placeInspectionCube";
import { select } from "./select";
import { sizeInspectionCubes } from "./sizeInspectionCubes";
import { withPartOutlines } from "./withPartOutlines";

/**
 * The draw orders of a finding's fill and outline. Marks seen through surfaces
 * draw at the greatest safe integer, and a finding stays on top of them.
 */
const FINDING_FILL_ORDER: number = 2 * Number.MAX_SAFE_INTEGER;
const FINDING_ORDER: number = 2 * FINDING_FILL_ORDER;

/**
 * Create a witness-cube overlay that review pictures share.
 *
 * Each picture draws a red outline at each confirmed error and amber at each
 * warning or possible error, at its world point and in a size of pixels.
 * Confirmed route and motion errors also get a translucent red box fill.
 * A part of an object that a finding names by its bounds gets their outline.
 * A shared validation result supplies its world points directly.
 * A standalone take can retain its route and motion error locations across
 * its clock. The overlay reuses matching batches, updating their vertices and
 * fill instance positions. The overlay is attached to the scene only for the
 * caller's render, including when it throws.
 *
 * @returns The overlay; dispose it when the pictures end.
 */
export function createInspectionDiagnosticOverlay(): IAutoMovieRenderInspectionDiagnosticOverlay {
  let kept: IKeptInspectionOverlay | undefined;
  const translation: THREE.Matrix4 = new THREE.Matrix4();
  // The pictures of one paint draw one sample. Its records do not change, so
  // they are projected once for as long as the same ones are drawn.
  let projected:
    | {
        inputs: readonly unknown[];
        witnesses: ICreateInspectionDiagnosticOverlayWitness[];
      }
    | undefined;
  function project(
    props: IAutoMovieRenderInspectionDiagnosticsProps,
  ): ICreateInspectionDiagnosticOverlayWitness[] {
    const inputs: readonly unknown[] = [
      props.diagnostics,
      props.validation,
      props.filmTime,
      props.holdMotionWitnesses,
    ];
    if (projected?.inputs.every((value, i): boolean => value === inputs[i]) !== true)
      projected = {
        inputs,
        witnesses: select(
          props.diagnostics,
          props.validation,
          props.filmTime,
          props.holdMotionWitnesses,
        ),
      };
    return projected.witnesses;
  }
  let outlined:
    | {
        diagnostics: IAutoMovieInspectionDiagnostics;
        marks: IKeptInspectionMark[];
      }
    | undefined;
  function outlinesOf(
    diagnostics: IAutoMovieInspectionDiagnostics | undefined,
  ): IKeptInspectionMark[] {
    // A picture without records leaves the sample's projection for the next one.
    if (diagnostics === undefined) return [];
    if (outlined?.diagnostics !== diagnostics)
      outlined = { diagnostics, marks: outlineFindingParts(diagnostics) };
    return outlined.marks;
  }
  function dispose(): void {
    projected = undefined;
    outlined = undefined;
    disposeBatches();
  }
  function disposeBatches(): void {
    if (kept === undefined) return;
    kept.fills?.mesh.geometry.dispose();
    kept.fills?.mesh.material.dispose();
    kept.fills?.mesh.dispose();
    kept.overlay.dispose();
    kept = undefined;
  }
  function drawCubes(
    props: IAutoMovieRenderInspectionDiagnosticsProps,
  ): IAutoMovieInspectionLegendEntry[] {
    if (
      (props.diagnostics?.findings.length ?? 0) === 0 &&
      props.validation === undefined
    ) {
      props.render();
      return [];
    }
    const witnesses: ICreateInspectionDiagnosticOverlayWitness[] = project(props);
    if (witnesses.length === 0) {
      props.render();
      return [];
    }
    const fillCount: number = witnesses.reduce(
      (
        count: number,
        witness: ICreateInspectionDiagnosticOverlayWitness,
      ): number =>
        count + Number(witness.fill === true),
      0,
    );
    let active: IKeptInspectionOverlay | undefined =
      kept !== undefined &&
      kept.stroke === props.stroke &&
      kept.marks.length === witnesses.length &&
      (kept.fills?.mesh.count ?? 0) === fillCount
        ? kept
        : undefined;
    if (active !== undefined) {
      const keptMarks: IKeptInspectionMark[] = active.marks;
      for (let i: number = 0; i < witnesses.length; ++i)
        if (keptMarks[i]!.color !== witnesses[i]!.color) {
          active = undefined;
          break;
        }
    }
    if (active === undefined) {
      disposeBatches();
      const marks: IKeptInspectionMark[] = witnesses.map(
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
      for (const child of overlay.object.children) {
        child.renderOrder = FINDING_ORDER;
        if (isLineSegments2(child))
          sizeInspectionCubes(child, witnesses.length, props.stroke);
        if (isMesh(child)) {
          if (Array.isArray(child.material)) {
            for (const material of child.material) material.opacity = 0.78;
          } else child.material.opacity = 0.78;
        }
      }
      const fills: IKeptInspectionOverlay["fills"] =
        fillCount === 0
          ? null
          : createInspectionCubeFills(fillCount, props.stroke);
      if (fills !== null) {
        fills.mesh.renderOrder = FINDING_FILL_ORDER;
        overlay.object.add(fills.mesh);
      }
      active = {
        overlay,
        marks,
        fills,
        stroke: props.stroke,
        width: 0,
        height: 0,
      };
      kept = active;
    } else {
      const keptMarks: IKeptInspectionMark[] = active.marks;
      for (let i: number = 0; i < witnesses.length; ++i)
        placeInspectionCube(keptMarks[i]!.mark, witnesses[i]!.point);
    }
    if (active.fills !== null) {
      let index: number = 0;
      for (const { fill, point } of witnesses)
        if (fill === true)
          active.fills.mesh.setMatrixAt(
            index++,
            translation.makeTranslation(point.x, point.y, point.z),
          );
      active.fills.mesh.instanceMatrix.needsUpdate = true;
      active.fills.mesh.boundingBox = null;
      active.fills.mesh.boundingSphere = null;
      active.fills.height.value = props.height;
    }
    if (active.width !== props.width || active.height !== props.height) {
      active.overlay.resize(props.width, props.height);
      active.width = props.width;
      active.height = props.height;
    }
    const object: THREE.Object3D = active.overlay.object;
    props.scene.add(object);
    try {
      updateWorldPlacement(object);
      active.overlay.update();
      props.render();
    } finally {
      props.scene.remove(object);
    }
    return legendOf(witnesses);
  }
  return {
    render: (
      props: IAutoMovieRenderInspectionDiagnosticsProps,
    ): IAutoMovieInspectionLegendEntry[] =>
      withPartOutlines(
        props,
        outlinesOf(props.diagnostics),
        (): IAutoMovieInspectionLegendEntry[] => drawCubes(props),
      ),
    dispose,
  };
}
