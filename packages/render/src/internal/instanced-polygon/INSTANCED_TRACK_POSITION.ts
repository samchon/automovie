/**
 * Place the bind-local vertex by the already-sampled part and root rigid
 * transforms, applying chest compression along the chest part's +X axis when
 * active.
 */
export const INSTANCED_TRACK_POSITION: string = `
vec3 automovieLocalPos = transformed;
vec3 automoviePlacedPartPos = automovieTrackPartPos;
if (
  automovieTrackChestDepth > 0.0 &&
  automovieTrackCompression > 0.0 &&
  abs(automoviePart - automovieTrackChestIndex) < 0.5
) {
  float c = clamp(automovieTrackCompression, 0.0, automovieTrackChestDepth);
  automovieLocalPos.x *= (automovieTrackChestDepth - c) / automovieTrackChestDepth;
  vec3 chestForward = automovieQuatRotate(automovieTrackPartQuat, vec3(1.0, 0.0, 0.0));
  automoviePlacedPartPos -= (c * 0.5) * chestForward;
}
vec3 automovieActorPos =
  automoviePlacedPartPos + automovieQuatRotate(automovieTrackPartQuat, automovieLocalPos);
transformed =
  automovieTrackRootPos + automovieQuatRotate(automovieTrackRootQuat, automovieActorPos);
`;
