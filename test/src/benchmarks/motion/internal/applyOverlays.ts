import { overlayRevisions } from "./overlayRevisions.ts";

/** One read per adjacent revision. A disk change separates two reads even of the same tree. */
export async function applyOverlays(
  stored: Map<string, string>,
  root: string,
  paths: readonly string[],
  load: (
    tree: string,
    names: readonly string[],
  ) => Promise<ReadonlyMap<string, string>>,
  disk: (file: string) => Promise<void>,
): Promise<void> {
  for (let index = 0; index < paths.length;) {
    const first = paths[index++]!;
    if (!first.includes(":")) {
      await disk(first);
      continue;
    }
    const prefix = first.slice(0, first.indexOf(":") + 1);
    const group = [first];
    let length = first.length;
    while (
      paths[index]?.startsWith(prefix) &&
      (length +=
      paths[index]!.length + 3) < 24000
    )
      group.push(paths[index++]!);
    await overlayRevisions(stored, root, group, load);
  }
}
