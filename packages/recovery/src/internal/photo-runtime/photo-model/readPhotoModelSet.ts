import type { IPhotoDetectorSpec } from "../../../photo/runtime/structures/IPhotoDetectorSpec";
import type { IPhotoModelSet } from "../../../photo/runtime/structures/IPhotoModelSet";
import type { IPhotoSegmenterSpec } from "../../../photo/runtime/structures/IPhotoSegmenterSpec";

/**
 * Check a parsed set of models, such as one read from a JSON file.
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
  const found: Set<string> = new Set();
  const detectors: IPhotoDetectorSpec[] = (set.detectors as unknown[]).map(
    (entry: unknown, i: number): IPhotoDetectorSpec => {
      const at: string = `detectors[${i}]`;
      const spec: Fields = checkModel(entry, at, found);
      if (spec.reads !== "photo" && spec.reads !== "region")
        refuse(`${at}.reads`, '"photo" or "region"');
      if (spec.pixels !== undefined) whole(spec.pixels, 1, `${at}.pixels`);
      if (spec.points !== undefined)
        for (
          const [name, index] of
          Object.entries(record(spec.points, `${at}.points`))
        )
          whole(index, 0, `${at}.points.${name}`);
      return entry as IPhotoDetectorSpec;
    },
  );
  if (set.segmenters === undefined)
    return { ...(value as IPhotoModelSet), detectors };

  if (!Array.isArray(set.segmenters)) refuse("segmenters", "a list");
  const segmenting: Set<string> = new Set();
  const segmenters: IPhotoSegmenterSpec[] = (set.segmenters as unknown[]).map(
    (entry: unknown, i: number): IPhotoSegmenterSpec => {
      const at: string = `segmenters[${i}]`;
      const spec: Fields = checkModel(entry, at, segmenting);
      if (spec.notice !== undefined) text(spec.notice, `${at}.notice`);
      if (!Array.isArray(spec.classes) || spec.classes.length === 0)
        refuse(`${at}.classes`, "a list with a name");
      const names: Set<string> = new Set();
      for (const [k, name] of (spec.classes as unknown[]).entries()) {
        const known: string = text(name, `${at}.classes[${k}]`);
        if (names.has(known))
          refuse(`${at}.classes[${k}]`, "a name no other class has");
        names.add(known);
      }
      return entry as IPhotoSegmenterSpec;
    },
  );
  return { ...(value as IPhotoModelSet), detectors, segmenters };
}

type Fields = Record<string, unknown>;

/** Check what a detector and a segmenter have in common. */
function checkModel(value: unknown, at: string, seen: Set<string>): Fields {
  const spec: Fields = record(value, at);
  const id: string = text(spec.id, `${at}.id`);
  if (seen.has(id)) refuse(`${at}.id`, "a name no other entry has");
  seen.add(id);
  relative(spec.engine, `${at}.engine`);
  if (spec.options !== undefined) record(spec.options, `${at}.options`);
  for (
    const [role, graph] of
    Object.entries(record(spec.graphs, `${at}.graphs`))
  )
    checkGraph(graph, `${at}.graphs.${role}`);
  return spec;
}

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
    if (names.has(name))
      refuse(`${at}.files[${i}].name`, "a name no other file has");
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
  if (
    /[\\:?#]/u.test(path) ||
    path.split("/").some((step: string): boolean => /^\.{0,2}$/u.test(step))
  )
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
