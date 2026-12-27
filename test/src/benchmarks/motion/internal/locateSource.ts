import { SourceMap } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Find the original TypeScript line of a sampled bundle frame. */
export function locateSource(
  bundles: ReadonlyMap<string, { readonly map: string } | { readonly error: unknown }>,
): (url: string, line: number, column: number) => { url: string; line: number } {
  const maps = new Map<string, SourceMap>();
  return (url, line, column) => {
    const file = url.startsWith("file:") ? fileURLToPath(url) : url;
    const bundle = bundles.get(file);
    if (!bundle || "error" in bundle || line < 0 || column < 0)
      return { url, line };
    let map = maps.get(file);
    if (!map) {
      map = new SourceMap(JSON.parse(bundle.map));
      maps.set(file, map);
    }
    const entry = map.findEntry(line, column);
    return "originalSource" in entry
      ? {
          url: path.resolve(path.dirname(file), entry.originalSource),
          line: entry.originalLine,
        }
      : { url, line };
  };
}
