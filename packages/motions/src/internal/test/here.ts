import type { IAutoMovieCompilerLocation } from "@automovie/interface";

/** The module, line and column of a frame, as V8 writes it or with the `@` of other engines. */
const PLACE: RegExp = /(?:\(|at |@)([^()]+):(\d+):(\d+)\)?\s*$/;

/** The source map beside each module that called, or `null` where it has none. */
const MAPS: Map<string, IMap | null> = new Map();

/**
 * The source position of the call, so an error of a case or a test names the line
 * that declared it.
 *
 * A suite of Node.js runs from a bundle, so the position is read through the
 * bundle's map there. A page has the position in its own module instead.
 *
 * @returns The caller's file below the repository root, its line and column, or `undefined` where
 *   the engine names no caller.
 */
export function here(): IAutoMovieCompilerLocation | undefined {
  // The first frame is this function and the second is its caller, in every engine.
  const match: RegExpExecArray | undefined = (new Error().stack ?? "")
    .split("\n")
    .map((frame) => PLACE.exec(frame))
    .filter((place) => place !== null)[1];
  if (match === undefined) return undefined;
  const line: number = Number(match[2]);
  const column: number = Number(match[3]);
  const address: string = match[1]!.replace(/\?.*$/, "");
  const host: IHost | null = hostOf();
  if (host === null) return { file: belowRoot(address), line, column };
  const module: string = address.startsWith("file:") ? host.url.fileURLToPath(address) : address;
  const entry: Partial<IEntry> | undefined = sourceMap(host, module)?.findEntry(line - 1, column - 1);
  return entry?.originalSource === undefined
    ? { file: belowRoot(module), line, column }
    : {
        file: belowRoot(host.url.fileURLToPath(new URL(entry.originalSource, host.url.pathToFileURL(module)))),
        line: entry.originalLine! + 1,
        column: entry.originalColumn! + 1,
      };
}

function sourceMap(host: IHost, module: string): IMap | null {
  const known: IMap | null | undefined = MAPS.get(module);
  if (known !== undefined) return known;
  const file: string = `${module}.map`;
  const map: IMap | null = host.fs.existsSync(file)
    ? new host.module.SourceMap(JSON.parse(host.fs.readFileSync(file, "utf8")))
    : null;
  MAPS.set(module, map);
  return map;
}

/** The modules of Node.js, asked of the running process so that a page can load this file, or `null` in a page. */
function hostOf(): IHost | null {
  const { process } = globalThis as { process?: IProcess };
  const read = process?.getBuiltinModule;
  return read === undefined
    ? null
    : { fs: read("node:fs") as IHost["fs"], module: read("node:module") as IHost["module"], url: read("node:url") as IHost["url"] };
}

function belowRoot(file: string): string {
  return file.replaceAll("\\", "/").replace(/^.*\/(?=packages\/[^/]+\/src\/)/, "");
}

interface IProcess {
  getBuiltinModule?(id: string): unknown;
}

interface IHost {
  readonly fs: { existsSync(file: string): boolean; readFileSync(file: string, encoding: "utf8"): string };
  readonly module: { SourceMap: new (payload: unknown) => IMap };
  readonly url: { fileURLToPath(url: string | URL): string; pathToFileURL(file: string): URL };
}

interface IMap {
  findEntry(line: number, column: number): Partial<IEntry>;
}

interface IEntry {
  readonly originalSource: string;
  readonly originalLine: number;
  readonly originalColumn: number;
}
