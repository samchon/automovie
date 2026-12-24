import { FRAME } from "./FRAME";
import type { IFlowSurface } from "./IFlowSurface";
import { turnInto } from "./turnInto";

/**
 * Read a surface from a link. A carrier that turns takes the fluid along, so its own
 * speed at the place is that of the fluid.
 *
 * @param surface The frame whose XZ plane is the surface.
 * @param links Frames of the links.
 */
export function readFlowSurface(
  surface: Float64Array,
  links: Float64Array,
  link: number,
): IFlowSurface {
  const at: number = FRAME * link;
  const [x, y, z]: [number, number, number] = [
    links[at] - surface[0],
    links[at + 1] - surface[1],
    links[at + 2] - surface[2],
  ];
  const [wx, wy, wz]: [number, number, number] = [
    surface[15],
    surface[16],
    surface[17],
  ];
  return {
    normal: turnInto(links, at, surface[4], surface[7], surface[10]),
    height: x * surface[4] + y * surface[7] + z * surface[10],
    speed: turnInto(
      links,
      at,
      links[at + 12] - surface[12] - (wy * z - wz * y),
      links[at + 13] - surface[13] - (wz * x - wx * z),
      links[at + 14] - surface[14] - (wx * y - wy * x),
    ),
    turning: turnInto(
      links,
      at,
      links[at + 15] - wx,
      links[at + 16] - wy,
      links[at + 17] - wz,
    ),
  };
}
