import assert from "node:assert/strict";
import * as THREE from "three";
import { test, vi } from "vitest";

import { NamedView } from "../../stage/NamedView";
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

test("the stage places the camera on all six views and orbits about an off-origin subject", async (): Promise<void> => {
  stageGlobals();
  const tags = new Set<{ textContent: string }>();
  const labels = {
    append: (tag: { textContent: string }) => tags.add(tag),
    replaceChildren: () => tags.clear(),
  };
  const scenes: THREE.Scene[] = [];
  const cameraRef: { current: THREE.PerspectiveCamera | null } = { current: null };
  const frameRef: { current: ((elapsed: number) => boolean | undefined) | null } = { current: null };
  try {
    const stage = GalleryStage.mount(
      new EventTarget() as HTMLCanvasElement,
      labels as unknown as HTMLElement,
      (_, scene, camera, frame) => {
        scenes.push(scene);
        cameraRef.current = camera as THREE.PerspectiveCamera;
        frameRef.current = (elapsed: number) => frame(elapsed);
        return { stop: () => undefined };
      },
    );
    try {
      const shown = await stage.show({
        subject: "createDoor", variant: "hinged", seed: 1, state: {}, affordances: false,
      }, true);
      assert.ok(shown.success, JSON.stringify(shown.success ? null : shown.errors));
      const scene = scenes[0]!;
      const subject = scene.getObjectByName("subject");
      assert.ok(subject !== undefined);
      const target = new THREE.Box3().setFromObject(subject).getCenter(new THREE.Vector3());
      assert.ok(target.length() > 0.1, `subject center is off the origin: ${target.toArray().join(", ")}`);
      const camera: THREE.PerspectiveCamera = cameraRef.current!;
      const frame: (elapsed: number) => boolean | undefined = frameRef.current!;
      // Positions come from double-precision spherical coordinates; the trig identity
      // error is below 1e-12, so 1e-9 is a justified numerical error limit.
      const LIMIT: number = 1e-9;
      const expectedDirection = (azimuth: number, elevation: number): THREE.Vector3 => {
        const theta = THREE.MathUtils.degToRad(azimuth);
        const phi = THREE.MathUtils.degToRad(90 - elevation);
        return new THREE.Vector3(
          Math.sin(phi) * Math.sin(theta),
          Math.cos(phi),
          Math.sin(phi) * Math.cos(theta),
        );
      };
      const near = (expected: THREE.Vector3, label: string): void => {
        const actual = camera.position.clone().sub(target).normalize();
        assert.ok(actual.distanceTo(expected) <= LIMIT,
          `${label}: ${actual.toArray().join(", ")} is not ${expected.toArray().join(", ")}`);
        const forward = camera.getWorldDirection(new THREE.Vector3());
        const toward = target.clone().sub(camera.position).normalize();
        assert.ok(forward.distanceTo(toward) <= LIMIT, `${label}: camera looks at the subject`);
      };
      const angles = {
        "three-quarter": [45, 20], front: [0, 0], right: [90, 0],
        back: [180, 0], left: [270, 0], top: [0, 90],
      } as const;
      for (const name of NamedView.NAMES) {
        stage.view(name);
        frame(0);
        const [azimuth, elevation] = angles[name];
        near(expectedDirection(azimuth, elevation), name);
      }
      stage.view("front");
      frame(0);
      near(new THREE.Vector3(0, 0, 1), "front axis");
      stage.view("right");
      frame(0);
      near(new THREE.Vector3(1, 0, 0), "right axis");
      stage.view("top");
      frame(0);
      near(new THREE.Vector3(0, 1, 0), "top axis");
      stage.view("front");
      frame(0);
      assert.ok(camera.up.distanceTo(new THREE.Vector3(0, 1, 0)) <= LIMIT, "front restores +Y up");
      const screenUp = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
      assert.ok(screenUp.distanceTo(new THREE.Vector3(0, 1, 0)) <= LIMIT, "front screen up is +Y");
      near(new THREE.Vector3(0, 0, 1), "front after top");
      stage.orbit(90, 10, 1);
      frame(0);
      near(expectedDirection(90, 10), "orbit");
      stage.view("three-quarter");
      frame(0);
      stage.orbit(90, 10, 1);
      frame(0);
      near(expectedDirection(135, 30), "three-quarter orbit");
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
      const bookIds = ["cover", "cover-edge", "edge", "face", "grip", "hinge", "page", "page-edge"];
      assert.deepEqual([...tags].map((tag) => tag.textContent).sort(), bookIds);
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
      assert.deepEqual(current.value.affordances, next.value.affordances);
      assert.deepEqual([...tags].map((tag) => tag.textContent), current.value.affordances.map(({ id }) => id));
      assert.ok(scene.getObjectByName("ground"));
    } finally {
      stage.unmount();
    }
  } finally {
    vi.unstubAllGlobals();
  }
});
