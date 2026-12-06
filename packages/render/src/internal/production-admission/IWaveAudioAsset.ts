import type {
  IAutoMovieProductionAudioAssetIdentity,
  IAutoMovieProductionAudioAssetIdentityBase,
} from "@automovie/interface";

/**
 * A WAVE audio asset identity: the shared fields and the WAVE source record.
 */
export type IWaveAudioAsset = IAutoMovieProductionAudioAssetIdentityBase &
  IAutoMovieProductionAudioAssetIdentity.IWaveSource;
