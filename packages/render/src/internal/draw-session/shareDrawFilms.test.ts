import type { IAutoMovieInspectionPass } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { describe, test } from "vitest";

import { AutoMovieRenderDraw } from "../../draw/AutoMovieRenderDraw";
import { AutoMovieRenderDrawFilm } from "../../draw/AutoMovieRenderDrawFilm";
import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { BEAUTY_PASS } from "../render-passes/BEAUTY_PASS";
import { CLAY_PASS } from "../render-passes/CLAY_PASS";
import { DEPTH_PASS } from "../render-passes/DEPTH_PASS";
import { createRecordedFilmSubject } from "../test/render/createRecordedFilmSubject";

const VALUES: IAutoMovieInspectionPass.IValues = {};

describe("shareDrawFilms", (): void => {
  test("places a layer once for every picture and draws and holds it in each that composites", async (): Promise<void> => {
    const world: IWorld = prepare(1.25);
    const pictures = [BEAUTY_PASS, DEPTH_PASS, CLAY_PASS].map((pass) =>
      world.open(pass, pass !== DEPTH_PASS),
    );
    const shared = await AutoMovieRenderDrawFilm.share(pictures);
    assert.deepEqual(world.steps, [
      ...["beauty beauty", "beauty hold 1", "clay surface", "clay hold 1"],
    ]);
    // Shot B is live from 1 s, and no picture averages samples of its optics.
    assert.deepEqual(
      world.film.calls.map(({ name, numbers }) => [name, ...numbers]),
      [["seek", 1.25], ["beforeDraw", 1.25]],
    );
    world.steps.length = 0;
    for (const picture of shared) {
      assert.ok(picture.success);
      picture.draw(new THREE.PerspectiveCamera());
    }
    assert.deepEqual(world.steps, [
      ...["beauty beauty", "beauty hold 0", "beauty composite 0@0.75 1@0.25"],
      "depth surface",
      ...["clay surface", "clay hold 0", "clay composite 0@0.75 1@0.25"],
    ]);
  });

  test("gives a picture that cannot draw a layer its error and goes on with the others", async (): Promise<void> => {
    const world: IWorld = prepare(1.25);
    const failure: Error = new Error("the program did not compile");
    const [broken, clay] = await AutoMovieRenderDrawFilm.share([
      world.open(BEAUTY_PASS, true, failure),
      world.open(CLAY_PASS, true),
    ]);
    assert.deepEqual(broken, { success: false, error: failure });
    assert.equal(clay!.success, true);
    assert.deepEqual(world.steps, ["clay surface", "clay hold 1"]);
  });

  test("rejects when a placement fails", async (): Promise<void> => {
    const world: IWorld = prepare(1.25);
    const failure: Error = new Error("the scene could not be placed");
    world.film.subject.seek = async (): Promise<void> => {
      throw failure;
    };
    await assert.rejects(
      AutoMovieRenderDrawFilm.share([world.open(BEAUTY_PASS, true)]),
      (error: unknown): boolean => error === failure,
    );
    assert.deepEqual(world.steps, []);
  });

  test("places nothing for pictures of one shot", async (): Promise<void> => {
    const world: IWorld = prepare(0.5);
    const shared = await AutoMovieRenderDrawFilm.share([
      world.open(BEAUTY_PASS, true),
      world.open(CLAY_PASS, true),
    ]);
    assert.deepEqual(shared.map(({ success }) => success), [true, true]);
    assert.deepEqual([world.film.calls, world.steps], [[], []]);
  });
});

interface IWorld {
  /** The film with what was placed of it. */
  readonly film: createRecordedFilmSubject.IDouble;

  /** What each picture drew and held, after the id of its pass. */
  readonly steps: string[];

  /** Create a picture of the prepared second, which throws `failure` if given. */
  readonly open: (
    pass: IAutoMovieRenderPass,
    film: boolean,
    failure?: Error,
  ) => AutoMovieRenderDrawFilm<AutoMovieRenderDrawFilm.IRenderer>;
}

/** Prepare a second of a film whose shots cross-dissolve from 1 s to 2 s. */
function prepare(seconds: number): IWorld {
  const film: createRecordedFilmSubject.IDouble = createRecordedFilmSubject({
    transition: { kind: "crossDissolve", duration: 1 },
    ...{ seekShot: true, optics: true },
  });
  const steps: string[] = [];
  const picture: AutoMovieRenderDraw.IPreparedPicture =
    AutoMovieRenderDraw.preparePicture("film", film.subject, seconds);
  return {
    film,
    steps,
    open: (pass, mixes, failure) => {
      function record(what: string): void {
        if (failure !== undefined) throw failure;
        steps.push(`${pass.id} ${what}`);
      }
      return new AutoMovieRenderDrawFilm<AutoMovieRenderDrawFilm.IRenderer>(
        {
          name: "film",
          scene: film.subject,
          renderer: {
            toneMapping: THREE.NoToneMapping,
            toneMappingExposure: 1,
            autoClear: true,
            shadowMap: { autoUpdate: true },
            getRenderTarget: (): null => null,
            setRenderTarget: (): void => {},
            render: (): void => {},
            clear: (): void => {},
          },
          beauty: {
            sample: async (): Promise<undefined> => {
              throw new Error("a shared picture samples no layer");
            },
            draw: (): void => record("beauty"),
            plate: (): void => record("plate"),
            hold: (slot: number): void => record(`hold ${slot}`),
            composite: (layers): void =>
              record(
                `composite ${layers.map((layer) => `${"slot" in layer ? layer.slot : "colour"}@${layer.weight}`).join(" ")}`,
              ),
          },
          ...{ pass, values: VALUES, seconds, width: 64, height: 36 },
          surface: (): void => record("surface"),
          ...{ transparent: false, film: mixes },
          camera: (): THREE.Camera => film.subject.camera,
          configureRaster: (): void => {},
          restore: (): void => {},
        },
        picture,
      );
    },
  };
}
