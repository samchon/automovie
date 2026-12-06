import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import {
  AutoMovieRenderFilm,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderFilmProduction,
} from "@automovie/render";
import {
  AutoMovieViewerInspector,
  AutoMovieViewerInspectorPlayhead,
  type IAutoMovieViewerInspectorScene,
  type IAutoMovieViewerInspectorSceneHost,
} from "@automovie/viewer";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

import { InspectorMountRecording } from "../../../../tooling/test-runner/src/support/viewer/InspectorMountRecording";
import { filmResponseRendererFields } from "../../../../tooling/test-runner/src/support/viewer/filmResponseRendererFields";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

const FILM: string = "box-crossing";
const FPS: number = 8;
const CENTRES: readonly number[] = [1, 0.875, 0.75, 1.25];

/**
 * The Inspector draws the real film observer's confirmed collision witness at
 * the measured time, including after a backward seek.
 *
 * Scenarios:
 *
 * 1. Two named unit boxes touch at frame zero, penetrate at frames one and two,
 *    and separate at frame three. Only penetration yields a diagnostic cube.
 * 2. Seeking backward with cubes hidden still reports the collision. Showing
 *    them and seeking backward again puts the cube back at each measured point.
 * 3. The same frame schedule for a plain subject and a film subject gives the
 *    same draw count. Only the film spends extra placements on collision checks,
 *    and all visible cubes use one stroke geometry with updated coordinates.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describes the placed contact and clearance boundaries, hidden and shown reverse seeks, and the work observed through the render host.
 * @evidence contracts/development/testing.md#behavioral-verification Mounts the actual film draw subject in the Inspector with a recording renderer. Reads exact collision packets, poses and red stroke buffers from the ordinary seek and draw path.
 * @evidence contracts/development/testing.md#independent-expectations The unit boxes' centre separation gives signed X gap as centre distance minus one metre, and the contact point lies halfway between the opposed faces. At 8 fps each requested time is its exact output frame divided by eight. The rendered cube spans 0.05 m on each axis and one draw is due per changed picture.
 */
export async function test_inspector_film_collision(): Promise<void> {
  const baseline: IRecording = await record(false);
  const film: IRecording = await record(true);
  const frames: number[] = [0, 1, 2, 3, 2, 2, 1];
  const paths: string[] = ["block", "slider"];
  const pair: string = JSON.stringify([FILM, "frame", ...paths]);
  TestValidator.equals(
    "one normal draw per changed picture",
    [baseline.pictures.length, film.pictures.length],
    [frames.length, frames.length],
  );
  TestValidator.equals(
    "only the film publishes one packet per draw",
    [
      baseline.packets.length,
      ...film.packets.map((packet) => packet.time.outputFrame),
    ],
    [0, ...frames],
  );
  TestValidator.predicate(
    "the baseline places once per draw after admission and the film reads extra instants",
    baseline.placements === frames.length + 1 &&
      film.placements > baseline.placements,
  );
  TestValidator.equals(
    "contact, clearance and hidden review emit no red stroke batch",
    film.pictures.map((picture) => picture.cubes.length),
    [0, 1, 1, 0, 0, 1, 1],
  );
  TestValidator.equals(
    "the ordinary subject emits no red stroke batch",
    baseline.pictures.flatMap((picture) => picture.cubes).length,
    0,
  );
  TestValidator.equals(
    "one retained red geometry spans forward seeks, hiding and reverse seeks",
    new Set(
      film.pictures.flatMap((picture) => picture.cubes.map((cube) => cube.geometry)),
    ).size,
    1,
  );

  for (const [index, frame] of frames.entries()) {
    const packet: IAutoMovieInspectionDiagnostics = film.packets[index]!;
    const picture: IPicture = film.pictures[index]!;
    const centre: number = CENTRES[frame]!;
    const gap: number = centre - 1;
    const seconds: number = frame / FPS;
    TestValidator.predicate(
      `frame ${frame} draws and reports the exact requested pose`,
      nclose(packet.time.filmTime, seconds, 1e-9) &&
        nclose(picture.sliderX, centre) &&
        nclose(baseline.pictures[index]!.sliderX, centre),
    );
    const collisions: IAutoMovieInspectionDiagnostics.IFinding[] =
      packet.findings.filter((finding) => finding.check === "collision");
    TestValidator.equals(
      `frame ${frame} collision keys`,
      collisions.map((finding) => finding.key),
      gap < 0 ? [pair] : [],
    );
    TestValidator.predicate(
      `frame ${frame} completes the static collision check`,
      packet.coverage.some(
        (row) =>
          row.check === "collision" &&
          row.key === (gap <= 0 ? pair : JSON.stringify([FILM, "layer"])) &&
          row.success,
      ),
    );
    if (gap >= 0) continue;

    const finding: IAutoMovieInspectionDiagnostics.IFinding = collisions[0]!;
    TestValidator.equals(
      `frame ${frame} describes the exact pair`,
      [finding.code, finding.category, finding.confidence, finding.paths],
      ["scene-penetration", "error", "confirmed", paths],
    );
    const { measurements, point, time } = finding.witness;
    const separation: IAutoMovieInspectionDiagnostics.IMeasurement | undefined =
      measurements?.find((measurement) => measurement.name === "separation");
    TestValidator.predicate(
      `frame ${frame} measures the gap and locates the witness between the faces`,
      time?.outputFrame === frame &&
        nclose(time.filmTime, seconds, 1e-9) &&
        separation?.unit === "m" &&
        typeof separation.value === "number" &&
        nclose(separation.value, gap, 1e-5) &&
        point !== undefined &&
        nclose(point.x, centre / 2, 1e-5) &&
        Math.abs(point.y) <= 0.5 + 1e-5 &&
        Math.abs(point.z) <= 0.5 + 1e-5,
    );
    const cube: IRedCube | undefined = picture.cubes[0];
    if (cube !== undefined)
      TestValidator.predicate(
        `frame ${frame} paints twelve red edges around the reported point`,
        cube.edges === 12 &&
          vclose(cube.centre, point!, 1e-6) &&
          vclose(cube.size, { x: 0.05, y: 0.05, z: 0.05 }, 1e-6),
      );
  }
}

/** Mount either draw subject and record the same series of Inspector frames. */
async function record(observe: boolean): Promise<IRecording> {
  const scene: THREE.Scene = new THREE.Scene();
  const geometry: THREE.BoxGeometry = new THREE.BoxGeometry();
  const material: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
  const block: THREE.Mesh = new THREE.Mesh(geometry, material);
  const slider: THREE.Mesh = new THREE.Mesh(geometry, material);
  block.name = "block";
  slider.name = "slider";
  scene.add(block, slider);
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
    45,
    16 / 9,
    0.1,
    100,
  );
  camera.position.z = 6;
  let placements: number = 0;
  const timing = { durationSeconds: 1, fps: FPS, width: 640, height: 360 };
  const production: IAutoMovieRenderFilmProduction = {
    scene,
    camera,
    seek: (seconds: number): void => {
      ++placements;
      const frame: number = seconds * FPS;
      const left: number = Math.min(Math.floor(frame), CENTRES.length - 1);
      const right: number = Math.min(left + 1, CENTRES.length - 1);
      slider.position.x = THREE.MathUtils.lerp(
        CENTRES[left]!,
        CENTRES[right]!,
        frame - left,
      );
      scene.updateMatrixWorld(true);
    },
    dispose: (): void => {},
  };
  const pictures: IPicture[] = [];
  const packets: IAutoMovieInspectionDiagnostics[] = [];
  const clock: InspectorMountRecording.Host = new InspectorMountRecording.Host();
  const host: IAutoMovieViewerInspectorSceneHost = {
    size: () => clock.size(),
    requestFrame: (callback) => clock.requestFrame(callback),
    cancelFrame: (handle) => clock.cancelFrame(handle),
    createRenderer: () => ({
      compositor: null,
      renderer: {
        ...filmResponseRendererFields(),
        localClippingEnabled: false,
        setPixelRatio: (): void => {},
        setSize: (): void => {},
        dispose: (): void => {},
        render: (root: THREE.Object3D): void => {
          pictures.push({
            sliderX: slider.matrixWorld.elements[12]!,
            cubes: redCubes(root),
          });
        },
      },
    }),
  };
  const playhead: AutoMovieViewerInspectorPlayhead =
    new AutoMovieViewerInspectorPlayhead();
  const report = Object.assign(new InspectorMountRecording.Report(), {
    diagnostics: (packet: IAutoMovieInspectionDiagnostics): void => {
      packets.push(packet);
    },
  });
  let mounted: IAutoMovieViewerInspectorScene | undefined;
  try {
    const instance: IAutoMovieRenderDrawScene = observe
      ? await AutoMovieRenderFilm.subject(FILM, {
          ...timing,
          create: async () => production,
        }).create()
      : {
          ...timing,
          scene,
          camera,
          seek: async (seconds: number): Promise<void> =>
            production.seek(seconds),
          dispose: production.dispose,
        };
    mounted = AutoMovieViewerInspector.mountScene({
      name: FILM,
      subject: { create: async () => instance },
      request: AutoMovieViewerInspector.readAddress("at=0"),
      playhead,
      host,
      report,
    });
    await clock.run(0);
    await clock.run(16);
    for (const frame of [1, 2, 3]) {
      playhead.seek(frame / FPS);
      await clock.run(16 * (frame + 1));
    }
    mounted.overlay(false);
    playhead.seek(2 / FPS);
    await clock.run(80);
    mounted.overlay(true);
    await clock.run(96);
    playhead.seek(1 / FPS);
    await clock.run(112);
    await clock.run(128);
    TestValidator.equals(
      "Inspector draws without errors or refused requests",
      [report.errors, report.refusals],
      [[], []],
    );
    TestValidator.equals(
      "witness geometry only attaches for drawing",
      redCubes(scene),
      [],
    );
    return { placements, pictures, packets };
  } finally {
    mounted?.dispose();
    geometry.dispose();
    material.dispose();
  }
}

/** Snapshot the red segment endpoints while the renderer can see them. */
function redCubes(root: THREE.Object3D): IRedCube[] {
  const cubes: IRedCube[] = [];
  root.traverse((object: THREE.Object3D): void => {
    if (!(object instanceof THREE.Mesh)) return;
    const geometry: THREE.BufferGeometry = object.geometry;
    const color = geometry.getAttribute("instanceColorStart");
    if (
      color === undefined ||
      color.getX(0) !== 1 ||
      color.getY(0) !== 0 ||
      color.getZ(0) !== 0
    )
      return;
    const start = geometry.getAttribute("instanceStart");
    const end = geometry.getAttribute("instanceEnd");
    const bounds: THREE.Box3 = new THREE.Box3();
    const point: THREE.Vector3 = new THREE.Vector3();
    for (const attribute of [start, end])
      for (let i: number = 0; i < attribute.count; ++i)
        bounds.expandByPoint(
          point.fromBufferAttribute(attribute, i).applyMatrix4(object.matrixWorld),
        );
    cubes.push({
      geometry,
      edges: start.count,
      centre: bounds.getCenter(new THREE.Vector3()),
      size: bounds.getSize(new THREE.Vector3()),
    });
  });
  return cubes;
}

interface IRecording {
  placements: number;
  pictures: IPicture[];
  packets: IAutoMovieInspectionDiagnostics[];
}

interface IPicture {
  sliderX: number;
  cubes: IRedCube[];
}

interface IRedCube {
  geometry: THREE.BufferGeometry;
  edges: number;
  centre: THREE.Vector3;
  size: THREE.Vector3;
}
