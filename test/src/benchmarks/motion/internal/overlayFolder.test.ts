import assert from "node:assert/strict";
import path from "node:path";
import { test } from "vitest";

import { overlayFolder } from "./overlayFolder.ts";
import { overlayRevision } from "./overlayRevision.ts";

test("a folder overlay replaces deleted and edited modules without reading tests or matching siblings", () => {
  const folder = path.resolve("packages", "one", "src");
  const sibling = path.resolve(folder + "-helper", "index.ts");
  const kept = path.join(folder, "kept.ts");
  const added = path.join(folder, "sub", "added.tsx");
  const stored = new Map([
    [sibling, "shared"],
    [kept, "old"],
    [path.join(folder, "gone.ts"), "gone"],
  ]);
  const reads: string[] = [];
  overlayFolder(
    stored,
    folder,
    ["kept.ts", "kept.test.ts", "sub/added.tsx", "sub/a.test.tsx", "note.md"],
    (file) => {
      reads.push(file);
      return file === kept ? "edited" : "added";
    },
  );
  assert.deepEqual(reads, [kept, added]);
  assert.deepEqual(
    stored,
    new Map([
      [sibling, "shared"],
      [kept, "edited"],
      [added, "added"],
    ]),
  );
  assert.throws(
    () =>
      overlayFolder(
        stored,
        folder,
        ["kept.ts", "../outside.ts"],
        () => "partial",
      ),
    /outside/u,
  );
  assert.equal(stored.get(kept), "edited");
  overlayFolder(stored, folder, [], () => assert.fail());
  assert.deepEqual(stored, new Map([[sibling, "shared"]]));
});

test("revision overlays choose only the given file or folder and carry deletions in either direction", async () => {
  const root = path.resolve("workspace");
  const name = "packages/one/src/";
  const file = path.resolve(root, name + "a.ts");
  const other = path.resolve(root, name + "b.ts");
  const stored = new Map([
    [file, "before"],
    [other, "other"],
  ]);
  const load = async (revision: string, request: string) => {
    assert.equal(revision, "1624f00ae6^");
    assert.ok(request === name || request === name + "a.ts");
    return request === name
      ? new Map([[file, "parent"]])
      : new Map<string, string>();
  };
  await overlayRevision(stored, root, "1624f00ae6^:" + name + "a.ts", load);
  assert.deepEqual(stored, new Map([[other, "other"]]));
  await overlayRevision(stored, root, "1624f00ae6^:" + name, load);
  assert.deepEqual(stored, new Map([[file, "parent"]]));
  await assert.rejects(overlayRevision(stored, root, "1624f00ae6^:packages/../x.ts", load));
  assert.equal(stored.get(file), "parent");
});
