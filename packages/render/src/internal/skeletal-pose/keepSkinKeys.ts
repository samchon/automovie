import { AutoMovieGeometrySkinKeys } from "@automovie/geometry";

import type { IAutoMovieRenderSkinKeyStore } from "../../scene/mesh/IAutoMovieRenderSkinKeyStore";
import type { ISkinKeyChoice } from "./ISkinKeyChoice";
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
 * A finished choice of keys is kept too, with a digest of every pose that it asked
 * for. The same choice of the same surfaces ends alike, so a motion that was seen
 * before reads its keys alone and judges nothing.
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
  const coder: AutoMovieGeometrySkinKeys.ICoder = AutoMovieGeometrySkinKeys.prepareCoder(
    source,
  );
  const skin: Promise<Uint8Array> = Promise.all([
    store.program,
    digest(AutoMovieGeometrySkinKeys.describe(plain)),
  ]).then(([program, mesh]): Uint8Array => AutoMovieGeometrySkinKeys.describe([program, mesh]));
  skin.catch((): void => undefined);
  /** The digest of each request, which names its surface and its normals. */
  const digests: WeakMap<AutoMovieGeometrySkinKeys.IRequest, Promise<Uint8Array>> = new WeakMap();
  return {
    count,
    solve: async (
      request,
      needed,
    ): Promise<AutoMovieGeometrySkinKeys.ISurface> => {
      const known: AutoMovieGeometrySkinKeys.ISurface | undefined = await find("surface", request);
      if (
        known !== undefined && known.corrected.length === 3 * source.reach.length
      ) {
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
      if (
        known !== undefined && known.shading.length === surface.corrected.length
      )
        return known.shading;
      const shading: Int16Array = await solver().shade(
        request,
        read.has(surface) ? await solver().solve(request, Promise.resolve()) : surface,
      );
      keep("shading", request, { ...EMPTY, shading });
      return shading;
    },
    choices: {
      read: async (choice): Promise<readonly number[] | null> => {
        const body: Uint8Array<ArrayBuffer> | undefined = await load(await nameOf(choice));
        if (body === undefined) return null;
        const [asked, keys]: readonly [number[], number[]] = JSON.parse(new TextDecoder().decode(body.subarray(DIGEST)));
        return same(await digestOf(choice, asked), body) ? keys : null;
      },
      write: (choice, asked, keys): void => {
        void (async (): Promise<void> => {
          const list: Uint8Array = new TextEncoder().encode(JSON.stringify([asked, keys]));
          const body: Uint8Array<ArrayBuffer> = new Uint8Array(DIGEST + list.length);
          body.set(await digestOf(choice, asked));
          body.set(list, DIGEST);
          await save(await nameOf(choice), body);
        })().catch((): void => undefined);
      },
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

  function requestDigest(
    request: AutoMovieGeometrySkinKeys.IRequest,
  ): Promise<Uint8Array> {
    let sum: Promise<Uint8Array> | undefined = digests.get(request);
    if (sum === undefined)
      digests.set(request, (sum = digest(AutoMovieGeometrySkinKeys.describe(request))));
    return sum;
  }

  async function addressOf(
    kind: string,
    request: AutoMovieGeometrySkinKeys.IRequest,
  ): Promise<string> {
    return nameBy([await skin, kind, await requestDigest(request)]);
  }

  async function nameOf(
    { program, tolerance, limits, poses }: ISkinKeyChoice,
  ): Promise<string> {
    return nameBy([
      await skin,
      "choice",
      program,
      tolerance,
      limits ?? null,
      poses,
    ]);
  }

  /** The digest of the poses that a choice asked for. */
  async function digestOf(
    { requestOf }: ISkinKeyChoice,
    asked: readonly number[],
  ): Promise<Uint8Array> {
    return digest(
      AutoMovieGeometrySkinKeys.describe(
        await Promise.all(asked.map((pose: number): Promise<Uint8Array> => requestDigest(requestOf(pose)))),
      ),
    );
  }

  async function find(
    kind: string,
    request: AutoMovieGeometrySkinKeys.IRequest,
  ): Promise<AutoMovieGeometrySkinKeys.ISurface | undefined> {
    try {
      const body: Uint8Array<ArrayBuffer> | undefined = await load(
        await addressOf(kind, request),
      );
      return body === undefined ? undefined : coder.decode(body);
    } catch {
      return undefined;
    }
  }

  /** Read a whole entry, undefined where none is. */
  async function load(
    address: string,
  ): Promise<Uint8Array<ArrayBuffer> | undefined> {
    try {
      const bytes: Uint8Array<ArrayBuffer> | null = await store.read(address);
      if (bytes === null) return undefined;
      const body: Uint8Array<ArrayBuffer> = bytes.subarray(DIGEST);
      return same(await digest(body), bytes) ? body : undefined;
    } catch {
      return undefined;
    }
  }

  async function save(
    address: string,
    body: Uint8Array<ArrayBuffer>,
  ): Promise<void> {
    const bytes: Uint8Array<ArrayBuffer> = new Uint8Array(DIGEST + body.length);
    bytes.set(await digest(body));
    bytes.set(body, DIGEST);
    await store.write(address, bytes);
  }

  /** Store a key while the motion goes on. */
  function keep(
    kind: string,
    request: AutoMovieGeometrySkinKeys.IRequest,
    surface: AutoMovieGeometrySkinKeys.ISurface,
  ): void {
    const body: Uint8Array<ArrayBuffer> = coder.encode(surface);
    void (async (): Promise<void> => save(await addressOf(kind, request), body))().catch(
      (): void => undefined,
    );
  }
}

async function digest(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
}

async function nameBy(parts: readonly unknown[]): Promise<string> {
  return Array.from(await digest(AutoMovieGeometrySkinKeys.describe(parts)), (
    byte: number,
  ): string =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

/** Whether bytes begin with a digest. */
function same(sum: Uint8Array, bytes: Uint8Array): boolean {
  return bytes.length >= DIGEST &&
    sum.every((
    byte: number,
    i: number,
  ): boolean => byte === bytes[i]);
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
