import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";

import type { IAutoMovieRenderMaterialShaderSource } from "../../scene/material/IAutoMovieRenderMaterialShaderSource";
import { addRenderShaderPatch } from "../material-textures/addRenderShaderPatch";
import { markSceneHelper } from "../render-modes/markSceneHelper";
import type { IBuildInspectionMarksOptions } from "./IBuildInspectionMarksOptions";
import { INSPECTION_DEPTH_STEPS } from "./INSPECTION_DEPTH_STEPS";
import { VIEW_SPACE_ENDS } from "./VIEW_SPACE_ENDS";
import { inspectionLeadShader } from "./inspectionLeadShader";

/**
 * Make the line object inspection marks are drawn with: segments taken in
 * vertex pairs, one colour per vertex, `stroke` pixels wide in every renderer,
 * unlit and outside fog and tone mapping, so a mark's colour on screen is the
 * colour the legend gives.
 *
 * The object is three.js's `LineSegments2` with a `LineMaterial`, which draws
 * each segment as a screen-space quad, because WebGL draws a plain line one
 * pixel wide whatever its width says. The width is in pixels of the material's
 * `resolution`: three.js sets it to the renderer's viewport before every draw,
 * and the inspection handle's `resize` sets it for a reader that needs it
 * before one.
 *
 * `positions` holds two xyz vertices per segment and `colors` the matching
 * linear rgb. Both buffers are kept by the geometry, not copied, so the caller
 * rewrites `positions` in place and marks it changed to move the marks. The
 * object does not update its own matrix and is never frustum-culled, because
 * its owner places it and its vertices move.
 *
 * With `xray` the marks ignore depth and draw after everything else. Without it
 * they are depth-tested `AutoMovieRenderInspectionDepthLead` of their own width
 * nearer the camera than they lie, through a patch to the line shader that
 * leads both ends toward the eye, so a mark on a surface is not lost to it.
 */
export function createInspectionStrokes(
  positions: Float32Array,
  colors: Float32Array,
  options: IBuildInspectionMarksOptions,
): LineSegments2 {
  if (positions.length !== colors.length || positions.length % 6 !== 0)
    throw new Error(
      `Inspection strokes need two xyz vertices and two rgb colours per segment, not ${positions.length} and ${colors.length} components`,
    );

  const geometry: LineSegmentsGeometry = new LineSegmentsGeometry();
  geometry.setPositions(positions);
  geometry.setColors(colors);

  const material: LineMaterial = new LineMaterial({
    linewidth: options.stroke,
    vertexColors: true,
    worldUnits: false,
    depthTest: !options.xray,
    depthWrite: !options.xray,
    transparent: options.xray,
    toneMapped: false,
  });
  if (!options.xray)
    addRenderShaderPatch(material, {
      key: "automovie-inspection-stroke-lead",
      apply: (shader: IAutoMovieRenderMaterialShaderSource): void => {
        // Lead both view-space ends toward the eye before the segment is widened.
        shader.vertexShader = shader.vertexShader
          .replace(
            VIEW_SPACE_ENDS,
            [
              VIEW_SPACE_ENDS,
              inspectionLeadShader("start", "resolution.y", options.stroke),
              inspectionLeadShader("end", "resolution.y", options.stroke),
            ].join("\n"),
          )
          .replace(
            "gl_Position = clip;",
            ["gl_Position = clip;", INSPECTION_DEPTH_STEPS].join("\n"),
          );
      },
    });

  const strokes: LineSegments2 = new LineSegments2(geometry, material);
  markSceneHelper(strokes);
  strokes.matrixAutoUpdate = false;
  strokes.frustumCulled = false;
  if (options.xray) strokes.renderOrder = Number.MAX_SAFE_INTEGER;
  return strokes;
}
