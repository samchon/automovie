import type { IPhotoDetectorSpec } from "../../../photo/runtime/structures/IPhotoDetectorSpec";
import type { IPhotoModelSet } from "../../../photo/runtime/structures/IPhotoModelSet";

/**
 * Check a parsed set of detectors, such as one read from a JSON file.
 *
 * Paths stay below the models root: a folder, file name or module with a
 * `..` step, a backslash, a scheme or a leading slash is refused.
 *
 * @param value The parsed document.
 * @returns The same value as a set.
 * @throws {Error} Naming the first place that is no part of a set.
 */
export function readPhotoModelSet(value: unknown): IPhotoModelSet {
  const set: Fields = record(value, "The set");
  if (!Array.isArray(set.detectors)) refuse("detectors", "a list");
  if (set.notice !== undefined) text(set.notice, "notice");
  const seen: Set<string> = new Set();
  const detectors: IPhotoDetectorSpec[] = (set.detectors as unknown[]).map(
    (entry: unknown, i: number): IPhotoDetectorSpec => {
      const at: string = `detectors[${i}]`;
      const spec: Fields = record(entry, at);
      const id: string = text(spec.id, `${at}.id`);
      if (seen.has(id)) refuse(`${at}.id`, "a name no other detector has");
      seen.add(id);
      relative(spec.engine, `${at}.engine`);
      if (spec.reads !== "photo" && spec.reads !== "region")
        refuse(`${at}.reads`, '"photo" or "region"');
      if (spec.pixels !== undefined) whole(spec.pixels, 1, `${at}.pixels`);
      if (spec.options !== undefined) record(spec.options, `${at}.options`);
      if (spec.points !== undefined)
        for (const [name, index] of Object.entries(record(spec.points, `${at}.points`)))
          whole(index, 0, `${at}.points.${name}`);
      for (const [role, graph] of Object.entries(record(spec.graphs, `${at}.graphs`)))
        checkGraph(graph, `${at}.graphs.${role}`);
      return entry as IPhotoDetectorSpec;
    },
  );
  return { ...(value as IPhotoModelSet), detectors };
}

type Fields = Record<string, unknown>;

function checkGraph(value: unknown, at: string): void {
  const graph: Fields = record(value, at);
  relative(graph.folder, `${at}.folder`);
  if (graph.source !== undefined) text(graph.source, `${at}.source`);
  if (!Array.isArray(graph.files) || graph.files.length === 0)
    refuse(`${at}.files`, "a list with a file");
  const names: Set<string> = new Set();
  for (const [i, entry] of (graph.files as unknown[]).entries()) {
    const file: Fields = record(entry, `${at}.files[${i}]`);
    const name: string = relative(file.name, `${at}.files[${i}].name`);
    if (names.has(name)) refuse(`${at}.files[${i}].name`, "a name no other file has");
    names.add(name);
    whole(file.bytes, 0, `${at}.files[${i}].bytes`);
    if (typeof file.sha256 !== "string" || !/^[0-9a-f]{64}$/u.test(file.sha256))
      refuse(`${at}.files[${i}].sha256`, "64 lowercase hexadecimal digits");
  }
}

function record(value: unknown, at: string): Fields {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    refuse(at, "an object");
  return value as Fields;
}

function text(value: unknown, at: string): string {
  if (typeof value !== "string" || value === "") refuse(at, "a text");
  return value as string;
}

function relative(value: unknown, at: string): string {
  const path: string = text(value, at);
  if (/[\\:?#]/u.test(path) || path.split("/").some((step: string): boolean => /^\.{0,2}$/u.test(step)))
    refuse(at, "a path below the models root");
  return path;
}

function whole(value: unknown, minimum: number, at: string): void {
  if (!Number.isSafeInteger(value) || (value as number) < minimum)
    refuse(at, `a whole number of at least ${minimum}`);
}

function refuse(at: string, expected: string): never {
  throw new Error(`The photo model set needs ${expected} at ${at}`);
}
