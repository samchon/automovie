import { AutoMovieGeometrySkinKeys } from "@automovie/geometry";

import type { IAutoMovieRenderSkinKeyStore } from "../../scene/mesh/IAutoMovieRenderSkinKeyStore";
import type { ISkinKeyLanes } from "./ISkinKeyLanes";

/**
 * Read a skin's keys from a store, and solve and keep the ones it lacks.
 *
 * A key's address is a digest of the solver's program, the skin and the pose,
 * which decide it alone. So an edited motion solves only the poses that changed,
 * and a motion that was half prepared keeps that half. Each stored key follows
 * its own digest, so a damaged one is solved again. A store that fails costs time
 * and no result.
 *
 * @param open Start the threads, once a key is missing.
 */
export function keepSkinKeys(
  source: AutoMovieGeometrySkinKeys.ISource,
  open: () => ISkinKeyLanes,
  count: number,
  store: IAutoMovieRenderSkinKeyStore,
): ISkinKeyLanes {
  let lanes: ISkinKeyLanes | undefined;
  let tell: () => void = (): void => undefined;
  const opened: Promise<void> = new Promise((resolve): void => {
    tell = resolve;
  });
  /** Surfaces that came from the store, without what their shading reads. */
  const read: WeakSet<AutoMovieGeometrySkinKeys.ISurface> = new WeakSet();
  const { index: _index, portable: _portable, ...plain } = source;
  const skin: Promise<Uint8Array> = Promise.all([
    store.program,
    digest(AutoMovieGeometrySkinKeys.describe(plain)),
  ]).then(([program, mesh]): Uint8Array => AutoMovieGeometrySkinKeys.describe([program, mesh]));
  skin.catch((): void => undefined);
  return {
    count,
    solve: async (request, needed): Promise<AutoMovieGeometrySkinKeys.ISurface> => {
      const known: AutoMovieGeometrySkinKeys.ISurface | undefined = await find("surface", request);
      if (known !== undefined && known.corrected.length === 3 * source.reach.length) {
        read.add(known);
        return known;
      }
      // A pose that nothing needs in the end starts no thread.
      if (lanes === undefined) await Promise.race([needed, opened]);
      const surface: AutoMovieGeometrySkinKeys.ISurface = await solver().solve(request, needed);
      keep("surface", request, surface);
      return surface;
    },
    shade: async (request, surface): Promise<Int16Array> => {
      const known: AutoMovieGeometrySkinKeys.ISurface | undefined = await find("shading", request);
      if (known !== undefined && known.shading.length === surface.corrected.length) return known.shading;
      const shading: Int16Array = await solver().shade(
        request,
        read.has(surface) ? await solver().solve(request, Promise.resolve()) : surface,
      );
      keep("shading", request, { ...EMPTY, shading });
      return shading;
    },
    close: (): void => lanes?.close(),
  };

  function solver(): ISkinKeyLanes {
    if (lanes === undefined) {
      lanes = open();
      tell();
    }
    return lanes;
  }

  async function addressOf(kind: string, request: AutoMovieGeometrySkinKeys.IRequest): Promise<string> {
    return Array.from(
      await digest(AutoMovieGeometrySkinKeys.describe([await skin, kind, request])),
      (byte: number): string => byte.toString(16).padStart(2, "0"),
    ).join("");
  }

  async function find(
    kind: string,
    request: AutoMovieGeometrySkinKeys.IRequest,
  ): Promise<AutoMovieGeometrySkinKeys.ISurface | undefined> {
    try {
      const bytes: Uint8Array<ArrayBuffer> | null = await store.read(await addressOf(kind, request));
      if (bytes === null) return undefined;
      const body: Uint8Array<ArrayBuffer> = bytes.subarray(DIGEST);
      const sum: Uint8Array = await digest(body);
      return sum.every((byte: number, i: number): boolean => byte === bytes[i])
        ? AutoMovieGeometrySkinKeys.decode(body)
        : undefined;
    } catch {
      return undefined;
    }
  }

  /** Store a key while the motion goes on. */
  function keep(
    kind: string,
    request: AutoMovieGeometrySkinKeys.IRequest,
    surface: AutoMovieGeometrySkinKeys.ISurface,
  ): void {
    const body: Uint8Array<ArrayBuffer> = AutoMovieGeometrySkinKeys.encode(surface);
    void (async (): Promise<void> => {
      const bytes: Uint8Array<ArrayBuffer> = new Uint8Array(DIGEST + body.length);
      bytes.set(await digest(body));
      bytes.set(body, DIGEST);
      await store.write(await addressOf(kind, request), bytes);
    })().catch((): void => undefined);
  }
}

async function digest(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
}

/** Bytes of a digest. */
const DIGEST: number = 32;

/** What an entry of normals leaves out. */
const EMPTY: AutoMovieGeometrySkinKeys.ISurface = {
  corrected: new Int16Array(0),
  unit: 0,
  shading: new Int16Array(0),
  offsets: null,
  vertices: new Int32Array(0),
  shifts: new Float64Array(0),
  shaded: new Int32Array(0),
  turns: new Float32Array(0),
};
