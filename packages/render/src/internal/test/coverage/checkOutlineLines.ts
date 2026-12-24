import type { IAutoMovieInspectionPass } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderPass } from "../../../scene/viewer/IAutoMovieRenderPass";
import type { IAutoMovieRenderModeHandle } from "../../../scene/viewer/IAutoMovieRenderModeHandle";
import { OUTLINE_PASS } from "../../render-passes/OUTLINE_PASS";
import { readPassSettings } from "../../render-passes/readPassSettings";

/** Smallest byte of a pixel that a line covers. */
const LINE: number = 200;

/**
 * Draw the outline of three scenes whose lines are known: the edge between two
 * faces of a box, which only the folds draw; an open sheet, whose four sides
 * all have a line and whose middle has none; and a floor seen at two degrees,
 * which has no line inside, though its depth changes by metres between pixels.
 */
export function checkOutlineLines(
  renderer: THREE.WebGLRenderer,
  errors: string[],
  report?: (line: string) => void,
): void {
  const size: number = 64;
  const target: THREE.WebGLRenderTarget = new THREE.WebGLRenderTarget(size, size);
  const before: THREE.WebGLRenderTarget | null = renderer.getRenderTarget();
  const camera: THREE.OrthographicCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  camera.position.z = 50;
  camera.updateMatrixWorld();
  const drawer: IAutoMovieRenderPass.IDrawer = OUTLINE_PASS.open!();
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const box: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), material);
  box.rotation.y = Math.PI / 4;
  const sheet: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), material);
  const floor: THREE.Mesh = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), material);
  floor.rotation.x = THREE.MathUtils.degToRad(-88);

  /** The brightest byte around a place of the picture, from -1 to 1. */
  function draw(mesh: THREE.Mesh, text: string): (x: number, y: number) => number {
    const values: IAutoMovieInspectionPass.IValues = readPassSettings(OUTLINE_PASS, text);
    const scene: THREE.Scene = new THREE.Scene().add(mesh);
    const handle: IAutoMovieRenderModeHandle = OUTLINE_PASS.apply(scene, values);
    const rgba: Uint8Array = new Uint8Array(4 * size * size);
    try {
      renderer.setRenderTarget(target);
      drawer.draw({ renderer, scene, camera, values, width: size, height: size });
      if (renderer.getRenderTarget() !== target) errors.push("the outline kept its own target");
      renderer.readRenderTargetPixels(target, 0, 0, size, size, rgba);
    } finally {
      handle.restore();
    }
    return (x: number, y: number): number => {
      let most: number = 0;
      const [column, row]: readonly number[] = [x, y].map((at: number): number => Math.floor((at + 1) * size / 2));
      for (let dy: number = -1; dy <= 1; ++dy)
        for (let dx: number = -1; dx <= 1; ++dx)
          most = Math.max(most, rgba[4 * ((row! + dy) * size + column! + dx)]!);
      return most;
    };
  }

  try {
    const faces: (x: number, y: number) => number = draw(box, "2");
    const smooth: (x: number, y: number) => number = draw(box, "2:1,1,0");
    const rim: number = 0.4 * Math.SQRT2;
    report?.(`outline box ${[faces(0, 0), smooth(0, 0), faces(0.25, 0), faces(rim, 0)].join(",")}`);
    if (faces(0, 0) < LINE) errors.push(`the edge of a box has ${faces(0, 0)}`);
    if (smooth(0, 0) !== 0) errors.push(`the edge of a box has ${smooth(0, 0)} without folds`);
    if (faces(0.25, 0) !== 0) errors.push(`the face of a box has ${faces(0.25, 0)}`);
    if (faces(rim, 0) < LINE) errors.push(`the contour of a box has ${faces(rim, 0)}`);
    const open: (x: number, y: number) => number = draw(sheet, "2");
    const sides: number[] = [open(0.5, 0), open(-0.5, 0), open(0, 0.5), open(0, -0.5)];
    report?.(`outline sheet ${[...sides, open(0, 0)].join(",")}`);
    if (Math.min(...sides) < LINE || open(0, 0) !== 0)
      errors.push(`an open sheet has ${sides.join(",")} on its sides and ${open(0, 0)} inside`);
    const flat: (x: number, y: number) => number = draw(floor, "2");
    const inside: number[] = [-0.4, -0.2, 0, 0.2, 0.4].map((y: number): number => flat(0, y));
    report?.(`outline floor ${inside.join(",")}`);
    if (Math.max(...inside) !== 0) errors.push(`a floor seen flat has ${inside.join(",")} inside`);
  } finally {
    renderer.setRenderTarget(before);
    drawer.dispose();
    for (const owned of [box.geometry, sheet.geometry, floor.geometry, material, target]) owned.dispose();
  }
}
