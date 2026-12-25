import type {
  IAutoMovieDrawResult,
  IAutoMovieInspectionLabel,
  IAutoMovieInspectionLabelPlacement,
  IAutoMovieInspectionLegendEntry,
} from "@automovie/interface";

import type { IAutoMovieRenderInspectionPath } from "../../scene/inspection/IAutoMovieRenderInspectionPath";
import { resolveCapturePatterns } from "../capture-layout/resolveCapturePatterns";
import { viewFocusPatterns } from "../capture-layout/viewFocusPatterns";
import { listRenderInspectionPaths } from "../inspection-identity/listRenderInspectionPaths";
import { parseInspectionView } from "../inspection-identity/parseInspectionView";
import { readInspectionIdentities } from "../inspection-identity/readInspectionIdentities";
import { packDrawPixels } from "../raster-processing/packDrawPixels";
import { packHalfFloatPixels } from "../raster-processing/packHalfFloatPixels";
import { readPassSettings } from "../render-passes/readPassSettings";
import type { IReadDrawResultParts } from "./IReadDrawResultParts";
import type { IReadDrawResultProps } from "./IReadDrawResultProps";
import { downsampleDrawCanvas } from "./downsampleDrawCanvas";
import { readDrawTargetPixels } from "./readDrawTargetPixels";

/**
 * Read the drawn canvas back into top-down output RGBA bytes and assemble all
 * result metadata without Base64 encoding, reusing supplied scratch buffers.
 *
 * A GPU readback is queued first and awaited last, so the metadata is
 * assembled on the CPU while the GPU finishes the transfer. When `deep` is set
 * and a half-float target is bound, reads `HALF_FLOAT` samples and packs 16-bit
 * `rgba64le` in the requested transfer encoding.
 */
export async function readDrawResultParts(
  props: IReadDrawResultProps,
): Promise<IReadDrawResultParts> {
  const { call, width, height, handle, deep }: typeof props = props;
  let reading: Promise<Uint8Array> | undefined;
  let rawPixels: Uint8Array | undefined;
  let bytes: Uint8Array | undefined = props.readBuffer;
  if (deep !== undefined && props.halfFloatBound === true) {
    const halves: Uint16Array = new Uint16Array(width * height * 4);
    const downsampler = props.downsampler;
    if (
      downsampler !== undefined &&
      downsampler.enabled &&
      !downsampler.disposed &&
      downsampler.context !== undefined
    ) {
      reading = readDrawTargetPixels(
        downsampler,
        downsampler.context,
        width,
        height,
        halves,
      ).then((read: Uint16Array): Uint8Array =>
        packHalfFloatPixels(
          read,
          width,
          height,
          props.factor,
          deep,
          true,
          props.packedBuffer,
        ),
      );
    } else {
      const context: WebGLRenderingContext | WebGL2RenderingContext =
        props.renderer.getContext();
      const halfType: number = "HALF_FLOAT" in context ? context.HALF_FLOAT : 0x140b;
      context.readPixels(0, 0, width, height, context.RGBA, halfType, halves);
      rawPixels = packHalfFloatPixels(
        halves,
        width,
        height,
        props.factor,
        deep,
        true,
        props.packedBuffer,
      );
    }
  } else {
    const read8: Promise<Uint8Array> | undefined =
      props.downsampler !== undefined
        ? downsampleDrawCanvas(
            props.downsampler,
            props.renderer,
            width,
            height,
            props.factor,
            deep === undefined ? props.packedBuffer : undefined,
          )
        : undefined;
    if (read8 !== undefined) {
      reading =
        deep === undefined
          ? read8
          : read8.then((sdr: Uint8Array): Uint8Array =>
              widenBytesToRgba64(sdr, props.packedBuffer),
            );
    } else {
      const context: WebGLRenderingContext | WebGL2RenderingContext =
        props.renderer.getContext();
      const readLength: number = width * height * 4;
      bytes =
        props.readBuffer !== undefined && props.readBuffer.length === readLength
          ? props.readBuffer
          : new Uint8Array(readLength);
      context.readPixels(
        0,
        0,
        width,
        height,
        context.RGBA,
        context.UNSIGNED_BYTE,
        bytes,
      );
      const packed8: Uint8Array = packDrawPixels(
        bytes,
        width,
        height,
        props.factor,
        deep === undefined ? props.packedBuffer : undefined,
      );
      rawPixels =
        deep === undefined
          ? packed8
          : widenBytesToRgba64(packed8, props.packedBuffer);
    }
  }
  try {
    const placement: IAutoMovieInspectionLabelPlacement = handle.labels(
      props.resolved.camera,
      call.width,
      call.height,
      call.scale,
      call.labelFont,
    );
    const labels: IAutoMovieInspectionLabel[] = placement.labels;
    const metadata: IAutoMovieDrawResult = {
      pixels: "",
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
      ...(props.instanceInspection === undefined ? {} : { instanceInspection: props.instanceInspection }),
      ...(props.picks === undefined ? {} : { picks: props.picks }),
      ...(props.tracked === undefined ? {} : { tracked: props.tracked }),
      ...(props.motionTrails === undefined
        ? {}
        : { motionTrails: props.motionTrails }),

      // What the pass took from the scene, which the host cannot see.
      ...props.pass.report?.(
        props.scene,
        readPassSettings(props.pass, call.request.settings[props.pass.id]),
      ),
      ...(props.voices === undefined ? {} : { voices: props.voices }),
      camera: props.resolved.record,
      ...(props.filmCameras === undefined
        ? {}
        : { filmCameras: props.filmCameras }),
      resolved:
        call.request.parts.length === 0 &&
        call.request.hide.length === 0 &&
        call.request.label.length === 0 &&
        call.request.color.length === 0 &&
        viewFocusPatterns(parseInspectionView(call.view)).length === 0
          ? []
          : resolveCapturePatterns({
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
    return {
      metadata,
      rawPixels: rawPixels ?? (await reading!),
      ...(bytes === undefined ? {} : { readBuffer: bytes }),
    };
  } catch (error) {
    // The queued transfer still settles; nothing awaits it once assembly fails.
    void reading?.catch((): undefined => undefined);
    throw error;
  }
}

/** Widen 8-bit RGBA bytes into 16-bit `rgba64le` (`b -> b * 257`). */
function widenBytesToRgba64(
  bytes: Uint8Array,
  out?: Uint8Array,
): Uint8Array {
  const length: number = bytes.length * 2;
  const target: Uint8Array =
    out !== undefined && out.length === length ? out : new Uint8Array(length);
  for (let i: number = 0; i < bytes.length; ++i) {
    const value: number = bytes[i]!;
    target[2 * i] = value;
    target[2 * i + 1] = value;
  }
  return target;
}
