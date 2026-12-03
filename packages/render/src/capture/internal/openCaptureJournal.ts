import { AutoMovieEnginePicture } from "@automovie/engine";
import type {
  IAutoMovieCaptureCell,
  IAutoMovieCaptureCellRecord,
  IAutoMovieCaptureFolder,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieRasterImage,
  IAutoMovieRunCaptureProps,
} from "@automovie/interface";

import { AutoMovieRenderPicture } from "../../picture/AutoMovieRenderPicture";

/*
 * The resume journal of one capture: an entry `<cell>.resume.json` per drawn
 * still, and the proof that lets a later run of the same capture reuse it.
 *
 * The capture identity digests everything that decides a still's pixels and
 * row: the plan with its subject, request, times, cells and layout, the
 * revision, the match mode, the record section and the host's source digest.
 * An entry carries that identity, the still's complete row and its cell's
 * diagnostics packet, sealed by a digest of the entry's own JSON.
 *
 * The storage port has no rename, so the seal is what makes an entry atomic:
 * the still is written before its entry, a write torn by a kill fails the
 * seal, and a still torn while being redrawn no longer hashes to the SHA-256
 * an older entry records. Either way the cell is drawn again. JSON written by
 * `JSON.stringify` parses back to values that stringify to the same text, so
 * the seal and the reused row repeat the original bytes exactly.
 *
 * JSON spells `Infinity` and `-Infinity` as `null` and `-0` as `0`, and the
 * reduced audit reads the packets before any JSON: a witness ranked
 * `Infinity` is the worst of its episode, and one read back as `null` ranks
 * below all. So the entry lists every such number beside the JSON, as its
 * path and spelling, and a reused entry is restored to the values the draw
 * gave.
 */
export function openCaptureJournal(
  props: IAutoMovieRunCaptureProps,
  resume: IAutoMovieRunCaptureProps.IResume,
): openCaptureJournal.IJournal {
  const { folder } = props;
  const identity: string = digestText(
    JSON.stringify([
      VERSION,
      props.plan,
      props.revision,
      props.match,
      props.section ?? null,
      resume.source,
    ]),
  );
  return {
    names: props.plan.cells.map(entryName),
    reuse: async (
      cell: IAutoMovieCaptureCell,
    ): Promise<openCaptureJournal.IReused | null> => {
      if (!resume.reuse) return null;
      const reused: openCaptureJournal.IReused | null = await prove(
        folder,
        cell,
        identity,
      );
      if (reused !== null) resume.reused?.(cell);
      return reused;
    },
    record: async (
      cell: IAutoMovieCaptureCell,
      row: openCaptureJournal.DrawnRow,
      diagnostics: IAutoMovieInspectionDiagnostics | undefined,
    ): Promise<void> => {
      const content: IContent = {
        row,
        ...(diagnostics === undefined ? {} : { diagnostics }),
      };
      const entry: IEntry = {
        identity,
        content,
        numbers: spellNumbers(content),
      };
      // Write the same serialized entry the seal covers.
      const payload: string = JSON.stringify(entry);
      const seal: string = digestText(payload);
      await folder.write(
        entryName(cell),
        `{"seal":${JSON.stringify(seal)},"entry":${payload}}`,
      );
    },
    clear: async (): Promise<void> => {
      for (const cell of props.plan.cells) await folder.remove(entryName(cell));
    },
  };
}

export namespace openCaptureJournal {
  /* What a run does with its journal. */
  export interface IJournal {
    /* Every entry name, claimed with the stills. */
    names: string[];

    /* The cell's proven still, or null when it must be drawn. */
    reuse(cell: IAutoMovieCaptureCell): Promise<IReused | null>;

    /* Journal a still just written. */
    record(
      cell: IAutoMovieCaptureCell,
      row: DrawnRow,
      diagnostics: IAutoMovieInspectionDiagnostics | undefined,
    ): Promise<void>;

    /* Remove every entry before the complete record. */
    clear(): Promise<void>;
  }

  /* A reused still: its bytes, decoded pixels, row and diagnostics. */
  export interface IReused {
    bytes: Uint8Array;
    picture: IAutoMovieRasterImage;
    row: DrawnRow;
    diagnostics: IAutoMovieInspectionDiagnostics | undefined;
  }

  /* The row of a drawn still. */
  export type DrawnRow = IAutoMovieCaptureCellRecord.ICellMetadata &
    IAutoMovieCaptureCellRecord.IDrawn;
}

/* The journal format; a change makes every older entry foreign. */
const VERSION: string = "automovie-capture-resume-1";

/* An entry: the capture it belongs to, and the still's row and diagnostics. */
interface IEntry {
  identity: string;
  content: IContent;
  numbers: NumberSpelling[];
}

/* What a reused still restores. */
interface IContent {
  row: openCaptureJournal.DrawnRow;
  diagnostics?: IAutoMovieInspectionDiagnostics;
}

/*
 * A number of the content JSON cannot spell: the keys and indices leading to
 * it, and `Infinity`, `-Infinity` or `-0`, which `Number` reads back.
 */
type NumberSpelling = [path: (string | number)[], spelling: string];

/* An entry as written, sealed by the digest of its content's JSON. */
interface ISealedEntry {
  seal: string;
  entry: IEntry;
}

/*
 * Reuse the cell's still only when its entry is sealed, names this capture,
 * index and still, and the still's bytes hash to the recorded SHA-256.
 *
 * A still that cannot be proven is drawn again: an entry or still the folder
 * cannot read, text that is not JSON or not a sealed entry, and an entry whose
 * seal fails. Only those are taken as unproven; any other error propagates.
 * Once the seal holds, the entry is the journal's own writing, so its content
 * is read as written.
 */
async function prove(
  folder: IAutoMovieCaptureFolder,
  cell: IAutoMovieCaptureCell,
  identity: string,
): Promise<openCaptureJournal.IReused | null> {
  const file: string = `${cell.name}.png`;
  const text: Uint8Array | null = await readStored(folder, entryName(cell));
  if (text === null) return null;
  const sealed: ISealedEntry | null = decodeSealed(
    new TextDecoder().decode(text),
  );
  if (sealed === null) return null;
  const { entry } = sealed;
  if (sealed.seal !== digestText(JSON.stringify(entry))) return null;
  const content: IContent = restoreNumbers(entry.content, entry.numbers);
  const row: openCaptureJournal.DrawnRow = content.row;
  if (
    entry.identity !== identity ||
    row.index !== cell.index ||
    row.name !== cell.name ||
    row.file !== file
  )
    return null;
  const bytes: Uint8Array | null = await readStored(folder, file);
  if (
    bytes === null ||
    AutoMovieEnginePicture.digestAutoMovieBytes(bytes).slice(
      "sha256:".length,
    ) !== row.fileSha256
  )
    return null;
  return {
    bytes,
    picture: await AutoMovieRenderPicture.decodeRasterPng(bytes),
    row,
    diagnostics: content.diagnostics,
  };
}

/*
 * A journal file's bytes, or null when the folder cannot read them. The
 * folder port rejects a missing file and a storage failure alike, and either
 * leaves the still unproven; a storage that fails for good is reported by the
 * redraw's own write.
 */
async function readStored(
  folder: IAutoMovieCaptureFolder,
  name: string,
): Promise<Uint8Array | null> {
  try {
    return await folder.read(name);
  } catch {
    return null;
  }
}

/*
 * A sealed entry decoded from its text, or null when the text is not JSON or
 * not an object with a string seal and an object entry. Only the parser's
 * `SyntaxError` is taken as null.
 */
function decodeSealed(text: string): ISealedEntry | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text) as unknown;
  } catch (error) {
    if (error instanceof SyntaxError) return null;
    throw error;
  }
  if (parsed === null || typeof parsed !== "object") return null;
  const { seal, entry }: Partial<Record<keyof ISealedEntry, unknown>> = parsed;
  return typeof seal === "string" && entry !== null && typeof entry === "object"
    ? (parsed as ISealedEntry)
    : null;
}

/*
 * The numbers of the content JSON would spell as another value. This spells
 * them, it does not refuse them: `Infinity` keeps its IEEE meaning through
 * the journal. The walk follows what `JSON.stringify` writes, an array's
 * items and an object's own members.
 */
function spellNumbers(content: IContent): NumberSpelling[] {
  const spelled: NumberSpelling[] = [];
  function visit(value: unknown, at: (string | number)[]): void {
    if (typeof value === "number") {
      if (Object.is(value, -0)) spelled.push([at, "-0"]);
      else if (value === Infinity || value === -Infinity)
        spelled.push([at, String(value)]);
    } else if (Array.isArray(value))
      value.forEach((item: unknown, index: number): void =>
        visit(item, [...at, index]),
      );
    else if (value !== null && typeof value === "object")
      for (const [key, item] of Object.entries(value))
        visit(item, [...at, key]);
  }
  visit(content, []);
  return spelled;
}

/* Put each spelled number back where JSON left `null` or `0`. */
function restoreNumbers(
  content: IContent,
  numbers: readonly NumberSpelling[],
): IContent {
  for (const [at, spelling] of numbers) {
    const parent: object = at
      .slice(0, -1)
      .reduce(
        (node: object, key: string | number): object => Reflect.get(node, key),
        content,
      );
    Reflect.set(parent, at.at(-1)!, Number(spelling));
  }
  return content;
}

function entryName(cell: IAutoMovieCaptureCell): string {
  return `${cell.name}.resume.json`;
}

function digestText(text: string): string {
  return AutoMovieEnginePicture.digestAutoMovieBytes(
    new TextEncoder().encode(text),
  );
}
