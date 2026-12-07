/**
 * Sample the part and root rigid transforms once per vertex and rotate the
 * model-space normal without shear.
 */
export const INSTANCED_TRACK_NORMAL: string = `
vec3 automovieTrackPartPos;
vec4 automovieTrackPartQuat;
vec3 automovieTrackRootPos;
vec4 automovieTrackRootQuat;
float automovieTrackCompression;
float automovieTrackChestIndex;
float automovieTrackChestDepth;
automovieSampleTrackActor(
  automovieTrackPartPos,
  automovieTrackPartQuat,
  automovieTrackRootPos,
  automovieTrackRootQuat,
  automovieTrackCompression,
  automovieTrackChestIndex,
  automovieTrackChestDepth
);
objectNormal = automovieQuatRotate(
  automovieTrackRootQuat,
  automovieQuatRotate(automovieTrackPartQuat, objectNormal)
);
`;
