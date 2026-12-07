/**
 * Insert a `.<label>` tag before the output's extension, or append it when the
 * basename has none. The extension dot is searched only within the basename, so
 * a dotted directory such as `out.v2/render` tags the file, not the directory.
 */
export function taggedOutput(output: string, label: string): string {
  const dot: number = output.lastIndexOf(".");
  const separator: number = Math.max(
    output.lastIndexOf("/"),
    output.lastIndexOf("\\"),
  );
  return dot <= separator
    ? `${output}.${label}`
    : `${output.slice(0, dot)}.${label}${output.slice(dot)}`;
}
