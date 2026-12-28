/**
 * Draw a picture that reads no shadow, such as depths, normals or sides, without
 * drawing the shadow maps for it.
 *
 * Maps that were asked for stay asked for, so the next lit picture draws them.
 */
export function withoutShadowMaps(
  renderer: {
    readonly shadowMap: { autoUpdate: boolean; needsUpdate?: boolean };
  },
  draw: () => void,
): void {
  const { shadowMap }: typeof renderer = renderer;
  const { autoUpdate }: typeof shadowMap = shadowMap;
  const asked: boolean = shadowMap.needsUpdate === true;
  shadowMap.autoUpdate = false;
  if (asked) shadowMap.needsUpdate = false;
  try {
    draw();
  } finally {
    shadowMap.autoUpdate = autoUpdate;
    if (asked) shadowMap.needsUpdate = true;
  }
}
