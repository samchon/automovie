import { AutoMovieIngestAudio } from "@automovie/ingest";
import type {
  IAutoMovieProductionAudioAssetIdentity,
  IAutoMovieProductionAudioAssetIdentityBase,
  IAutoMovieProductionAudioProcessing,
  IAutoMovieProductionSoundPlan,
  IAutoMovieProductionWaveSourceFormat,
} from "@automovie/interface";

import { equalOrderedScalarRows } from "./equalOrderedScalarRows";
import { equalOrderedScalars } from "./equalOrderedScalars";

/**
 * Whether a WAVE asset's source format and processing record are exactly what
 * `AutoMovieIngestAudio.decodeAsset` reports for a file of the asset's own rate and
 * channel count, decoded for the 48 kHz mix.
 *
 * The asset must be mono or stereo with source rate and channels equal to its
 * own. The encoding must be 16-bit PCM or 32-bit float in a container of the
 * same width; the speakers must be front-center for mono and front-left,
 * front-right for stereo; a legacy header must carry no mask or SubFormat, and
 * an extensible one mask `0x4` or `0x3` and the PCM or float SubFormat GUID.
 * The processing must fold to one channel at 48 kHz with `[[1]]` or `[[0.5,
 * 0.5]]` and name the stage that the rates and channels imply.
 */
export function validWaveAudioIdentity(asset: IWaveAsset): boolean {
  const source: IAutoMovieProductionWaveSourceFormat = asset.sourceFormat;
  const processing: IAutoMovieProductionAudioProcessing = asset.processing;
  if (asset.channels !== 1 && asset.channels !== 2) return false;

  const expected: ReturnType<typeof AutoMovieIngestAudio.describeWaveMetadata> =
    AutoMovieIngestAudio.describeWaveMetadata(
      asset.sampleRate,
      asset.channels,
      source.header,
      source.encoding,
      MIX_SAMPLE_RATE,
    );
  if (expected === null) return false;
  const format: IAutoMovieProductionWaveSourceFormat = expected.sourceFormat;
  const conversion: IAutoMovieProductionAudioProcessing = expected.processing;
  return (
    source.kind === format.kind &&
    source.sampleRate === format.sampleRate &&
    source.channels === format.channels &&
    source.containerBits === format.containerBits &&
    source.validBits === format.validBits &&
    source.subFormatGuid === format.subFormatGuid &&
    source.layout.kind === format.layout.kind &&
    source.layout.source === format.layout.source &&
    source.layout.mask === format.layout.mask &&
    equalOrderedScalars(format.layout.speakers, source.layout.speakers) &&
    processing.kind === conversion.kind &&
    processing.outputChannels === conversion.outputChannels &&
    processing.outputSampleRate === conversion.outputSampleRate &&
    equalOrderedScalarRows(conversion.matrix, processing.matrix)
  );
}

type IWaveAsset = IAutoMovieProductionAudioAssetIdentityBase &
  IAutoMovieProductionAudioAssetIdentity.IWaveSource;

const MIX_SAMPLE_RATE: IAutoMovieProductionSoundPlan["sampleRate"] = 48_000;
