import { AutoMovieIngestFootage } from "@automovie/exchange";
import type { IAutoMovieSurfaceGraphicLayerFootage } from "@automovie/interface";
import * as THREE from "three";

import { assignTextureColorSpace } from "../material-textures/assignTextureColorSpace";

const DEFAULT_MAX_PIXELS: number = 4096 * 4096;
const DEFAULT_MAX_HEADER_BYTES: number = 65_536;
const DEFAULT_MAX_FRAMES: number = 36_000;
const MAX_SEQUENCE_CACHE_ENTRIES: number = 8;

/**
 * Built-in moving-footage byte loader and `@automovie/exchange` Netpbm P6
 * decoder for surface graphic playback (#8801).
 *
 * Fetches raw bytes lazily on visible demand from the production draw or
 * inspector server's same-origin `/__automovie/footage?asset=...` route (or an
 * injected reader), indexes multi-frame P6 streams once with zero pixel reads,
 * and decodes only requested visible frames into top-down RGBA8 `DataTexture`s.
 */
export function createFootageFrameSource(
  readAsset?: (asset: string) => Promise<Uint8Array | null>,
): createFootageFrameSource.IHandle {
  const streams: Map<string, AutoMovieIngestFootage.IStream | null> = new Map();
  const sequenceFrames: Map<string, AutoMovieIngestFootage.IFrame | null> =
    new Map();
  const pinnedSequenceAssets: Set<string> = new Set();
  const inflight: Map<string, Promise<boolean>> = new Map();
  let inReadyPass: boolean = false;
  let disposed: boolean = false;

  async function fetchAssetBytes(asset: string): Promise<Uint8Array | null> {
    if (readAsset !== undefined) {
      try {
        return await readAsset(asset);
      } catch {
        return null;
      }
    }
    if (typeof globalThis.fetch !== "function") return null;
    try {
      const response: Response = await globalThis.fetch(
        `/__automovie/footage?asset=${encodeURIComponent(asset)}`,
      );
      if (!response.ok) return null;
      return new Uint8Array(await response.arrayBuffer());
    } catch {
      return null;
    }
  }

  function trimSequenceCache(): void {
    if (sequenceFrames.size <= MAX_SEQUENCE_CACHE_ENTRIES) return;
    for (const candidate of sequenceFrames.keys()) {
      if (sequenceFrames.size <= MAX_SEQUENCE_CACHE_ENTRIES) break;
      if (pinnedSequenceAssets.has(candidate)) continue;
      sequenceFrames.delete(candidate);
    }
  }

  function storeSequenceFrame(
    asset: string,
    frame: AutoMovieIngestFootage.IFrame | null,
  ): void {
    if (sequenceFrames.has(asset)) sequenceFrames.delete(asset);
    sequenceFrames.set(asset, frame);
    if (!inReadyPass) trimSequenceCache();
  }

  function toDataTexture(frame: AutoMovieIngestFootage.IFrame): THREE.DataTexture {
    const texture: THREE.DataTexture = new THREE.DataTexture(
      frame.rgba8,
      frame.width,
      frame.height,
      THREE.RGBAFormat,
    );
    assignTextureColorSpace(
      texture,
      frame.transfer === "linear"
        ? THREE.LinearSRGBColorSpace
        : THREE.SRGBColorSpace,
    );
    texture.flipY = false;
    texture.needsUpdate = true;
    return texture;
  }

  return {
    beginReadyPass(): void {
      inReadyPass = true;
      pinnedSequenceAssets.clear();
    },
    endReadyPass(): void {
      inReadyPass = false;
      trimSequenceCache();
    },
    async ready(
      source: IAutoMovieSurfaceGraphicLayerFootage["source"],
      frameIndex: number,
    ): Promise<boolean> {
      if (disposed) return false;
      if (source.type === "decoded") {
        const asset: string = source.asset;
        if (streams.has(asset)) return false;
        const key: string = `decoded:${asset}`;
        let pending: Promise<boolean> | undefined = inflight.get(key);
        if (pending === undefined) {
          pending = (async (): Promise<boolean> => {
            const bytes: Uint8Array | null = await fetchAssetBytes(asset);
            if (disposed) return false;
            if (bytes === null) {
              streams.set(asset, null);
              return false;
            }
            try {
              const stream: AutoMovieIngestFootage.IStream =
                AutoMovieIngestFootage.openPpm(bytes, {
                  maxPixels: DEFAULT_MAX_PIXELS,
                  maxHeaderBytes: DEFAULT_MAX_HEADER_BYTES,
                  maxFrames: DEFAULT_MAX_FRAMES,
                  transfer: "srgb",
                });
              streams.set(asset, stream);
              return true;
            } catch {
              streams.set(asset, null);
              return false;
            }
          })().finally((): void => {
            inflight.delete(key);
          });
          inflight.set(key, pending);
        }
        return pending;
      }

      if (
        !Number.isInteger(frameIndex) ||
        frameIndex < 0 ||
        frameIndex >= source.frames.length
      ) {
        return false;
      }
      const frameAsset: string = source.frames[frameIndex]!;
      pinnedSequenceAssets.add(frameAsset);
      if (sequenceFrames.has(frameAsset)) {
        const hit: AutoMovieIngestFootage.IFrame | null =
          sequenceFrames.get(frameAsset) ?? null;
        storeSequenceFrame(frameAsset, hit);
        return false;
      }
      const key: string = `sequence:${frameAsset}`;
      let pending: Promise<boolean> | undefined = inflight.get(key);
      if (pending === undefined) {
        pending = (async (): Promise<boolean> => {
          const bytes: Uint8Array | null = await fetchAssetBytes(frameAsset);
          if (disposed) return false;
          if (bytes === null) {
            storeSequenceFrame(frameAsset, null);
            return false;
          }
          try {
            const frame: AutoMovieIngestFootage.IFrame =
              AutoMovieIngestFootage.decodePpmFrame(bytes, {
                maxPixels: DEFAULT_MAX_PIXELS,
                maxHeaderBytes: DEFAULT_MAX_HEADER_BYTES,
                transfer: "srgb",
              });
            storeSequenceFrame(frameAsset, frame);
            return true;
          } catch {
            storeSequenceFrame(frameAsset, null);
            return false;
          }
        })().finally((): void => {
          inflight.delete(key);
        });
        inflight.set(key, pending);
      }
      return pending;
    },
    totalFrames(
      source: IAutoMovieSurfaceGraphicLayerFootage["source"],
    ): number | undefined {
      if (source.type === "sequence") return source.frames.length;
      return streams.get(source.asset)?.frameCount;
    },
    decodeFrame(
      source: IAutoMovieSurfaceGraphicLayerFootage["source"],
      frameIndex: number,
    ): THREE.Texture | null {
      if (disposed) return null;
      if (source.type === "decoded") {
        const stream: AutoMovieIngestFootage.IStream | null | undefined =
          streams.get(source.asset);
        if (stream === null || stream === undefined) return null;
        const frame: AutoMovieIngestFootage.IFrame | null =
          stream.decodeFrame(frameIndex);
        return frame === null ? null : toDataTexture(frame);
      }
      if (
        !Number.isInteger(frameIndex) ||
        frameIndex < 0 ||
        frameIndex >= source.frames.length
      ) {
        return null;
      }
      const frame: AutoMovieIngestFootage.IFrame | null | undefined =
        sequenceFrames.get(source.frames[frameIndex]!);
      return frame === null || frame === undefined ? null : toDataTexture(frame);
    },
    dispose(): void {
      if (disposed) return;
      disposed = true;
      streams.clear();
      sequenceFrames.clear();
      pinnedSequenceAssets.clear();
      inflight.clear();
      inReadyPass = false;
    },
  };
}

export namespace createFootageFrameSource {
  /** Prepared moving-footage byte + Exchange decoder handle. */
  export interface IHandle {
    beginReadyPass(): void;
    endReadyPass(): void;
    ready(
      source: IAutoMovieSurfaceGraphicLayerFootage["source"],
      frameIndex: number,
    ): Promise<boolean>;
    totalFrames(
      source: IAutoMovieSurfaceGraphicLayerFootage["source"],
    ): number | undefined;
    decodeFrame(
      source: IAutoMovieSurfaceGraphicLayerFootage["source"],
      frameIndex: number,
    ): THREE.Texture | null;
    dispose(): void;
  }
}
