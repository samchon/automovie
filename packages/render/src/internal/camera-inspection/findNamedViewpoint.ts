import type { IAutoMovieRenderViewerViewpoint } from "../../scene/camera/IAutoMovieRenderViewerViewpoint";
import { INSPECTION_NAMED_VIEWPOINTS } from "./INSPECTION_NAMED_VIEWPOINTS";
import { VIEWPOINT_MARGIN } from "./VIEWPOINT_MARGIN";

/**
 * The viewpoint a name stands for: one of the named list, or its angles in
 * degrees written as `az30-el-15` or `az30-el-15-roll90`. A turntable plan's own
 * ids, which write a minus as `n`, are such names.
 */
export function findNamedViewpoint(
  name: string,
): IAutoMovieRenderViewerViewpoint | undefined {
  const angles: RegExpExecArray | null = ANGLES.exec(name);
  if (angles !== null) {
    const [azimuthDeg, elevationDeg, rollDeg]: number[] = angles
      .slice(1)
      .map((text: string | undefined): number =>
        Number((text ?? "0").replace("n", "-")),
      );
    return Math.abs(elevationDeg!) > 90
      ? undefined
      : {
          id: name,
          azimuthDeg: azimuthDeg!,
          elevationDeg: elevationDeg!,
          distanceFactor: VIEWPOINT_MARGIN,
          rollDeg: rollDeg!,
        };
  }
  return INSPECTION_NAMED_VIEWPOINTS.find(
    ({ id }: IAutoMovieRenderViewerViewpoint): boolean => id === name,
  );
}

const ANGLES: RegExp =
  /^az([-n]?\d+(?:\.\d+)?)-el([-n]?\d+(?:\.\d+)?)(?:-roll([-n]?\d+(?:\.\d+)?))?$/u;
