import type {
  IAutoMovieDrawResult,
  IAutoMovieInspectionLabel,
  IAutoMovieInspectionLabelPlacement,
  IAutoMovieInspectionLegendEntry,
} from "@automovie/interface";

import type { IAutoMovieRenderInspectionPath } from "../../scene/IAutoMovieRenderInspectionPath";
import { resolveCapturePatterns } from "../capture-layout/resolveCapturePatterns";
import { listRenderInspectionPaths } from "../inspection-identity/listRenderInspectionPaths";
import { readInspectionIdentities } from "../inspection-identity/readInspectionIdentities";
import { encodeDrawPixels } from "../raster-processing/encodeDrawPixels";
import { readSceneSemanticMask } from "../semantic-mask/readSceneSemanticMask";
import type { IReadDrawResultProps } from "./IReadDrawResultProps";

/**
 * Read the drawn picture back and assemble the draw page's result: the pixels
 * read from the renderer's canvas in the same task, flipped to rows from the
 * top and averaged down from the supersampled raster by
 * `encodeDrawPixels`; the inspection's labels at the output raster and
 * call scale; its legend with the witness legend; the diagnostics, the mask
 * pass's palette and the mouths read for the drawn second when there are any;
 * the camera record; and every pattern of the request and view resolved by
 * `resolveCapturePatterns` against the scene's object paths and the
 * selected mark paths, so the record names what each matched.
 */
export function readDrawResult(
  props: IReadDrawResultProps,
): IAutoMovieDrawResult {
  const { call, width, height, handle }: typeof props = props;
  const context: WebGLRenderingContext | WebGL2RenderingContext =
    props.renderer.getContext();
  const bytes: Uint8Array = new Uint8Array(width * height * 4);
  context.readPixels(
    0,
    0,
    width,
    height,
    context.RGBA,
    context.UNSIGNED_BYTE,
    bytes,
  );
  const placement: IAutoMovieInspectionLabelPlacement = handle.labels(
    props.resolved.camera,
    call.width,
    call.height,
    call.scale,
  );
  const labels: IAutoMovieInspectionLabel[] = placement.labels;
  return {
    pixels: encodeDrawPixels(bytes, width, height, props.factor),
    width: call.width,
    height: call.height,
    labels: labels.map(
      (
        label: IAutoMovieInspectionLabel,
      ): IAutoMovieDrawResult["labels"][number] => ({
        text: label.text,
        x: label.x,
        y: label.y,
      }),
    ),
    ...(placement.dropped.length === 0
      ? {}
      : { droppedLabels: placement.dropped }),
    legend: [
      ...handle.legend.map(
        (
          entry: IAutoMovieInspectionLegendEntry,
        ): IAutoMovieInspectionLegendEntry => ({ ...entry }),
      ),
      ...props.diagnosticLegend,
    ],
    ...(props.diagnostics === undefined
      ? {}
      : { diagnostics: props.diagnostics }),
    ...(props.picks === undefined ? {} : { picks: props.picks }),
    ...(props.motionTrails === undefined
      ? {}
      : { motionTrails: props.motionTrails }),

    // The mask pass chose its palette from the scene's attachment, which the
    // host cannot see, so the page reports what it painted with.
    ...(props.shade === "mask"
      ? {
          semanticMask:
            readSceneSemanticMask(props.scene)?.mask ?? null,
        }
      : {}),
    ...(props.mouths === undefined ? {} : { mouths: props.mouths }),
    camera: props.resolved.record,
    resolved: resolveCapturePatterns({
      paths: [
        ...listRenderInspectionPaths(props.scene).map(
          (entry: IAutoMovieRenderInspectionPath): string => entry.path,
        ),
        ...handle.selected,
      ],
      aliases: readInspectionIdentities(props.scene).aliases,
      request: call.request,
      view: call.view,
    }),
  };
}
