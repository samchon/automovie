import { AutoMovieGeometrySkinning } from "@automovie/geometry";
import * as THREE from "three";

import type { ISkinPose } from "./ISkinPose";
import type { ISkinPoseMesh } from "./ISkinPoseMesh";

/**
 * Open the CPU pose of a skinned mesh with nothing cached, so the first
 * query reads the skin, writes the joint table and poses every vertex.
 */
export function createSkinPose(mesh: ISkinPoseMesh): ISkinPose {
  return {
    mesh,
    posed: new Float32Array(0),
    extent: new THREE.Box3(),
    radius: 0,
    reach: { shortest: 1, rest: 0, side: 0 },
    rounded: false,
    padding: 0,
    bodyError: 0,
    certain: { picture: true, body: true },
    skin: null,
    restPosition: null,
    rest: new THREE.Sphere(),
    paletteMethod: null,
    paletteSkeleton: null,
    palettePending: true,
    palette: new Float64Array(0),
    matrices: new Float64Array(0),
    posePosition: null,
    poseMorphs: [],
    poseMorphsRelative: false,
    poseSparseMorphLayout: null,
    poseSparseMorphVersion: -1,
    poseSparseMorphWeights: [],
    enclosure: undefined,
    envelope: new THREE.Sphere(),
    envelopeMorphMargin: 0,
    envelopeWorkspace: {
      geometry: AutoMovieGeometrySkinning.createSkinEnvelopeWorkspace(),
      point: new THREE.Vector3(),
      box: new THREE.Box3(),
    },
    jointMatrix: new THREE.Matrix4(),
    jointRotation: new THREE.Quaternion(),
    sparseMorphRadii: null,
    stockMorphRadii: new Map(),
  };
}
