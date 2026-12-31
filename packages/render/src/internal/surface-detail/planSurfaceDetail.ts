import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieSurfaceDetail,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareCameraLocal } from "../camera-projection/prepareCameraLocal";
import { prepareSphereSidePlanes } from "../camera-projection/prepareSphereSidePlanes";

/**
 * Choose each surface's level for one frame.
 *
 * An error of `d` metres at a depth covers `d` times the picture's height over the
 * height that the lens sees there: Luebke et al., "Level of Detail for 3D Graphics"
 * (2003), section 3.3, the screen-space error of a simplified mesh. It is taken at the
 * nearest place of the surface's sphere, now or where the present motion in the camera's
 * frame leads within the lookahead, so an approach or a turn raises the level early.
 *
 * A surface is in the picture when the sphere around its whole way within the lookahead
 * meets the view. It keeps every surface in the picture and may keep one just beside it.
 *
 * Going finer is free of delay and bound only by the number of changes in one call,
 * where the largest error goes first. Going coarser needs an error below a share of the
 * limit for some time, and takes one level at a time. A surface at the limit therefore
 * does not change back and forth.
 */
export function planSurfaceDetail(
  settings: IAutoMovieSurfaceDetail,
  { camera, items, previous, elapsed }: IAutoMovieSurfaceDetail.IProps,
): IAutoMovieSurfaceDetail.IPlan {
  const { pixels, lookahead, promotions, demotion } = settings;
  const { near, far, height, crop } = camera;
  const halfY: number = AutoMovieGeometryMath.tan(
    (camera.fovY * Math.PI) / 360,
  );
  const window: number = crop ? crop.bottom - crop.top : 1;
  const local: ReturnType<typeof prepareCameraLocal> = prepareCameraLocal(
    camera.camera,
  );
  const sides: ReturnType<typeof prepareSphereSidePlanes> =
    prepareSphereSidePlanes(halfY * camera.aspect, halfY, crop);
  /** Pixels that one metre takes at a depth. */
  function scaleAt(depth: number): number {
    return height / (2 * halfY * window * Math.max(near, depth));
  }
  /** Whether the sphere can be in the picture on its way. */
  function seen(
    center: IAutoMovieVector3,
    way: IAutoMovieVector3,
    radius: number,
  ): boolean {
    const middle: IAutoMovieVector3 = AutoMovieGeometryVector3.add(center, AutoMovieGeometryVector3.scale(way, 0.5));
    const reach: number = radius + AutoMovieGeometryVector3.length(way) / 2;
    const depth: number = -middle.z;
    return depth + reach >= near &&
      depth - reach <= far &&
      sides(middle, depth, reach);
  }

  const rows: IRow[] = items.map((given): IRow => {
    const { sphere: { center: world, radius } } = given;
    const center: IAutoMovieVector3 = local(world);
    const held: IAutoMovieSurfaceDetail.IItemState | undefined = previous && Object.hasOwn(previous.items, given.id)
      ? previous.items[given.id]
      : undefined;
    const way: IAutoMovieVector3 = held && elapsed > 0
      ? AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(center, held.center), lookahead / elapsed)
      : { x: 0, y: 0, z: 0 };
    return {
      given,
      center,
      visible: seen(center, way, radius),
      held,
      scale: scaleAt(-center.z - Math.max(0, way.z) - radius),
      level: Math.max(0, Math.min(held?.level ?? 0, given.levels.length - 1)),
      eased: 0,
    };
  });
  /** The coarsest level whose error stays within some pixels. The finest has none. */
  function coarsest(
    { given: { levels }, visible, scale }: IRow,
    limit: number,
  ): number {
    let level: number = Math.max(0, levels.length - 1);
    if (visible)
      while (level > 0 && levels[level]!.drift * scale > limit) --level;
    return level;
  }

  const rising: { row: IRow; level: number; error: number }[] = [];
  for (const row of rows) {
    const level: number = coarsest(row, pixels);
    if (!row.held) row.level = level;
    else if (level < row.level)
      rising.push({ row, level, error: row.given.levels[row.level]!.drift * row.scale });
    else if (
      row.level + 1 < row.given.levels.length &&
      (!row.visible ||
        row.given.levels[row.level + 1]!.drift * row.scale <=
          pixels * demotion.share)
    ) {
      row.eased = row.held.eased + elapsed;
      if (row.eased >= demotion.seconds) {
        ++row.level;
        row.eased = 0;
      }
    }
  }
  rising.sort(
    (a, b) => b.error - a.error || (a.row.given.id < b.row.given.id ? -1 : 1),
  );
  for (const { row, level } of rising.slice(0, promotions)) row.level = level;

  return {
    items: rows.map((
      { given: { id, levels, sphere: { radius } }, level, center, visible },
    ) => ({
      id,
      visible,
      projectedPixels: 2 * radius * scaleAt(-center.z),
      level,
      errorPixels: (levels[level]?.drift ?? 0) * scaleAt(-center.z - radius),
    })),
    state: { items: Object.fromEntries(rows.map((
      { given: { id }, level, eased, center },
    ) => [id, { level, eased, center }])) },
  };
}

/** One surface on the way to its level. */
interface IRow {
  readonly given: IAutoMovieSurfaceDetail.IItem;
  readonly center: IAutoMovieVector3;
  readonly visible: boolean;
  /** Pixels that one metre takes at the surface's nearest place within the lookahead. */
  readonly scale: number;
  readonly held: IAutoMovieSurfaceDetail.IItemState | undefined;
  level: number;
  eased: number;
}
