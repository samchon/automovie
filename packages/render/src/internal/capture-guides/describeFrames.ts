import type { IAutoMovieRenderFrameSequence } from "../../capture/IAutoMovieRenderFrameSequence";

/**
 * Describe a numbered picture sequence: `frame_<number>.png` from zero unless
 * told otherwise. The numbers take as many digits as the last one has, or more
 * where the caller asks for more.
 *
 * @reference OpenTimelineIO, `ImageSequenceReference`, `src/opentimelineio/imageSequenceReference.h` at 363d71e8 (Apache-2.0): one record of a sequence with its prefix, suffix, first number, step and zero padding. https://github.com/AcademySoftwareFoundation/OpenTimelineIO
 */
export function describeFrames(
  props: Pick<IAutoMovieRenderFrameSequence, "count"> &
    Partial<IAutoMovieRenderFrameSequence>,
): IAutoMovieRenderFrameSequence {
  const { count, first = 0, step = 1 } = props;
  if (!Number.isSafeInteger(first) || first < 0)
    throw new Error(`A frame sequence starts at a whole number of at least zero, not ${first}`);
  if (!Number.isSafeInteger(step) || step < 1)
    throw new Error(`A frame sequence counts by whole numbers of at least one, not ${step}`);
  const last: number = first + Math.max(count - 1, 0) * step;
  if (!Number.isSafeInteger(count) || count < 0 || !Number.isSafeInteger(last))
    throw new Error(`A frame sequence cannot number ${count} files`);
  return {
    folder: props.folder ?? "",
    prefix: props.prefix ?? "frame_",
    suffix: props.suffix ?? ".png",
    first,
    step,
    count,
    digits: Math.max(props.digits ?? 1, String(last).length),
  };
}
