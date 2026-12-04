import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMoviePlaybackLayer,
} from "@automovie/interface";

/** The settled inputs and packet retention for an adjacent draw call. */
export interface IReuseDrawInspection {
  readonly previous: IReuseDrawInspection.IPacket | undefined;
  readonly placed: Pick<IAutoMoviePlaybackLayer, "entry" | "shot"> | null;
  beforeRestore(): void;
  remember(packet: IReuseDrawInspection.IPacket): void;
}

export namespace IReuseDrawInspection {
  /** A detached packet and the settled inputs that produced it. */
  export interface IPacket {
    readonly key: readonly (object | number | string | boolean | undefined)[];
    readonly diagnostics: IAutoMovieInspectionDiagnostics;
  }
}
