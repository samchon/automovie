import type { IAutoMovieCompilerLocation } from "@automovie/interface";
import * as fs from "node:fs";
import { SourceMap } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";

/** The source map beside each module that called, or `null` where it has none. */
const MAPS: Map<string, SourceMap | null> = new Map();

/**
 * The source position of the call, so an error of a case or a test names the line
 * that declared it.
 *
 * A suite runs from a bundle, so the position is read through the bundle's map.
 *
 * @returns The caller's file below the repository root, its line and column.
 */
export function here(): IAutoMovieCompilerLocation {
  const frame: string = (new Error().stack ?? "").split("\n")[2] ?? "";
  const match: RegExpExecArray | null = /(?:\(|at )([^()]+):(\d+):(\d+)\)?\s*$/.exec(frame);
  if (match === null) throw new Error(`No source position in the frame "${frame.trim()}".`);
  const module: string = match[1]!.startsWith("file:")
    ? fileURLToPath(match[1]!)
    : match[1]!.replace(/\?.*$/, "");
  const line: number = Number(match[2]);
  const column: number = Number(match[3]);
  const entry = sourceMap(module)?.findEntry(line - 1, column - 1);
  return entry !== undefined && "originalSource" in entry
    ? {
        file: belowRoot(fileURLToPath(new URL(entry.originalSource, pathToFileURL(module)))),
        line: entry.originalLine + 1,
        column: entry.originalColumn + 1,
      }
    : { file: belowRoot(module), line, column };
}

function sourceMap(module: string): SourceMap | null {
  const known: SourceMap | null | undefined = MAPS.get(module);
  if (known !== undefined) return known;
  const file: string = `${module}.map`;
  const map: SourceMap | null = fs.existsSync(file)
    ? new SourceMap(JSON.parse(fs.readFileSync(file, "utf8")))
    : null;
  MAPS.set(module, map);
  return map;
}

function belowRoot(file: string): string {
  return file.replaceAll("\\", "/").replace(/^.*\/(?=packages\/[^/]+\/src\/)/, "");
}
