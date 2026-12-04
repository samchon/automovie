import { AutoMovieEngineKinematics } from "@automovie/engine";
import { AutoMovieIngestDocument } from "@automovie/ingest";
import {
  IAutoMovieBone,
  type IAutoMovieResolvedBone,
} from "@automovie/interface";
import { Document, Node as GLTFNode } from "@gltf-transform/core";
import { TestValidator } from "../../support/TestValidator";

import { namedFacts, nclose, vclose } from "../../features/internal/predicates";
import { test12ValuesClose } from "../../features/internal/test12ValuesClose";

/**
 * Resolve local rest transforms from an imported glTF rig in the Engine.
 *
 * A translated helper places the spine at y = 1.15 m in world space.
 * A 90-degree rotation through a helper rolls the imported rest orientation
 * and places the spine 0.2 m left of the hips.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Calls Ingest skeleton mapping and Engine forward kinematics, comparing composed helper transforms and final bone positions.
 * @evidence contracts/development/testing.md#independent-expectations The authored offsets and 90-degree Z rotation determine the local and world values by rigid transform arithmetic.
 * @evidence contracts/development/common.md#meaningful-documentation The two fixtures check distinct translation and rotation through an unmapped ancestor.
 */
export function test_ingest_humanoid_skeleton(): void {
  // A translated helper's offset survives into the emitted rest
  function restPose(id: string): {
    skeleton: string;
    root: null;
    joints: never[];
  } {
    return {
      skeleton: id,
      root: null,
      joints: [],
    };
  }
  function worldOf(
    skeleton: { id: string; bones: IAutoMovieBone[] },
    bone: string,
  ): IAutoMovieResolvedBone {
    return AutoMovieEngineKinematics.prepareResolvePose(skeleton)(
      restPose(skeleton.id),
    ).find((r: IAutoMovieResolvedBone): boolean => r.bone === bone)!;
  }

  const shifted: Document = new Document();
  const sHips: GLTFNode = shifted.createNode("Hips").setTranslation([0, 1, 0]);
  const sHelper: GLTFNode = shifted
    .createNode("Helper")
    .setTranslation([0, 0.1, 0]);
  const sSpine: GLTFNode = shifted
    .createNode("Spine")
    .setTranslation([0, 0.05, 0]);
  sHips.addChild(sHelper);
  sHelper.addChild(sSpine);
  shifted.createSkin("skin").addJoint(sHips).addJoint(sHelper).addJoint(sSpine);
  shifted.createScene().addChild(sHips);
  const shiftedSkel: import("@automovie/interface").IAutoMovieSkeleton =
    AutoMovieIngestDocument.humanoidSkeleton(shifted, "shifted")!;
  TestValidator.predicate(
    "a translated helper's offset composes into the child's rest",
    nclose(find(shiftedSkel.bones, "spine").rest.translation.y, 0.15),
  );
  TestValidator.predicate(
    "FK places the spine beyond the helper offset",
    vclose(worldOf(shiftedSkel, "spine").worldPosition, {
      x: 0,
      y: 1.15,
      z: 0,
    }),
  );

  // A rotated helper rolls the child's offset and rest rotation
  const sq: number = Math.SQRT1_2;
  const rolled: Document = new Document();
  const rHips: GLTFNode = rolled.createNode("Hips").setTranslation([0, 1, 0]);
  const rHelper: GLTFNode = rolled
    .createNode("Roll")
    .setRotation([0, 0, sq, sq]);
  const rSpine: GLTFNode = rolled
    .createNode("Spine")
    .setTranslation([0, 0.2, 0]);
  rHips.addChild(rHelper);
  rHelper.addChild(rSpine);
  rolled.createSkin("skin").addJoint(rHips).addJoint(rHelper).addJoint(rSpine);
  rolled.createScene().addChild(rHips);
  const rolledSkel: import("@automovie/interface").IAutoMovieSkeleton =
    AutoMovieIngestDocument.humanoidSkeleton(rolled, "rolled")!;
  const rolledSpine: IAutoMovieBone = find(rolledSkel.bones, "spine");
  TestValidator.predicate(
    "a rotated helper rotates the child's rest offset and rolls its rotation",
    test12ValuesClose(
      namedFacts([
        [
          "vcloseRolledSpineRest",
          (): boolean =>
            vclose(rolledSpine.rest.translation, { x: -0.2, y: 0, z: 0 }),
        ],
        [
          "ncloseRolledSpineRest",
          (): boolean => nclose(rolledSpine.rest.rotation.z, sq),
        ],
        [
          "ncloseRolledSpineRest2",
          (): boolean => nclose(rolledSpine.rest.rotation.w, sq),
        ],
      ]),
      {
        vcloseRolledSpineRest: true,
        ncloseRolledSpineRest: true,
        ncloseRolledSpineRest2: true,
      },
    ),
  );
  TestValidator.predicate(
    "FK lands the rolled spine beside the hips",
    vclose(worldOf(rolledSkel, "spine").worldPosition, { x: -0.2, y: 1, z: 0 }),
  );
}

function find(bones: IAutoMovieBone[], bone: string): IAutoMovieBone {
  const b: IAutoMovieBone | undefined = bones.find(
    (x: IAutoMovieBone): boolean => x.bone === bone,
  );
  if (b === undefined) throw new Error(`bone ${bone} missing`);
  return b;
}
