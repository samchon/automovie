import type {
  IAutoMovieFilmOptics,
  IAutoMovieFilmShading,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import type { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";
import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { PanoramaCamera } from "../scene-assembly/PanoramaCamera";
import { createFilmResponseRendererDouble } from "../test/render/createFilmResponseRendererDouble";
import { openFilmStages } from "./openFilmStages";

describe("openFilmStages", (): void => {
  const OPTICS: IAutoMovieFilmOptics = { ev100: 9, toneMapping: "none" };
  const SAMPLED: IAutoMovieFilmOptics = {
    ...OPTICS,
    shutter: { angle: 180 },
    samples: 4,
  };
  const SHADING: IAutoMovieFilmShading = { occlusion: { radius: 0.4 } };

  test("measures the occlusion of a drawn second, then draws one sample of its optics", (): void => {
    const asked: string[] = [];
    const world: IWorld = open({
      optics: (seconds: number): IAutoMovieFilmOptics => {
        asked.push(`optics@${seconds}`);
        return OPTICS;
      },
      shading: (seconds: number): IAutoMovieFilmShading => {
        asked.push(`shading@${seconds}`);
        return SHADING;
      },
    });
    try {
      world.beauty.draw(world.raster);
      assert.deepEqual(asked, ["optics@1.25", "shading@1.25"]);
      const [prepass, search, blur, beauty] = world.renders;
      assert.equal(prepass!.object, world.subject.scene);
      assert.equal(search!.program!.uSample, 0);
      assert.ok(blur!.program !== null);
      // The optics answer the beauty from a target without coverage samples.
      assert.equal(beauty!.object, world.subject.scene);
      assert.equal(beauty!.target!.texture.type, THREE.HalfFloatType);
      assert.equal(world.renders.at(-1)!.target, null);
      assert.equal(multisampled(world), 0);
    } finally {
      world.stages.dispose();
    }
  });

  test("draws a subject without optics into the multisampled frame, under its occlusion", (): void => {
    const world: IWorld = open({ shading: (): IAutoMovieFilmShading => SHADING });
    try {
      world.beauty.draw(world.raster);
      assert.deepEqual(
        world.renders.map(({ object }) => object === world.subject.scene),
        [true, false, false, true, false],
      );
      const beauty = world.renders[3]!;
      assert.equal(beauty.target!.texture.colorSpace, THREE.SRGBColorSpace);
      assert.ok(beauty.target!.samples > 1);
      assert.equal(world.renders[4]!.target, null);
    } finally {
      world.stages.dispose();
    }
  });

  test("draws each sample of the optics inside the indirect stage and shows their average without drawing the scene again", async (): Promise<void> => {
    const world: IWorld = open({
      optics: (): IAutoMovieFilmOptics => SAMPLED,
      shading: (): IAutoMovieFilmShading => SHADING,
    });
    try {
      const told: string[] = [];
      const sampled: IAutoMovieFilmOptics | undefined = await world.sample(
        (drawn: number, of: number): void => {
          told.push(`${drawn}/${of}`);
        },
      );
      assert.equal(sampled, SAMPLED);
      assert.deepEqual(told, ["1/4", "2/4", "3/4", "4/4"]);
      assert.deepEqual([world.seeks[0], world.seeks.at(-1)], [1.25, 1.25]);
      assert.equal(world.seeks.length, 6);
      const searches = world.renders.filter(({ program }) => program?.uSample !== undefined);
      assert.deepEqual(searches.map(({ program }) => program!.uSample), [0, 1, 2, 3]);
      // Each sample searches one of the four cells of an output pixel.
      assert.deepEqual(
        searches.map(({ target }) => [target!.width, target!.height]),
        [[32, 18], [32, 18], [32, 18], [32, 18]],
      );
      assert.equal(world.renders.filter(({ object }) => object === world.subject.scene).length, 8);

      world.renders.length = 0;
      world.beauty.draw({ ...world.raster, sampled });
      assert.equal(world.renders.some(({ object }) => object === world.subject.scene), false);
      assert.equal(world.renders.at(-1)!.target, null);
    } finally {
      world.stages.dispose();
    }
  });

  test("places a second once whose optics average nothing", async (): Promise<void> => {
    for (const optics of [undefined, (): IAutoMovieFilmOptics => OPTICS]) {
      const world: IWorld = open(optics === undefined ? {} : { optics });
      try {
        assert.equal(await world.sample(), undefined);
        assert.deepEqual([world.seeks, world.renders], [[1.25], []]);
      } finally {
        world.stages.dispose();
      }
    }
  });

  test("leaves a panorama to one sample and says so until its optics average nothing", async (): Promise<void> => {
    let optics: IAutoMovieFilmOptics = SAMPLED;
    const camera: PanoramaCamera = new PanoramaCamera();
    const world: IWorld = open({ optics: (): IAutoMovieFilmOptics => optics }, camera);
    try {
      assert.equal(await world.sample(), undefined);
      assert.deepEqual([world.seeks, world.renders], [[1.25], []]);
      const faults = camera.userData.automovieDrawFaults as Record<
        string,
        { readonly code: string; readonly category?: string }
      >;
      assert.deepEqual(
        Object.values(faults).map(({ code, category }) => [code, category]),
        [["panorama-one-sample", "warning"]],
      );
      optics = OPTICS;
      assert.equal(await world.sample(), undefined);
      assert.equal(camera.userData.automovieDrawFaults, undefined);
    } finally {
      world.stages.dispose();
    }
  });

  test("gives each picture held layers of its own and keeps the stages when one is released", (): void => {
    const world: IWorld = open({ optics: (): IAutoMovieFilmOptics => OPTICS });
    try {
      const other: AutoMovieRenderDrawFilm.IHeldBeauty = world.stages.open();
      assert.notEqual(other.overlay, world.beauty.overlay);
      other.dispose();
      world.beauty.draw(world.raster);
      const target: THREE.WebGLRenderTarget = world.renders[0]!.target!;
      let released: number = 0;
      target.addEventListener("dispose", (): void => {
        ++released;
      });
      world.beauty.dispose();
      assert.equal(released, 0);
      world.stages.dispose();
      assert.equal(released, 1);
    } finally {
      world.stages.dispose();
    }
  });
});

interface IWorld {
  readonly stages: AutoMovieRenderDrawFilm.IStages;
  readonly beauty: AutoMovieRenderDrawFilm.IHeldBeauty;
  readonly subject: IAutoMovieRenderDrawScene;
  readonly renders: createFilmResponseRendererDouble.IRender[];
  readonly seeks: number[];

  /** The one second and raster drawn: 2 by 2 pixels an output pixel. */
  readonly raster: Parameters<AutoMovieRenderDrawFilm.IBeauty["draw"]>[0];

  /** Place that second and accumulate its samples. */
  readonly sample: (
    taken?: (drawn: number, of: number) => void,
  ) => Promise<IAutoMovieFilmOptics | undefined>;
}

/** Open the stages on a recording renderer, for a subject of one box. */
function open(
  extra: Pick<IAutoMovieRenderDrawScene, "optics" | "shading">,
  camera: THREE.Camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100),
): IWorld {
  const { renderer, renders } = createFilmResponseRendererDouble({
    toneMapping: THREE.NoToneMapping,
    exposure: 1,
  });
  const scene: THREE.Scene = new THREE.Scene();
  scene.add(
    new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()),
  );
  const seeks: number[] = [];
  const subject: IAutoMovieRenderDrawScene = {
    ...{ scene, camera, width: 32, height: 18, fps: 24, durationSeconds: 2 },
    seek: async (seconds: number): Promise<void> => {
      seeks.push(seconds);
    },
    dispose: (): void => {},
    ...extra,
  };
  const stages: AutoMovieRenderDrawFilm.IStages = openFilmStages(
    renderer as unknown as THREE.WebGLRenderer,
  );
  const beauty: AutoMovieRenderDrawFilm.IHeldBeauty = stages.open();
  const raster = {
    ...{ scene: subject, seconds: 1.25, width: 64, height: 36, supersample: 2 },
  };
  return {
    ...{ stages, beauty, subject, renders, seeks },
    raster: { ...raster, camera, sampled: undefined },
    sample: (taken) =>
      beauty.sample({
        ...raster,
        seek: subject.seek,
        camera: (): THREE.Camera => camera,
        ...(taken === undefined ? {} : { taken }),
      }),
  };
}

/** How many renders drew into a target with coverage samples in display colour. */
function multisampled({ renders }: IWorld): number {
  return renders.filter(
    ({ target }) =>
      target !== null &&
      target.samples > 1 &&
      target.texture.colorSpace === THREE.SRGBColorSpace,
  ).length;
}
