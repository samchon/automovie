import type {
  IAutoMovieStagingApproach,
  IAutoMovieStagingPaceEased,
} from "@automovie/interface";

import { sharedMoment } from "./sharedMoment";
import { sharedNumber } from "./sharedNumber";

/** Keep one approach across several goals without merging its coordinate movements. */
export function sharedApproach(
  id: string,
  approach: IAutoMovieStagingApproach,
): IAutoMovieStagingApproach {
  const paceOf = (
    name: string,
    pace: IAutoMovieStagingPaceEased,
  ): IAutoMovieStagingPaceEased => ({
    ...pace,
    ...(pace.peak === undefined ? {} : { peak: sharedNumber(`${name}.peak`, pace.peak) }),
    ...(pace.passes === undefined ? {} : { passes: sharedNumber(`${name}.passes`, pace.passes) }),
  });
  const { from, overlap, straight, pace, own } = approach;
  return {
    ...approach,
    ...(from === undefined ? {} : { from: sharedMoment(`${id}.from`, from) }),
    ...(overlap === undefined ? {} : { overlap: sharedNumber(`${id}.overlap`, overlap) }),
    ...(straight === undefined ? {} : { straight: sharedNumber(`${id}.straight`, straight) }),
    ...(pace === undefined ? {} : { pace: paceOf(`${id}.pace`, pace) }),
    ...(own === undefined ? {} : {
      own: own.map((part, index: number): IAutoMovieStagingApproach.IOwn => {
        const name: string = `${id}.own${index}`;
        return {
          ...part,
          ...(part.from === undefined ? {} : { from: sharedMoment(`${name}.from`, part.from) }),
          ...(part.later === undefined ? {} : { later: sharedNumber(`${name}.later`, part.later) }),
          ...(part.pace === undefined ? {} : { pace: paceOf(`${name}.pace`, part.pace) }),
          ...(part.beside === undefined ? {} : {
            beside: part.beside.map((move, order: number): IAutoMovieStagingApproach.IMovement => {
              const key: string = `${name}.beside${order}`;
              return {
                ...move,
                from: sharedMoment(`${key}.from`, move.from),
                to: sharedMoment(`${key}.to`, move.to),
                change: sharedNumber(`${key}.change`, move.change),
                ...(move.pace === undefined ? {} : { pace: paceOf(`${key}.pace`, move.pace) }),
              };
            }),
          }),
        };
      }),
    }),
  };
}
