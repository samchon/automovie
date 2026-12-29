import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieFontSource,
} from "@automovie/interface";

import { fontSourceFinding } from "./fontSourceFinding";

/**
 * Give fonts of a shot to the text engine of the browser, each under a family
 * name of its own, for as long as the shot is mounted.
 *
 * A host without a text engine gets no family. A font that the browser does not
 * take has a finding and no family.
 *
 * @param props.ids The fonts to load, by source id.
 * @param props.files Bytes of the decoded fonts by source id.
 * @param props.sources The shot's font list, which the findings address.
 * @param props.owned Receives what takes each font from the browser again.
 */
export async function loadBrowserFonts(props: {
  ids: ReadonlySet<string>;
  files: ReadonlyMap<string, Uint8Array>;
  sources: readonly IAutoMovieFontSource[];
  owned: { dispose(): void }[];
  load?: (family: string, bytes: Uint8Array) => Promise<{ dispose(): void }>;
}): Promise<{
  families: Map<string, string>;
  errors: IAutoMovieConstraintError[];
}> {
  const families: Map<string, string> = new Map();
  const errors: IAutoMovieConstraintError[] = [];
  // A page keeps its fonts in its document, and a worker in its global scope.
  const { fonts: held }: Partial<FontFaceSource> =
    typeof document === "undefined"
      ? (globalThis as Partial<FontFaceSource>)
      : document;
  if (!props.load && (held === undefined || typeof FontFace === "undefined"))
    return { families, errors };
  const load = props.load ?? (async (family: string, bytes: Uint8Array) => {
    const face: FontFace = new FontFace(family, Uint8Array.from(bytes));
    await face.load();
    held!.add(face);
    return { dispose: (): void => void held!.delete(face) };
  });
  let sourceIndex: Map<string, number> | undefined;
  function indexOfSource(id: string): number {
    if (sourceIndex === undefined) {
      sourceIndex = new Map();
      for (let i: number = 0; i < props.sources.length; ++i) {
        const sourceId: string = props.sources[i]!.id;
        if (!sourceIndex.has(sourceId)) sourceIndex.set(sourceId, i);
      }
    }
    return sourceIndex.get(id) ?? -1;
  }
  // The text engine may finish in any order. Publish in request order.
  const loaded = await Promise.all([...props.ids].map(async (id: string, order: number) => {
    const bytes = props.files.get(id);
    if (bytes === undefined) return null;
    const digest: string = AutoMovieGeometryPicture.digestAutoMovieBytes(bytes).slice(7, 23);
    const family: string = `automovie-shot-font-${order}-${digest}`;
    try {
      return { id, family, face: await load(family, bytes) };
    } catch (error) {
      const index: number = indexOfSource(id);
      return fontSourceFinding(
        `$input.shot.fonts[${index}]`,
        id,
        "A font file that the browser can set text with.",
        `The browser does not take the font "${id}": ${error instanceof Error ? error.message : String(error)}`,
        "Use a font file that keeps to the format.",
      );
    }
  }));
  for (const item of loaded) {
    if (!item) continue;
    if ("face" in item) {
      props.owned.push(item.face);
      families.set(item.id, item.family);
    } else errors.push(item);
  }
  return { families, errors };
}
