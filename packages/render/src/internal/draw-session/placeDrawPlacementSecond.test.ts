import type { IAutoMovieInspectionRequest } from "@automovie/interface";
import * as THREE from "three";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { parseInspectionRequest } from "../inspection-identity/parseInspectionRequest";
import { createDrawPlacement } from "./createDrawPlacement";
import type { IDrawPlacement } from "./IDrawPlacement";
import { placeDrawPlacementSecond } from "./placeDrawPlacementSecond";

function placement(journal: string[], reuses: boolean): IDrawPlacement {
  const subject: IAutoMovieRenderDrawScene = {
    scene: new THREE.Scene(),
    camera: new THREE.PerspectiveCamera(),
    durationSeconds: 2,
    fps: 24,
    width: 320,
    height: 180,
    seek: async (seconds: number): Promise<void> => {
      journal.push(`seek ${seconds}`);
    },
    dispose: (): void => {},
  };
  return createDrawPlacement("hero", subject, { localClippingEnabled: false }, reuses);
}

const plain: IAutoMovieInspectionRequest = parseInspectionRequest((): undefined => undefined);

test("a reusing placement keeps a standing second for the next pass and still observes it", async (): Promise<void> => {
  const journal: string[] = [];
  const at: IDrawPlacement = placement(journal, true);
  const observed: number[] = [];
  for (let pass: number = 0; pass < 3; ++pass)
    await placeDrawPlacementSecond(at, plain, 1, undefined, (): void => {
      observed.push(pass);
    });
  assert.deepEqual(journal, ["seek 1"]);
  assert.deepEqual(observed, [0, 1, 2]);
});

test("any other placement, another second or a non-reusing placement seeks again", async (): Promise<void> => {
  const journal: string[] = [];
  const at: IDrawPlacement = placement(journal, true);
  await placeDrawPlacementSecond(at, plain, 1, undefined);
  await at.scene.seek(0.5);
  await placeDrawPlacementSecond(at, plain, 1, undefined);
  await placeDrawPlacementSecond(at, plain, 1.5, undefined);
  assert.deepEqual(journal, ["seek 1", "seek 0.5", "seek 1", "seek 1.5"]);

  const plainJournal: string[] = [];
  const stock: IDrawPlacement = placement(plainJournal, false);
  await placeDrawPlacementSecond(stock, plain, 1, undefined);
  await placeDrawPlacementSecond(stock, plain, 1, undefined);
  assert.deepEqual(plainJournal, ["seek 1", "seek 1"]);
});
