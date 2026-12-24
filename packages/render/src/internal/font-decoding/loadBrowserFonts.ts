import type {
  IAutoMovieConstraintError,
  IAutoMovieFontSource,
} from "@automovie/interface";

import { fontSourceFinding } from "./fontSourceFinding";

/** Number of the last family, so that two shots never share a name. */
let count: number = 0;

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
  if (held === undefined || typeof FontFace === "undefined")
    return { families, errors };
  await Promise.all(
    [...props.ids].map(async (id: string): Promise<void> => {
      const bytes: Uint8Array | undefined = props.files.get(id);
      if (bytes === undefined) return;
      const family: string = `automovie-shot-font-${++count}`;
      try {
        const face: FontFace = new FontFace(family, Uint8Array.from(bytes));
        await face.load();
        props.owned.push({ dispose: (): void => void held.delete(face) });
        held.add(face);
        families.set(id, family);
      } catch (error) {
        const index: number = props.sources.findIndex(
          (source: IAutoMovieFontSource): boolean => source.id === id,
        );
        errors.push(
          fontSourceFinding(
            `$input.shot.fonts[${index}]`,
            id,
            "A font file that the browser can set text with.",
            `The browser does not take the font "${id}": ${error instanceof Error ? error.message : String(error)}`,
            "Use a font file that keeps to the format.",
          ),
        );
      }
    }),
  );
  return { families, errors };
}
