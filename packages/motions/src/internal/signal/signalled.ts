import type { IAutoMovieStagingGroup } from "@automovie/interface";

import type { AutoMovieMotionSignal } from "../../primitives/pose/AutoMovieMotionSignal";
import type { StatementDraft } from "../statement/StatementDraft";
import { act } from "../statement/act";
import { after } from "../statement/after";
import { at } from "../statement/at";
import { during } from "../statement/during";
import { stated } from "../statement/stated";
import type { ISignalTrack } from "./ISignalTrack";

/**
 * The act in which coordinates follow a signal: a wish for those that the signal owns and an
 * addition for each of the others.
 */
export function signalled(
  props: AutoMovieMotionSignal.IStart & {
    /** Seconds of the signal. */
    readonly lasts: number;
    readonly tracks: readonly ISignalTrack[];

    /** Seconds in which the additions grow and fade. */
    readonly ramp: number;
  },
): IAutoMovieStagingGroup {
  return act(props, ({ body, rank, lasts, tracks, ramp }) => ({
    moments: [after("end", at("begin"), lasts)],
    way: tracks.map(({ of, axis, owned, keys }: ISignalTrack, index: number): StatementDraft =>
      owned
        ? stated({
            type: "keys" as const,
            id: `signal${index}`,
            body,
            rank,
            pace: { type: "keyed" as const },
            keys: keys.map(({ second, value }: ISignalTrack.IKey) => ({
              at: at("begin", second),
              values: [stated({ of, axis, value })],
            })),
          })
        : {
            type: "addition",
            id: `signal${index}`,
            during: during(at("begin"), at("end")),
            on: [
              {
                type: "coordinate",
                coordinate: stated({ body, of, axis }),
                factor: 1,
              },
            ],
            law: {
              type: "keys",
              curve: {
                keys: keys.map(({ second, value }: ISignalTrack.IKey) => ({
                  at: at("begin", second),
                  value,
                })),
              },
            },
            ramp,
          },
    ),
  }));
}
