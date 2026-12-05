import type * as THREE from "three";

import { createRecordedFilmSubject } from "../../../../../test/src/features/internal/createRecordedFilmSubject";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { AutoMovieInspectorTransition } from "./AutoMovieInspectorTransition";
import { readInspectorAddress } from "./readInspectorAddress";

describe("AutoMovieInspectorTransition", (): void => {
  test("places the zero-weight live layer at a fade's midpoint and clears without a paint", async (): Promise<void> => {
    // A one-second fade from output 1 s shows black at 1.5 s.
    const fade: createRecordedFilmSubject.IDouble = createRecordedFilmSubject({
      transition: { kind: "fade", duration: 1 },
      seekShot: true,
      optics: false,
    });
    const clearing: string[] = [];
    const compositor: Pick<THREE.WebGLRenderer, "setRenderTarget" | "clear"> = {
      setRenderTarget: (target: Parameters<THREE.WebGLRenderer["setRenderTarget"]>[0]): void => {
        if (target === null) clearing.push("default target");
      },
      clear: (): void => {
        clearing.push("clear");
      },
    };
    const paint = (): void => {
      clearing.push("paint");
    };
    const transition: AutoMovieInspectorTransition = new AutoMovieInspectorTransition();
    try {
      await transition.place({
        name: "film",
        instance: fade.subject,
        request: readInspectorAddress("at=1.5").inspection,
        compositor: compositor as THREE.WebGLRenderer,
        seconds: 1.5,
        paint,
      });
      assert.equal(transition.finish(paint), true);
      assert.ok(!transition.byShot);
      assert.deepEqual(fade.calls, [{ name: "seek", shot: null, numbers: [1.5] }]);
      assert.deepEqual(clearing, ["default target", "clear"]);
    } finally {
      transition.dispose();
    }
  });
});
