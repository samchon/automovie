import type { IAutoMovieFilmLayer, IAutoMovieProductionReader } from "@automovie/interface";
import assert from "node:assert/strict";

/**
 * A film whose clocks a test states second by second.
 *
 * Entry number `n` of the edit has the id `play-<n>`. The film answers only what a plan of a
 * picture may ask: any other question, above all one that would copy the edit or a shot,
 * throws, and so does a second that the test did not state.
 */
export function createStatedProduction(props: createStatedProduction.IProps): IAutoMovieProductionReader {
  const { duration, shots, seconds, handles = {} } = props;
  const answers: Partial<IAutoMovieProductionReader> = {
    duration,
    entryIndex: (id: string): number | undefined => {
      const index: number = shots.findIndex((_shot: string, at: number): boolean => id === `play-${at}`);
      return index < 0 ? undefined : index;
    },
    playId: (index: number, shot?: string): string | undefined =>
      shots[index] !== undefined && (shot === undefined || shot === shots[index]) ? `play-${index}` : undefined,
    plan: (second, side): ReturnType<IAutoMovieProductionReader["plan"]> => {
      const stated: createStatedProduction.IPicture | undefined = seconds[second];
      assert.ok(stated !== undefined, `the picture asks for second ${second}, which nobody stated`);
      // Only the end of the film has no right side.
      assert.equal(side, second === duration ? "left" : undefined);
      props.asked?.(second);
      const layers: IAutoMovieFilmLayer<IAutoMovieProductionReader.IClock>[] = stated.layers.map(([entry, shotSecond]) => ({
        type: "play", entryId: `play-${entry}`, view: { shotId: shots[entry]!, shotSecond },
      }));
      const [first, next] = layers;
      return {
        success: true,
        value: {
          productionSecond: second,
          live: `play-${stated.live}`,
          shown: `play-${stated.shown ?? stated.live}`,
          picture: next === undefined
            ? first!
            : { type: "blend", kind: "crossDissolve", outgoing: first!, incoming: next, weights: [stated.layers[0]![2], stated.layers[1]![2]] },
        },
      };
    },
    layerTime: (id: string, second: number): ReturnType<IAutoMovieProductionReader["layerTime"]> => {
      const value: number | undefined = handles[`${id}@${second}`];
      assert.ok(value !== undefined, `the picture asks for ${id} at second ${second}, which nobody stated`);
      return { success: true, value };
    },
  };
  return new Proxy(answers, {
    get(target: Partial<IAutoMovieProductionReader>, key: string | symbol): unknown {
      if (typeof key === "symbol" || key === "then") return undefined;
      assert.ok(key in target, `a picture may not ask the film for "${key}"`);
      return Reflect.get(target, key);
    },
  }) as IAutoMovieProductionReader;
}
export namespace createStatedProduction {
  export interface IProps {
    readonly duration: number;

    /** The shot of each entry. */
    readonly shots: readonly string[];

    /** What the film shows at each second that the test uses. */
    readonly seconds: Readonly<Record<number, IPicture>>;

    /** Shot seconds outside the shown part of an entry, by `<entry id>@<film second>`. */
    readonly handles?: Readonly<Record<string, number>>;

    /** Hears each second that is planned. */
    readonly asked?: (second: number) => void;
  }

  export interface IPicture {
    /** The entry that owns the second. */
    readonly live: number;

    /** The entry of most weight, `live` when absent. */
    readonly shown?: number;

    /** One or two entries, each with its shot second and its weight. Two are a dissolve. */
    readonly layers: readonly ILayer[];
  }

  export type ILayer = readonly [entry: number, shotSecond: number, weight: number];
}
