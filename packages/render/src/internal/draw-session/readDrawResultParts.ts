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
import { packSrgbBytesToDeep } from "../raster-processing/packSrgbBytesToDeep";
import { readPassSettings } from "../render-passes/readPassSettings";
import type { IDrawDownsampler } from "./IDrawDownsampler";
import type { IReadDrawResultParts } from "./IReadDrawResultParts";
import type { IReadDrawResultProps } from "./IReadDrawResultProps";
import { downsampleDeepTarget } from "./downsampleDeepTarget";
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
  let deepReadBuffer: Uint16Array | undefined = props.deepReadBuffer;
  if (deep !== undefined && props.halfFloatBound === true) {
    const premultiplied: boolean =
      deep === "srgb" &&
      (call.background === "transparent" || props.pass.transparent === true);
    const downsampler: IDrawDownsampler | undefined = props.downsampler;
    const canDownsampleDeep: boolean =
      downsampler !== undefined &&
      downsampler.enabled &&
      !downsampler.disposed &&
      downsampler.context !== undefined &&
      downsampler.deepTarget !== undefined &&
      props.factor >= 1 &&
      width % props.factor === 0 &&
      height % props.factor === 0;
    if (
      canDownsampleDeep &&
      downsampler !== undefined &&
      downsampler.deepTarget !== undefined
    ) {
      const outWidth: number = width / props.factor;
      const outHeight: number = height / props.factor;
      const halves: Uint16Array = acquireDeepReadBuffer(
        downsampler,
        outWidth * outHeight * 4,
      );
      // Do not return `halves` to the pool if `downsampleDeepTarget` throws:
      // state restoration can fail after `readDrawTargetPixels` already queued
      // an in-flight PBO transfer into `halves`, so retiring it prevents aliasing.
      const downsampled: Promise<Uint16Array> | undefined =
        downsampleDeepTarget(
          downsampler,
          props.renderer,
          downsampler.deepTarget,
          width,
          height,
          props.factor,
          premultiplied,
          halves,
        );
      if (downsampled !== undefined) {
        const deepCodes: Int32Array | undefined =
          deep === "pq"
            ? (downsampler.pqCodes ??= new Int32Array(65_536).fill(-1))
            : deep === "hlg"
              ? (downsampler.hlgNeutralCodes ??= new Int32Array(65_536).fill(-1))
              : undefined;
        reading = downsampled
          .then((read: Uint16Array): Uint8Array =>
            packHalfFloatPixels(
              read,
              outWidth,
              outHeight,
              1,
              deep,
              false,
              props.packedBuffer,
              false,
              deepCodes,
            ),
          )
          .finally((): void => {
            releaseDeepReadBuffer(downsampler, halves);
          });
      } else {
        releaseDeepReadBuffer(downsampler, halves);
      }
    }
    if (reading === undefined) {
      if (
        downsampler !== undefined &&
        downsampler.enabled &&
        !downsampler.disposed &&
        downsampler.context !== undefined
      ) {
        const halves: Uint16Array = acquireDeepReadBuffer(
          downsampler,
          width * height * 4,
        );
        let fullRead: Promise<Uint16Array>;
        try {
          fullRead = readDrawTargetPixels(
            downsampler,
            downsampler.context,
            width,
            height,
            halves,
          );
        } catch (error) {
          releaseDeepReadBuffer(downsampler, halves);
          throw error;
        }
        const fullCodes: Int32Array | undefined =
          props.factor === 1 && !premultiplied
            ? deep === "pq"
              ? (downsampler.pqCodes ??= new Int32Array(65_536).fill(-1))
              : deep === "hlg"
                ? (downsampler.hlgNeutralCodes ??= new Int32Array(65_536).fill(-1))
                : undefined
            : undefined;
        reading = fullRead
          .then((read: Uint16Array): Uint8Array =>
            packHalfFloatPixels(
              read,
              width,
              height,
              props.factor,
              deep,
              true,
              props.packedBuffer,
              premultiplied,
              fullCodes,
            ),
          )
          .finally((): void => {
            releaseDeepReadBuffer(downsampler, halves);
          });
      } else {
        const context: WebGLRenderingContext | WebGL2RenderingContext =
          props.renderer.getContext();
        const halfType: number =
          "HALF_FLOAT" in context ? context.HALF_FLOAT : 0x140b;
        const readLength: number = width * height * 4;
        deepReadBuffer =
          props.deepReadBuffer !== undefined &&
          props.deepReadBuffer.length === readLength
            ? props.deepReadBuffer
            : new Uint16Array(readLength);
        context.readPixels(
          0,
          0,
          width,
          height,
          context.RGBA,
          halfType,
          deepReadBuffer,
        );
        const syncCodes: Int32Array | undefined =
          downsampler !== undefined &&
          !downsampler.disposed &&
          props.factor === 1 &&
          !premultiplied
            ? deep === "pq"
              ? (downsampler.pqCodes ??= new Int32Array(65_536).fill(-1))
              : deep === "hlg"
                ? (downsampler.hlgNeutralCodes ??= new Int32Array(65_536).fill(-1))
                : undefined
            : undefined;
        rawPixels = packHalfFloatPixels(
          deepReadBuffer,
          width,
          height,
          props.factor,
          deep,
          true,
          props.packedBuffer,
          premultiplied,
          syncCodes,
        );
      }
    }
  } else {
    const srgbCodes: Int32Array | undefined =
      props.downsampler !== undefined && !props.downsampler.disposed
        ? deep === "pq"
          ? (props.downsampler.srgbPqCodes ??= new Int32Array(256).fill(-1))
          : deep === "hlg"
            ? (props.downsampler.srgbHlgNeutralCodes ??= new Int32Array(256).fill(-1))
            : undefined
        : undefined;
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
              packSrgbBytesToDeep(sdr, deep, props.packedBuffer, srgbCodes),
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
          : packSrgbBytesToDeep(packed8, deep, props.packedBuffer, srgbCodes);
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
      ...(deepReadBuffer === undefined ? {} : { deepReadBuffer }),
    };
  } catch (error) {
    // The queued transfer still settles; nothing awaits it once assembly fails.
    void reading?.catch((): undefined => undefined);
    throw error;
  }
}

function acquireDeepReadBuffer(
  downsampler: IDrawDownsampler,
  length: number,
): Uint16Array {
  downsampler.deepReadBuffers ??= [];
  const pool: Uint16Array[] = downsampler.deepReadBuffers;
  if (downsampler.deepReadLength !== length) {
    pool.splice(0);
    downsampler.deepReadLength = length;
  }
  return pool.pop() ?? new Uint16Array(length);
}

function releaseDeepReadBuffer(
  downsampler: IDrawDownsampler,
  buffer: Uint16Array,
): void {
  if (downsampler.disposed || downsampler.deepReadLength !== buffer.length)
    return;
  (downsampler.deepReadBuffers ??= []).push(buffer);
}
