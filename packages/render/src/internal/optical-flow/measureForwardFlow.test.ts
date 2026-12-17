import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { FLOW_UNKNOWN } from "./FLOW_UNKNOWN";
import type { IFlowFrame } from "./IFlowFrame";
import type { ISnapshotFlowSurfacesResult } from "./ISnapshotFlowSurfacesResult";
import { measureForwardFlow } from "./measureForwardFlow";
import { prepareFlowFrame } from "./prepareFlowFrame";
import { snapshotFlowSurfaces } from "./snapshotFlowSurfaces";

describe("measureForwardFlow", (): void => {
  const WIDTH: number = 40;
  const HEIGHT: number = 30;
  const TAN: number = Math.tan(Math.PI / 6);
  /** Focal length in pixels of a 60 degree lens over the raster height. */
  const FOCAL: number = HEIGHT / 2 / TAN;

  /** A rectangle facing the camera, as the test's own depth map draws it. */
  interface ICard {
    readonly mesh: THREE.Mesh;
    readonly readable: boolean;
  }

  function card(
    name: string,
    width: number,
    height: number,
    x: number,
    y: number,
    depth: number,
    readable: boolean = true,
  ): ICard {
    const mesh: THREE.Mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshStandardMaterial(),
    );
    mesh.name = name;
    mesh.position.set(x, y, -depth);
    return { mesh, readable };
  }

  /**
   * The depth map a pinhole draws of the cards, bottom-up as `readPixels`
   * returns it: each pixel centre's ray meets the nearest card containing it.
   */
  function drawn(cards: readonly ICard[]): Float32Array {
    const out: Float32Array = new Float32Array(WIDTH * HEIGHT * 4);
    for (let row: number = 0; row < HEIGHT; ++row)
      for (let x: number = 0; x < WIDTH; ++x) {
        const X: number = (2 * (x + 0.5)) / WIDTH - 1;
        const Y: number = (2 * (row + 0.5)) / HEIGHT - 1;
        let nearest: number = Infinity;
        let readable: boolean = true;
        for (const { mesh, readable: known } of cards) {
          if (!mesh.visible) continue;
          const depth: number = -mesh.position.z;
          const geometry: THREE.PlaneGeometry = mesh.geometry as THREE.PlaneGeometry;
          const half: { w: number; h: number } = {
            w: geometry.parameters.width / 2,
            h: geometry.parameters.height / 2,
          };
          const px: number = X * TAN * (WIDTH / HEIGHT) * depth;
          const py: number = Y * TAN * depth;
          if (
            Math.abs(px - mesh.position.x) <= half.w &&
            Math.abs(py - mesh.position.y) <= half.h &&
            depth < nearest
          ) {
            nearest = depth;
            readable = known;
          }
        }
        const at: number = (row * WIDTH + x) * 4;
        out[at] = nearest === Infinity ? 0 : 1 / nearest;
        out[at + 3] = readable ? 1 : 0;
      }
    return out;
  }

  function frame(
    cards: readonly ICard[],
    shot: string | null = null,
  ): IFlowFrame {
    const scene: THREE.Scene = new THREE.Scene();
    for (const { mesh } of cards) scene.add(mesh);
    const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
      60,
      WIDTH / HEIGHT,
      0.1,
      100,
    );
    const read: ISnapshotFlowSurfacesResult = snapshotFlowSurfaces(scene, camera);
    for (const { mesh } of cards) scene.remove(mesh);
    return prepareFlowFrame({
      width: WIDTH,
      height: HEIGHT,
      shot,
      floor: -1,
      surfaces: read.surfaces,
      inverse: drawn(cards),
    });
  }

  function known(flow: Float32Array): number {
    let count: number = 0;
    for (let at: number = 0; at < WIDTH * HEIGHT; ++at)
      if (flow[at * 2] !== FLOW_UNKNOWN) ++count;
    return count;
  }

  /** Pixel centres whose ray meets an axis-aligned card at its depth. */
  function covered(
    width: number,
    height: number,
    x: number,
    y: number,
    depth: number,
  ): (px: number, py: number) => boolean {
    return (px: number, py: number): boolean => {
      const X: number = (2 * (px + 0.5)) / WIDTH - 1;
      const Y: number = 1 - (2 * (py + 0.5)) / HEIGHT;
      return (
        Math.abs(X * TAN * (WIDTH / HEIGHT) * depth - x) <= width / 2 &&
        Math.abs(Y * TAN * depth - y) <= height / 2
      );
    };
  }

  test("moves a translating card by the pinhole displacement of its depth", (): void => {
    const wall: ICard = card("wall", 2, 2, 0, 0, 4);
    const now: IFlowFrame = frame([wall]);
    wall.mesh.position.set(0.3, 0.2, -4);
    const flow: Float32Array = measureForwardFlow(now, frame([wall]));
    const inside: (px: number, py: number) => boolean = covered(2, 2, 0, 0, 4);
    let expected: number = 0;
    for (let py: number = 0; py < HEIGHT; ++py)
      for (let px: number = 0; px < WIDTH; ++px) {
        const at: number = py * WIDTH + px;
        // 0.3 m right and 0.2 m up at 4 m move 0.075 and 0.05 focal lengths.
        const nx: number = px + 0.5 + 0.075 * FOCAL;
        const ny: number = py + 0.5 - 0.05 * FOCAL;
        if (!inside(px, py) || nx > WIDTH || ny < 0) {
          assert.equal(flow[at * 2], FLOW_UNKNOWN, `${px}, ${py}`);
          continue;
        }
        ++expected;
        assert.ok(nclose(flow[at * 2]!, 0.075 * FOCAL, 1e-4), `${px}, ${py}`);
        assert.ok(nclose(flow[at * 2 + 1]!, -0.05 * FOCAL, 1e-4));
      }
    assert.ok(expected > 100);
    assert.equal(known(flow), expected);
  });

  test("gives exactly zero for a held frame and nothing for the background", (): void => {
    const wall: ICard = card("wall", 2, 2, 0.2, -0.1, 4);
    const flow: Float32Array = measureForwardFlow(frame([wall]), frame([wall]));
    const inside: (px: number, py: number) => boolean = covered(2, 2, 0.2, -0.1, 4);
    let shown: number = 0;
    for (let py: number = 0; py < HEIGHT; ++py)
      for (let px: number = 0; px < WIDTH; ++px) {
        const at: number = py * WIDTH + px;
        if (inside(px, py)) {
          ++shown;
          assert.equal(flow[at * 2], 0);
          assert.equal(flow[at * 2 + 1], 0);
        } else assert.equal(flow[at * 2 + 1], FLOW_UNKNOWN);
      }
    assert.equal(known(flow), shown);
  });

  test("leaves points the next second hides, turns or cuts away unknown", (): void => {
    const wall: ICard = card("wall", 2, 2, 0, 0, 4);
    const post: ICard = card("post", 0.4, 4, -3, 0, 2);
    const now: IFlowFrame = frame([wall, post]);
    const before: number = known(measureForwardFlow(now, frame([wall, post])));
    // The post steps in front of the wall's middle.
    post.mesh.position.x = 0;
    const blocked: Float32Array = measureForwardFlow(now, frame([wall, post]));
    const behind: (px: number, py: number) => boolean = covered(0.4, 4, 0, 0, 2);
    const shown: (px: number, py: number) => boolean = covered(2, 2, 0, 0, 4);
    // A still wall point sits on its own centre, whose four nearest are it and
    // the centres right of and below it; the farthest of them decides. The
    // post's own points move with it and stay in sight.
    let hidden: number = 0;
    for (let py: number = 0; py < HEIGHT; ++py)
      for (let px: number = 0; px < WIDTH; ++px) {
        const right: number = Math.min(px + 1, WIDTH - 1);
        const below: number = Math.min(py + 1, HEIGHT - 1);
        if (
          shown(px, py) &&
          behind(px, py) &&
          behind(right, py) &&
          behind(px, below) &&
          behind(right, below)
        ) {
          ++hidden;
          assert.equal(blocked[(py * WIDTH + px) * 2], FLOW_UNKNOWN);
        }
      }
    assert.ok(hidden > 0);
    assert.equal(known(blocked), before - hidden);

    // Turned away, it shows its back, which a front-sided material skips.
    post.mesh.position.x = -3;
    wall.mesh.rotation.y = Math.PI;
    const turned: Float32Array = measureForwardFlow(now, frame([wall, post]));
    wall.mesh.rotation.y = 0;
    assert.equal(known(turned), 0);

    // Another shot, or an unreadable wall, shares no flow with this one.
    assert.equal(known(measureForwardFlow(now, frame([wall, post], "1:b"))), 0);
    const unread: ICard = { ...wall, readable: false };
    assert.equal(known(measureForwardFlow(frame([unread]), frame([unread]))), 0);
  });

  test("ends a surface that is recut or whose path is shared", (): void => {
    const sheet: ICard = card("sheet", 2, 2, 0, 0, 4);
    const now: IFlowFrame = frame([sheet]);
    const index: THREE.BufferAttribute = sheet.mesh.geometry.index!;
    index.setX(0, index.getX(1));
    index.needsUpdate = true;
    assert.equal(known(measureForwardFlow(now, frame([sheet]))), 0);

    const twin: ICard = card("twin", 2, 2, 0, 0, 4);
    twin.mesh.name = "sheet";
    const left: ICard = card("sheet", 1, 1, -1, 0, 3);
    assert.equal(
      known(measureForwardFlow(frame([twin, left]), frame([twin, left]))),
      0,
    );
  });
});
