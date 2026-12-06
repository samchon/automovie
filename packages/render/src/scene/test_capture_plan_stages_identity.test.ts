import type {
  IAutoMovieCaptureCell,
  IAutoMovieCapturePlan,
  IAutoMovieCaptureSubject,
  IAutoMovieInspectionDrawable,
  IAutoMovieModel,
  IAutoMovieTransform,
} from "@automovie/interface";
import {
  AutoMovieRenderCapture,
  AutoMovieRenderInspection,
  AutoMovieRenderInspectionPalette,
  AutoMovieRenderSceneLayout,
  AutoMovieRenderThreeKind,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderInspectionHandle,
  type IAutoMovieRenderModelObject,
} from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

import { describeDrawScene } from "../internal/draw-session/describeDrawScene";
import { InspectionScene } from "../../../../tooling/test-runner/src/support/render/InspectionScene";
import { createModel } from "../../../../tooling/test-runner/src/support/engine/createModel";
import { primitivePart } from "../../../../tooling/test-runner/src/support/engine/primitivePart";
import { singleMaterial } from "../../../../tooling/test-runner/src/support/render/singleMaterial";
import { throwsError } from "../../../../tooling/test-runner/src/support/throwsError";

/** Two metres up, unrotated and unscaled. */
const RAISED: IAutoMovieTransform = {
  translation: { x: 0, y: 2, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

/**
 * A staged model given display names still matches the stable ids its build-up
 * names it by, as a lineage subject id names it.
 *
 * Scenarios:
 *
 * 1. A model `shed` named `Garden shed`, with a part `slab` named `Concrete slab`
 *    and an unnamed part `roof`, is described with one drawable per drawn part
 *    at its display path, each listing the identity path the ids give it.
 * 2. A build-up naming `shed/slab` and `shed/roof` is planned under
 *    `stages=color`: the foundation cell hides `shed/roof` and colours
 *    `shed/slab` in the first stage colour. The same subject without the
 *    identity paths is refused for parts matching no drawn object.
 * 3. That cell's request, applied to the built scene, hides the roof mesh and
 *    colours the slab mesh, so the ids reach the drawn objects.
 * 4. Display-name patterns keep their meaning, `hide=Garden shed/roof` and
 *    `hide=Concrete slab` each hide their mesh, and a pattern matching neither
 *    a name nor an id is still refused.
 */
export function test_capture_plan_stages_identity(): void {
  const model: IAutoMovieModel = {
    ...createModel(null),
    id: "shed",
    name: "Garden shed",
    parts: [
      {
        ...primitivePart("slab", {
          type: "box",
          width: 2,
          height: 0.2,
          depth: 2,
        }),
        name: "Concrete slab",
      },
      primitivePart(
        "roof",
        { type: "box", width: 2.4, height: 0.4, depth: 2.4 },
        RAISED,
      ),
    ],
  };
  const built: IAutoMovieRenderModelObject =
    AutoMovieRenderSceneLayout.buildModel(model);
  const slab: THREE.Mesh = built.parts.get("slab")! as THREE.Mesh;
  const roof: THREE.Mesh = built.parts.get("roof")! as THREE.Mesh;
  const scene: THREE.Scene = new THREE.Scene();
  scene.add(built.object);
  scene.updateMatrixWorld(true);
  const draw: IAutoMovieRenderDrawScene = {
    scene,
    camera: new THREE.PerspectiveCamera(),
    durationSeconds: 2,
    fps: 30,
    width: 32,
    height: 18,
    buildup: {
      stages: [
        { id: "foundation", label: "foundation" },
        { id: "roof", label: "roof" },
      ],
      parts: [
        { pattern: "shed/slab", enters: "foundation", leaves: null },
        { pattern: "shed/roof", enters: "roof", leaves: null },
      ],
    },
    seek: async (): Promise<void> => {},
    dispose: (): void => {},
  };

  // 1. Drawables at display paths with their identity paths.
  const subject: IAutoMovieCaptureSubject = describeDrawScene("shed", draw);
  TestValidator.equals(
    "drawables carry identity paths",
    subject.drawables.map(
      (drawable: IAutoMovieInspectionDrawable): [string, string[] | null] => [
        drawable.path,
        drawable.identities ?? null,
      ],
    ),
    [
      ["Garden shed/Concrete slab", ["shed/slab"]],
      ["Garden shed/roof", ["shed/roof"]],
    ],
  );

  // 2. The build-up is admitted by identity and staged.
  function plan(of: IAutoMovieCaptureSubject): IAutoMovieCapturePlan {
    return AutoMovieRenderCapture.plan({
      request: AutoMovieRenderCapture.parsePlanRequest(
        new URLSearchParams("at=1&shade=clay&stages=color"),
      ),
      subject: of,
      cuts: [],
    });
  }
  const blue: number = AutoMovieRenderInspectionPalette.stage[0]!.color;
  const foundation: IAutoMovieCaptureCell = plan(subject).cells[0]!;
  TestValidator.equals(
    "the foundation cell hides and colours by id",
    [foundation.stage?.id, foundation.request.hide, foundation.request.color],
    ["foundation", ["shed/roof"], [{ pattern: "shed/slab", color: blue }]],
  );
  TestValidator.predicate(
    "without identity paths the ids match no drawn object",
    throwsError(
      () =>
        plan({
          ...subject,
          drawables: subject.drawables.map(
            ({
              identities: _identities,
              ...drawable
            }: IAutoMovieInspectionDrawable): IAutoMovieInspectionDrawable =>
              drawable,
          ),
        }),
      "match no drawn object: shed/slab, shed/roof",
    ),
  );

  // 3. The cell's request reaches the drawn meshes.
  const staged: IAutoMovieRenderInspectionHandle =
    AutoMovieRenderInspection.apply({ scene, request: foundation.request });
  const material: THREE.Material = singleMaterial(slab.material);
  TestValidator.equals(
    "the roof is hidden and the slab coloured",
    [
      roof.layers.mask,
      slab.layers.mask !== 0,
      AutoMovieRenderThreeKind.isMeshLambertMaterial(material)
        ? material.color.getHex()
        : null,
    ],
    [0, true, blue],
  );
  staged.restore();

  // 4. Display names keep their meaning.
  function hides(pattern: string, mesh: THREE.Mesh): boolean {
    const handle: IAutoMovieRenderInspectionHandle =
      AutoMovieRenderInspection.apply({
        scene,
        request: InspectionScene.ask({ hide: [pattern] }),
      });
    const hidden: boolean = mesh.layers.mask === 0;
    handle.restore();
    return hidden;
  }
  TestValidator.equals(
    "display paths still hide",
    [hides("Garden shed/roof", roof), hides("Concrete slab", slab)],
    [true, true],
  );
  TestValidator.error("a pattern matching no name or id", (): void => {
    AutoMovieRenderInspection.apply({
      scene,
      request: InspectionScene.ask({ hide: ["shed/door"] }),
    });
  });
}
