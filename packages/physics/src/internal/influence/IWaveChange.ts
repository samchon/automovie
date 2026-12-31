import type { IRates } from "./IRates";
import type { IWaveRates } from "./IWaveRates";

/** How much waves can change beside a place that goes over them. */
export interface IWaveChange {
  /** Upper bound of the rise per horizontal metre, everywhere and always. */
  readonly slope: number;

  /** Upper bound of the speed at which the waves move the water, metres per second, everywhere and always. */
  readonly fastest: number;

  /**
   * Bound how two readings differ over a way and a time, each rounded up.
   *
   * @param way Horizontal metres in the axes of the waves.
   * @param domain Greatest distance from the carrier and absolute time of both readings, when known.
   */
  readonly read: (way: number, seconds: number, domain?: { readonly reach: number; readonly time: number }) => {
    /** Metres by which the surface above or below the place goes up or down. */
    readonly height: number;

    /** Change of the rise per horizontal metre. */
    readonly lean: number;

    /** Change of the speed of the water, metres per second. */
    readonly flow: number;
  };

  /**
   * Bound all rates of the surface at a place, with what a reading of it misses.
   *
   * @param place The place in the axes of the waves.
   */
  readonly rates: (place: IRates) => IWaveRates;
}
