/**
 * Count identical cubic questions without retaining the source buffers. Range
 * extrema are already closed form. A repeated question says nothing about the
 * number of roots, or whether the owner may reuse a result across edits.
 *
 * The table never evicts. A collision is checked against all input bits. If
 * the probe budget is exhausted, the call is explicitly unclassified. Thus
 * distinct and repeat counts remain lower bounds even on a saturated table.
 */
export function rangeQuestions(bits = 21) {
  const values = new Float64Array(7);
  const words = new Uint32Array(values.buffer);
  const intervals = table(2, Math.min(17, bits));
  const queries = table(7, bits);
  return {
    record({ coefficients, offset, from, to, order }: rangeQuestions.IRequest, phase: number): void {
      values[0] = from;
      values[1] = to;
      values[2] = order;
      for (let i = 0; i < 4; ++i) values[i + 3] = coefficients[offset + i]!;
      intervals.record(phase);
      queries.record(phase);
    },
    totals: () => ({ ...intervals.read("intervals"), ...queries.read("queries") }),
  };

  function table(width: number, power: number) {
    const size = 2 ** power;
    const mask = size - 1;
    const last = new Uint32Array(size);
    const keys = new Uint32Array(size * width * 2);
    let distinct = 0, within = 0, across = 0, unclassified = 0;
    function record(phase: number): void {
      let hash = 0;
      for (let i = 0; i < 2 * width; ++i)
        hash = Math.imul(hash ^ words[i]!, 0x9e3779b1);
      const slot = (hash ^ (hash >>> 16)) & mask;
      search: for (let probe = 0; probe < 8; ++probe) {
        const index = (slot + probe) & mask;
        const start = index * width * 2;
        if (last[index] === 0) {
          for (let i = 0; i < 2 * width; ++i) keys[start + i] = words[i]!;
          last[index] = phase;
          ++distinct;
          return;
        }
        for (let i = 0; i < 2 * width; ++i)
          if (keys[start + i] !== words[i]) continue search;
        if (last[index] === phase) ++within;
        else {
          ++across;
          last[index] = phase;
        }
        return;
      }
      ++unclassified;
    }
    return {
      record,
      read: (name: string) => ({
        [`ranges.${name}.distinct`]: distinct,
        [`ranges.${name}.repeatWithinPhase`]: within,
        [`ranges.${name}.firstAgainInNewPhase`]: across,
        [`ranges.${name}.unclassified`]: unclassified,
      }),
    };
  }
}

/** The raw inputs at the counted range entry. */
export declare namespace rangeQuestions {
  /** Coefficients are borrowed only during the synchronous call. */
  export interface IRequest {
    readonly coefficients: Float64Array;
    readonly offset: number;
    readonly from: number;
    readonly to: number;
    readonly order: number;
  }
}
