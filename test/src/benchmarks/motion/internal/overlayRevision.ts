import { overlayRevisions } from "./overlayRevisions.ts";

/** Apply one path with a loader for a single file or folder. */
export async function overlayRevision(
  stored: Map<string, string>,
  root: string,
  argument: string,
  load: (tree: string, name: string) => Promise<ReadonlyMap<string, string>>,
): Promise<void> {
  await overlayRevisions(stored, root, [argument], (tree, paths) =>
    load(tree, paths[0]!),
  );
}
