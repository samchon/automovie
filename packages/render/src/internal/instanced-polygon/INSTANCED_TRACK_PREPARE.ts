/** Sample the part and root rigid transforms once for the vertex. */
export const INSTANCED_TRACK_PREPARE: string = `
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
`;
