import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

import type { IDeliveryTrack } from "./IDeliveryTrack";

/**
 * Put each stream of a delivery beside its order and its input: the picture,
 * then the sound tracks by their place in the file. A place that was ordered or
 * is required and has no stream is listed as missing.
 */
export function listDeliveryTracks({
  expected: { audioRequired, sounds },
  streams,
  reference,
}: Pick<
  IAutoMovieDeliveryContentAudit.IProps,
  "expected" | "streams" | "reference"
>): IDeliveryTrack[] {
  const places: number = Math.max(
    streams.audio.length,
    sounds?.length ?? 0,
    audioRequired ? 1 : 0,
  );
  return [
    {
      media: "video",
      stream: streams.video,
      required: true,
      ...(reference?.video === undefined ? {} : { reference: reference.video }),
    },
    ...Array.from({ length: places }, (
      _: unknown,
      place: number,
    ): IDeliveryTrack => {
      const stream: IAutoMovieDeliveryContentAudit.IStream =
        streams.audio[place] ?? { success: false, type: "missing" };
      const ordered: IOrderedSound | undefined = sounds?.[place];
      const role: string | undefined =
        ordered?.role ?? (stream.success ? stream.role : undefined);
      const measured: IAutoMovieDeliveryContentAudit.IStream | undefined =
        reference?.audio?.[place];
      const misplaced: IDeliveryTrack["misplaced"] =
        sounds === undefined || !stream.success
          ? undefined
          : ordered === undefined
            ? {
                kind: "extra-stream",
                reason: `The file has ${nameTrack(place, stream.role)}, which was not ordered`,
              }
            : tellOrder(place, ordered, stream);
      return {
        media: "audio",
        stream,
        required:
          audioRequired ||
          (ordered !== undefined && !stream.success && stream.type === "missing"),
        ...(role === undefined ? {} : { role }),
        ...(measured === undefined ? {} : { reference: measured }),
        ...(misplaced === undefined ? {} : { misplaced }),
      };
    }),
  ];
}

type IOrderedSound = NonNullable<
  IAutoMovieDeliveryContentAudit.IPropsExpected["sounds"]
>[number];

/**
 * How a sound track differs from its order. QuickTime writes a language as a
 * number of its own, so a file that states none is no contrary evidence; a role
 * is always written as it was ordered.
 */
function tellOrder(
  place: number,
  ordered: IOrderedSound,
  stated: IAutoMovieDeliveryContentAudit.IDecodedStream,
): IDeliveryTrack["misplaced"] {
  if (ordered.role !== undefined && ordered.role !== stated.role)
    return {
      kind: "order-mismatch",
      reason: `The file has ${nameTrack(place, stated.role)} where "${ordered.role}" was ordered`,
    };
  if (
    ordered.language !== undefined &&
    stated.language !== undefined &&
    ordered.language !== stated.language
  )
    return {
      kind: "order-mismatch",
      reason: `The file has ${nameTrack(place, stated.role)} in the language "${stated.language}" where "${ordered.language}" was ordered`,
    };
  return undefined;
}

function nameTrack(place: number, role: string | undefined): string {
  return `sound track ${place + 1}, ${role === undefined ? "without a role" : `"${role}"`}`;
}
