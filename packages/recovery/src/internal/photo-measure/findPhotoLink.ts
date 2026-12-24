import type { IPhotoRow } from "./IPhotoRow";

/** The first of the measures that a photo shows alone. */
export function findPhotoLink(
  rows: readonly IPhotoRow[],
  fields: readonly string[],
): IPhotoRow | null {
  for (const field of fields) {
    const row: IPhotoRow | undefined = rows.find((
      { axis, family, limit }: IPhotoRow,
    ): boolean =>
      axis !== null && limit === null && family.fields[axis] === field);
    if (row !== undefined) return row;
  }
  return null;
}
