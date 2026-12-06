import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import type { IAutoMovieRenderDrawSubject } from "../../draw/IAutoMovieRenderDrawSubject";
import type { IAutoMovieRenderFilm } from "../../film/IAutoMovieRenderFilm";
import { selectFilmSubjects } from "./selectFilmSubjects";

function film(durationSeconds: number): IAutoMovieRenderFilm {
  return {
    durationSeconds,
    fps: 24,
    create: async () => ({
      scene: new THREE.Scene(),
      camera: new THREE.PerspectiveCamera(),
      seek: (): void => {},
      dispose: (): void => {},
    }),
  };
}

describe("selectFilmSubjects", (): void => {
  test("keys one subject per film, each mounting its own film", async (): Promise<void> => {
    const subjects: Readonly<Record<string, IAutoMovieRenderDrawSubject>> = selectFilmSubjects({
      short: film(2),
      long: film(9),
    })(undefined);
    assert.deepEqual(Object.keys(subjects), ["short", "long"]);
    const short: IAutoMovieRenderDrawScene | undefined = await subjects.short?.create();
    const long: IAutoMovieRenderDrawScene | undefined = await subjects.long?.create();
    assert.deepEqual([short?.durationSeconds, long?.durationSeconds], [2, 9]);
  });

  test("builds a fresh record on each call and none for no films", (): void => {
    // The factory ignores its host props, so any value selects the same films.
    const factory = selectFilmSubjects({ only: film(1) });
    assert.notEqual(factory(undefined), factory(undefined));
    assert.deepEqual(Object.keys(factory({ host: "viewer" })), ["only"]);
    assert.deepEqual(selectFilmSubjects({})(undefined), {});
  });
});
