import assert from "node:assert/strict";
import * as THREE from "three";
import { test, vi } from "vitest";

import { describeFindings, previewFindings } from "../../stage/previewFindings";
import { GalleryStage } from "./GalleryStage";

function stageGlobals(): void {
  vi.stubGlobal("document", {
    documentElement: {},
    createElement: () => ({
      textContent: "", style: {}, getBoundingClientRect: () => ({ width: 20, height: 10 }),
    }),
  });
  vi.stubGlobal("getComputedStyle", () => ({ getPropertyValue: () => "#fff", paddingLeft: "2px" }));
  vi.stubGlobal("MutationObserver", class { observe() {} disconnect() {} });
}

test("the stage places the camera on each published view and orbits it about the subject", (): void => {
  stageGlobals();
  const labels = { append: () => undefined, replaceChildren: () => undefined };
  const cameraRef: { current: THREE.PerspectiveCamera | null } = { current: null };
  const frameRef: { current: (() => boolean | undefined) | null } = { current: null };
  try {
    const stage = GalleryStage.mount(
      new EventTarget() as HTMLCanvasElement,
      labels as unknown as HTMLElement,
      (_, __, camera, frame) => {
        cameraRef.current = camera as THREE.PerspectiveCamera;
        frameRef.current = () => frame(0);
        return { stop: () => undefined };
      },
    );
    try {
      const camera: THREE.PerspectiveCamera = cameraRef.current!;
      const frame: () => boolean | undefined = frameRef.current!;
      assert.ok(camera !== null && frame !== null);
      const direction = (): THREE.Vector3 => camera.position.clone().normalize();
      const near = (expected: THREE.Vector3, label: string): void => {
        assert.ok(direction().distanceTo(expected) < 1e-9,
          `${label}: ${direction().toArray().join(", ")} is not ${expected.toArray().join(", ")}`);
      };
      const at = (azimuth: number, elevation: number): THREE.Vector3 => {
        const theta = THREE.MathUtils.degToRad(azimuth);
        const phi = THREE.MathUtils.degToRad(90 - elevation);
        return new THREE.Vector3(
          Math.sin(phi) * Math.sin(theta),
          Math.cos(phi),
          Math.sin(phi) * Math.cos(theta),
        );
      };
      frame();
      near(at(45, 20), "three-quarter");
      stage.view("front");
      frame();
      near(at(0, 0), "front");
      stage.view("top");
      frame();
      near(at(0, 90), "top");
      stage.view("front");
      frame();
      stage.orbit(90, 10, 1);
      frame();
      near(at(90, 10), "orbit");
    } finally {
      stage.unmount();
    }
  } finally {
    vi.unstubAllGlobals();
  }
});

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
