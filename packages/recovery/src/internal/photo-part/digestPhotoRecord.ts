import type { IPhotoFitEvidence } from "../../photo/IPhotoFitEvidence";

/** Write a record whose checksum covers the identity of its document. */
export async function digestPhotoRecord(
  identity: string,
  scale: IPhotoFitEvidence["scale"],
  fields: IPhotoFitEvidence.IField[],
): Promise<IPhotoFitEvidence> {
  const payload: object = { schema: "automovie-photo-fit-1", scale, fields };
  const bytes: Uint8Array<ArrayBuffer> = new TextEncoder().encode(
    JSON.stringify([identity, payload]),
  );
  const digest: string = Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
    (byte: number): string => byte.toString(16).padStart(2, "0"),
  ).join("");
  return { scale, fields, document: JSON.stringify({ ...payload, digest }) };
}
