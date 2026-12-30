import type { IClearanceConvex } from "./IClearanceConvex";

/** Use the original support points and wall planes after moving the origin into the pose. */
export function localConvex(body: IClearanceConvex): IClearanceConvex {
  const { solid, corners } = body;
  if (!corners.local) return body;
  return {
    ...body,
    solid: {
      ...solid,
      transform: { ...solid.transform, position: { x: 0, y: 0, z: 0 } },
    },
    corners: corners.local,
  };
}
