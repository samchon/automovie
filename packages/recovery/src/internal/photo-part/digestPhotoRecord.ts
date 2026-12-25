import type { IPhotoFitEvidence } from "../../photo/IPhotoFitEvidence";
import { checksumPhotoRecord } from "./checksumPhotoRecord";

/** Write a record whose checksum covers the identity of its document. */
export async function digestPhotoRecord(
  identity: string,
  scale: IPhotoFitEvidence["scale"],
  fields: IPhotoFitEvidence.IField[],
): Promise<IPhotoFitEvidence> {
  return {
    scale,
    fields,
    document: await checksumPhotoRecord(
      identity,
      { schema: "automovie-photo-fit-1", scale, fields },
    ),
  };
}
