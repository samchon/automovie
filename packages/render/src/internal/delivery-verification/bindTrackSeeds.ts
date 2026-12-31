import type {
  IAutoMovieDrawnPass,
  IAutoMovieDrawnSurfacePoint,
  IAutoMovieInspectionPickHit,
  IAutoMovieResult,
  IAutoMovieTrackSeed,
  IAutoMovieVideoEncodingError,
} from "@automovie/interface";

import type { AutoMovieRenderDrawSession } from "../../draw/AutoMovieRenderDrawSession";
import { refuseVideoEncoding } from "../video-rendering/refuseVideoEncoding";
import { videoBackendFailure } from "../video-rendering/videoBackendFailure";

/**
 * Read the surface point each seed names, in seed order, before the film is
 * drawn. Seeds of one frame share one draw.
 *
 * A seed takes the nearest opaque surface under it, because that is what the
 * picture shows there. A seed over nothing opaque is refused, so every track a
 * render records has an owner.
 */
export async function bindTrackSeeds(
  session: Pick<AutoMovieRenderDrawSession, "frame">,
  seeds: readonly IAutoMovieTrackSeed[],
  times: readonly number[] | { readonly length: number; at(index: number): number },
): Promise<
  IAutoMovieResult<IAutoMovieDrawnSurfacePoint[], IAutoMovieVideoEncodingError, null>
> {
  const timeAt = (frame: number): number | undefined =>
    frame >= 0 && frame < times.length && Number.isInteger(frame)
      ? Array.isArray(times)
        ? times[frame]
        : times.at(frame)
      : undefined;
  const frames: Map<number, number[]> = new Map();
  const ids: Set<string> = new Set();
  for (const [index, seed] of seeds.entries()) {
    let reason: string;
    if (seed.id.trim() === "") reason = `Track ${index} has a blank id`;
    else if (ids.has(seed.id)) reason = `Track "${seed.id}" is named twice`;
    else if (timeAt(seed.frame) === undefined)
      reason =
        `Track "${seed.id}" starts at frame ${seed.frame}, outside the film's ${times.length} frames`;
    else if (!isFraction(seed.u) || !isFraction(seed.v))
      reason =
        `Track "${seed.id}" starts at ${seed.u}:${seed.v}, outside the picture`;
    else {
      ids.add(seed.id);
      const shared: number[] | undefined = frames.get(seed.frame);
      if (shared === undefined) frames.set(seed.frame, [index]);
      else shared.push(index);
      continue;
    }
    return refuse(index, seed, reason);
  }

  const points: IAutoMovieDrawnSurfacePoint[] = [];
  for (const [frame, members] of frames) {
    const seconds: number = timeAt(frame)!;
    let pictures: IAutoMovieDrawnPass[];
    try {
      pictures = await session.frame(
        seconds,
        ["mask"],
        "delivery",
        undefined,
        undefined,
        {
          pick: members.map((index: number): { u: number; v: number } => ({
            u: seeds[index]!.u,
            v: seeds[index]!.v,
          })),
        },
      );
    } catch (cause: unknown) {
      return {
        success: false,
        value: null,
        errors: [
          videoBackendFailure("draw", "$input.session.frame", cause, seconds),
        ],
      };
    }
    for (const [slot, index] of members.entries()) {
      const seed: IAutoMovieTrackSeed = seeds[index]!;
      const hit: IAutoMovieInspectionPickHit | undefined = pictures[0]?.picks?.[
        slot
      ]?.hits.find(({ opaque }: IAutoMovieInspectionPickHit): boolean => opaque);
      if (hit === undefined)
        return refuse(
          index,
          seed,
          `Track "${seed.id}" finds no opaque surface at ${seed.u}:${seed.v} of frame ${frame}`,
        );
      points[index] = hit.surface;
    }
  }
  return { success: true, value: points };
}

function isFraction(value: number): boolean {
  return value >= 0 && value <= 1;
}

function refuse(
  index: number,
  seed: IAutoMovieTrackSeed,
  reason: string,
): IAutoMovieResult.IFailure<null, IAutoMovieVideoEncodingError> {
  return refuseVideoEncoding(
    "controls",
    `$input.controls.tracks[${index}]`,
    seed,
    "A named point on an opaque surface of one output frame.",
    reason,
    "Name each track once and start it on a surface the film shows.",
  );
}
