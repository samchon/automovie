/** Rotate the model-space normal by the sampled part and root, without shear. */
export const INSTANCED_TRACK_NORMAL: string = `
objectNormal = automovieQuatRotate(
  automovieTrackRootQuat,
  automovieQuatRotate(automovieTrackPartQuat, objectNormal)
);
`;
