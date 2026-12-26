import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import {
  AutoMovieRenderMedium,
  AutoMovieRenderPass,
  AutoMovieRenderScenePass,
  AutoMovieRenderSceneRenderMode,
  type IAutoMovieRenderPass,
  type IAutoMovieRenderScenePassRenderer,
} from "../../index";
import { createScenePassRendererDouble } from "../../internal/test/render/createScenePassRendererDouble";
import { InspectionScene } from "../../internal/test/render/InspectionScene";

test("keeps every structural drawer failure in operation order and restores the borrowed scene", () => {
  const observed: unknown[][] = [];
  const drawing = new Error("draw failed");
  const retiring = new Error("drawer failed to close");
  for (const [width, height, failDraw, failDispose] of [
    [192, 108, false, false], [40, 120, true, false],
    [800, 600, false, true], [256, 256, true, true],
  ] as const) {
    const calls: string[] = [];
    const renderer = {
      ...createScenePassRendererDouble(() => assert.fail("a drawer owns the draw")),
      isWebGLRenderer: true,
      getCurrentViewport: (box: THREE.Vector4) => box.set(6, 7, width, height),
    };
    const camera = width === height ? new THREE.OrthographicCamera() : new THREE.PerspectiveCamera();
    const mesh = InspectionScene.quad("plane");
    const before = mesh.material;
    const scene = InspectionScene.scene(mesh);
    const pass: IAutoMovieRenderPass = {
      id: "tint", label: "Tint", description: "Test surface colour.",
      parameters: [{ type: "number", id: "level", label: "Level", unit: "", default: 4 }],
      apply: (scene) => AutoMovieRenderSceneRenderMode.replaceMaterials({
        scene, mode: "tint",
        make: () => {
          const material = new THREE.MeshBasicMaterial();
          material.addEventListener("dispose", () => { calls.push("restore"); });
          return material;
        },
      }),
      open: () => {
        calls.push("open");
        return {
          draw: (props) => {
            calls.push("draw");
            assert.equal(props.scene, scene);
            assert.equal(props.camera, camera);
            assert.equal(props.renderer, renderer);
            assert.deepEqual([props.width, props.height, props.values.level], [width, height, 4]);
            assert.notEqual(mesh.material, before);
            if (failDraw) throw drawing;
          },
          dispose: () => {
            calls.push("close");
            if (failDispose) throw retiring;
          },
        };
      },
    };
    let failures: unknown[] = [];
    try {
      AutoMovieRenderScenePass.render(renderer, scene, camera, null, pass.id, undefined, [pass]);
    } catch (error) {
      failures = error instanceof AggregateError ? error.errors : [error];
    }
    observed.push(failures);
    // The replacement waits for the next picture of its pass, and goes with its original.
    assert.deepEqual(calls, ["open", "draw", "close"]);
    assert.equal(mesh.material, before);
    for (const original of [before].flat()) original.dispose();
    assert.deepEqual(calls, ["open", "draw", "close", "restore"]);
    assert.equal(renderer.shadowMap.enabled, true);
  }
  assert.deepEqual(observed, [[], [drawing], [retiring], [drawing, retiring]]);
});

/** Observe actual targets crossing the draw boundary, without a graphics device. */
function haze(width: number, height: number) {
  const scene = InspectionScene.scene(InspectionScene.quad("screen", 0, width / height));
  AutoMovieRenderMedium.apply(scene, [{ scattering: 0.1, absorption: 0.2, anisotropy: 0 }]);
  const camera = new THREE.PerspectiveCamera(60, width / height);
  const seen: (THREE.WebGLRenderTarget | null)[] = [];
  let current: THREE.WebGLRenderTarget | null = null;
  const renderer: IAutoMovieRenderScenePassRenderer & { autoClear: boolean } = {
    ...createScenePassRendererDouble(() => { seen.push(current); }),
    autoClear: true,
    getCurrentViewport: (box) => box.set(0, 0, width, height),
    getRenderTarget: () => current,
    setRenderTarget: (target: THREE.WebGLRenderTarget | null) => { current = target; },
  };
  function draw() {
    seen.length = 0;
    AutoMovieRenderScenePass.render(renderer, scene, camera, null, "beauty");
    const [linear, medium, copy, destination] = seen;
    assert(linear && medium && linear !== medium);
    assert.equal(copy, linear);
    assert.equal(destination, null);
    assert.equal(renderer.getRenderTarget(), null);
    assert.deepEqual([linear.width, linear.height, medium.width, medium.height], [width, height, width, height]);
    return { linear, medium };
  }
  return { renderer, draw };
}

test("releases only the addressed renderer's haze targets once and reopens on demand", () => {
  const wide = haze(128, 32);
  const tall = haze(48, 96);
  const first = wide.draw();
  const other = tall.draw();
  const released: string[] = [];
  for (const [name, targets] of [["wide", first], ["tall", other]] as const) {
    targets.linear.addEventListener("dispose", () => { released.push(name + "-linear"); });
    targets.medium.addEventListener("dispose", () => { released.push(name + "-medium"); });
  }
  assert.equal(wide.draw().linear, first.linear);
  AutoMovieRenderScenePass.release(wide.renderer);
  AutoMovieRenderScenePass.release(wide.renderer);
  assert.deepEqual(released, ["wide-linear", "wide-medium"]);
  assert.equal(tall.draw().medium, other.medium);
  assert.notEqual(wide.draw().linear, first.linear);
  AutoMovieRenderScenePass.release(tall.renderer);
  AutoMovieRenderScenePass.release(wide.renderer);
  assert.deepEqual(released, ["wide-linear", "wide-medium", "tall-linear", "tall-medium"]);
});

test("continues haze retirement after a target rejects release and never retries it", () => {
  const { renderer, draw } = haze(48, 32);
  const { linear, medium } = draw();
  const released: string[] = [];
  const failure = new Error("depth release failed");
  linear.depthTexture!.addEventListener("dispose", () => { released.push("depth"); throw failure; });
  linear.addEventListener("dispose", () => { released.push("linear"); });
  medium.addEventListener("dispose", () => { released.push("medium"); });
  assert.throws(() => AutoMovieRenderScenePass.release(renderer), (error: unknown) => error === failure);
  AutoMovieRenderScenePass.release(renderer);
  assert.deepEqual(released, ["depth", "linear", "medium"]);
});

test("reports the failed haze draw before the destination failure and restores the clear policy", () => {
  const scene = new THREE.Scene();
  AutoMovieRenderMedium.apply(scene, [{ scattering: 0.2, absorption: 0, anisotropy: 0 }]);
  const primary = new Error("geometry submit");
  const restore = new Error("cannot rebind canvas");
  const renderer = {
    ...createScenePassRendererDouble(() => { throw primary; }),
    autoClear: false,
    getCurrentViewport: (box: THREE.Vector4) => box.set(0, 0, 32, 24),
    setRenderTarget: (value: THREE.WebGLRenderTarget | null) => {
      if (value === null) throw restore;
    },
  };
  let errors: unknown[] = [];
  try {
    AutoMovieRenderScenePass.render(renderer, scene, new THREE.PerspectiveCamera(), null, "beauty");
  } catch (error) {
    errors = error instanceof AggregateError ? error.errors : [error];
  } finally {
    AutoMovieRenderScenePass.release(renderer);
  }
  assert.deepEqual({ errors, clear: renderer.autoClear }, { errors: [primary, restore], clear: false });
});

test("draws the supplied pose drawer against its own camera and restores the live segments", () => {
  const scene = new THREE.Scene();
  const root = new THREE.Bone();
  const child = new THREE.Bone();
  child.position.y = 2;
  scene.add(root.add(child));
  const camera = new THREE.OrthographicCamera();
  const calls: number[] = [];
  const renderer = {
    ...createScenePassRendererDouble(),
    isWebGLRenderer: true,
    getCurrentViewport: (box: THREE.Vector4) => box.set(0, 0, 80, 64),
    render: (object: THREE.Object3D, view: THREE.Camera) => {
      assert.equal(object, scene);
      assert.equal(view, camera);
      object.traverse((entry) => {
        if (entry instanceof THREE.Line) calls.push(entry.geometry.getAttribute("position").getY(1));
      });
    },
  };
  const pass: IAutoMovieRenderPass = {
    ...AutoMovieRenderPass.pose([]), widens: true,
  };
  const mode = AutoMovieRenderSceneRenderMode.apply(scene, "pose", { passes: [pass] });
  child.position.y = 5;
  mode.update!();
  mode.restore();
  AutoMovieRenderScenePass.render(renderer, scene, camera, null, pass.id, undefined, [pass]);
  assert.deepEqual(calls, [5]);
  assert.deepEqual(scene.children, [root]);
});
