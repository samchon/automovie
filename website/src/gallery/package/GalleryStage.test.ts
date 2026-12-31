import assert from "node:assert/strict";
import type * as THREE from "three";
import { test, vi } from "vitest";

import { describeFindings, previewFindings } from "../../stage/previewFindings";
import { GalleryStage } from "./GalleryStage";

test("gallery replaces a model with a partial model and clears its labels and grid on refusal", async () => {
  const tags = new Set<{ textContent: string }>();
  const labels = { append: (tag: { textContent: string }) => tags.add(tag), replaceChildren: () => tags.clear() };
  vi.stubGlobal("document", {
    documentElement: {},
    createElement: () => ({
      textContent: "", style: {}, getBoundingClientRect: () => ({ width: 20, height: 10 }),
    }),
  });
  vi.stubGlobal("getComputedStyle", () => ({ getPropertyValue: () => "#fff", paddingLeft: "2px" }));
  vi.stubGlobal("MutationObserver", class { observe() {} disconnect() {} });
  const scenes: THREE.Scene[] = [];
  try {
    const stage = GalleryStage.mount(new EventTarget() as HTMLCanvasElement, labels as unknown as HTMLElement,
      (_, scene) => {
        scenes.push(scene);
        return { stop: () => undefined };
      });
    try {
      const scene = scenes[0]!;
      const request = { subject: "createDoor", variant: "hinged", seed: 1, state: {}, affordances: true };
      const first = await stage.show(request, true);
      assert.ok(first.success);
      const door = scene.getObjectByName("subject");
      assert.ok(door && scene.getObjectByName("ground"));
      assert.ok([...tags].some((tag) => tag.textContent === "pull"));
      const book = { ...request, subject: "createBook", variant: "" };
      const next = await stage.show({ ...book, state: { hinge: 9999 } }, true);
      assert.ok(!next.success && next.value !== null && next.errors.length > 0);
      const warning = { ...next.errors[0]!, severity: "warning" as const, path: "cover" };
      const notice = describeFindings(previewFindings({ ...first, warnings: [warning] }));
      assert.equal(notice.summary, "1 warning");
      assert.match(notice.text, /^warning cover:/u);
      const mixed = describeFindings(previewFindings({ ...next, warnings: [warning] }));
      assert.equal(mixed.summary, `${next.errors.length} error${next.errors.length === 1 ? "" : "s"}, 1 warning`);
      assert.equal(mixed.text.split("\n").length, next.errors.length + 1);
      assert.notEqual(next.value.name, first.value.name);
      assert.equal(door.parent, null);
      const partial = scene.getObjectByName("subject");
      const grid = scene.getObjectByName("ground");
      assert.ok(partial && grid);
      assert.deepEqual([...tags].map((tag) => tag.textContent), next.value.affordances.map(({ id }) => id));
      assert.ok(tags.size > 0);
      const last = await stage.show({ ...book, subject: "createMissing" }, true);
      assert.ok(!last.success && last.value === null);
      assert.equal(last.errors[0]!.value, "createMissing");
      assert.equal(scene.getObjectByName("subject"), undefined);
      assert.equal(scene.getObjectByName("ground"), undefined);
      assert.equal(tags.size, 0);
      assert.equal(partial.parent, null);
      assert.equal(grid.parent, null);
      const outdated = stage.show(request, true);
      const recovered = stage.show(book, false);
      await assert.rejects(outdated, { name: "AbortError" });
      const current = await recovered;
      assert.ok(current.success);
      assert.equal(current.value.name, next.value.name);
      assert.ok(scene.getObjectByName("ground"));
    } finally {
      stage.unmount();
    }
  } finally {
    vi.unstubAllGlobals();
  }
});
