import type {
  IAutoMovieDialogueMouths,
  IAutoMovieDialogueMouthTrack,
} from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderDrawScene } from "../../draw/IAutoMovieRenderDrawScene";
import { createDrawPlacement } from "./createDrawPlacement";
import type { IDrawPlacement } from "./IDrawPlacement";
import { speakDrawPlacement } from "./speakDrawPlacement";

describe("speakDrawPlacement", (): void => {
  const track: IAutoMovieDialogueMouthTrack = {
    fps: 24,
    lines: [
      {
        line: "ann-1",
        actor: "ann",
        startFrame: 10,
        endFrame: 13,
        jaw: [0, 6, 12],
        ranges: null,
      },
    ],
  };

  function subject(
    speak?: (mouths: IAutoMovieDialogueMouths) => void,
  ): IAutoMovieRenderDrawScene {
    return {
      scene: new THREE.Scene(),
      camera: new THREE.PerspectiveCamera(),
      durationSeconds: 1,
      fps: 24,
      width: 320,
      height: 180,
      seek: async (): Promise<void> => {},
      dispose: (): void => {},
      ...(speak === undefined ? {} : { speak }),
    };
  }

  test("hands a speaking subject the recording mouths of the track", (): void => {
    let handed: IAutoMovieDialogueMouths | null = null;
    const placement: IDrawPlacement = createDrawPlacement(
      "hero",
      subject((mouths: IAutoMovieDialogueMouths): void => {
        handed = mouths;
      }),
      { localClippingEnabled: false },
    );
    speakDrawPlacement(placement, track);
    assert.notEqual(placement.spoken, null);
    assert.equal(handed, placement.spoken?.mouths);
    assert.equal(placement.spoken?.mouths.jaw("ann", 11 / 24), 6);
    assert.equal(placement.spoken?.read.get("ann")?.jaw, 6);
  });

  test("keeps no record for a subject that cannot speak", (): void => {
    const placement: IDrawPlacement = createDrawPlacement("hero", subject(), {
      localClippingEnabled: false,
    });
    speakDrawPlacement(placement, track);
    assert.equal(placement.spoken, null);
  });
});
