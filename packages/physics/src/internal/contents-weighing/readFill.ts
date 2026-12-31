import type { IAutoMovieRigContents } from "@automovie/interface";

/**
 * Read the share of a room that is full.
 *
 * @param value The value of a channel by its name, 0 for one that does not exist.
 */
export function readFill(
  { share, channels }: Pick<IAutoMovieRigContents, "share" | "channels">,
  value: (id: string) => number,
): number {
  let full: number = share;
  for (const { id, factor } of channels) full += factor * value(id);
  return full;
}
