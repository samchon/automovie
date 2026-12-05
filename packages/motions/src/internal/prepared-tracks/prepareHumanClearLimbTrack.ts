import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedLimb,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareFindPreparedSegment } from "../prepared-track-sampling/prepareFindPreparedSegment";
import { prepareReadPreparedRotation } from "../prepared-track-sampling/prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { HUMAN_KEY_FINEST } from "../action-preparation/HUMAN_KEY_FINEST";
import type { IHumanBeneathLimbKey } from "./IHumanBeneathLimbKey";
import type { IHumanClearLimbKeys } from "./IHumanClearLimbKeys";
import { prepareCertifyHumanLimb } from "../action-preparation/prepareCertifyHumanLimb";
import { prepareHumanBeneathLimbTrack } from "./prepareHumanBeneathLimbTrack";

/**
 * A limb track over the body beneath that is certified clear of that body
 * between its keys, never only at them. Where the certificate fails, a key is
 * placed on the path at that second and fitted there, which takes the nearest
 * clear swivel; a failure closer to a key than a key's finest span is refused
 * (evaluation.md, "Curves between keys").
 */
export function prepareHumanClearLimbTrack(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanClearLimbKeys,
): IAutoMovieMotionHumanPreparedLimb {
  if (props.weight !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "weight",
      value: props.weight,
      reason: "a limb blended by a weight is on no path a certificate can bound",
      fix: "key the limb from where the body beneath holds it, and drop the weight",
    });
  const through: (
    keys: readonly IHumanBeneathLimbKey[],
  ) => IAutoMovieMotionHumanPreparedLimb = prepareHumanBeneathLimbTrack(
    context,
    props,
  );
  const prepareCertify: ReturnType<typeof prepareCertifyHumanLimb> =
    prepareCertifyHumanLimb(context, {
      limb: props.limb,
      ...(props.input === undefined ? {} : { input: props.input }),
      speeds: props.speeds ?? [],
      touches: props.touches ?? [],
    });
  function clear(keys: readonly IPlaced[]): IAutoMovieMotionHumanPreparedLimb {
    const track: IAutoMovieMotionHumanPreparedLimb = through(
      keys.map(({ key }: IPlaced): IHumanBeneathLimbKey => key),
    );
    const t: number | undefined = prepareCertify(track)(
      keys[0]!.key.time,
      keys[keys.length - 1]!.key.time,
    );
    if (t === undefined) return track;
    const segment: (t: number) => number =
      prepareFindPreparedSegment(track.position);
    const after: number = segment(t) + 1;
    const next: IPlaced = keys[after]!;
    if (
      t - keys[after - 1]!.key.time < HUMAN_KEY_FINEST ||
      next.key.time - t < HUMAN_KEY_FINEST
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: `keys[${next.index}]`,
        value: t,
        feasible: {
          kind: "range",
          minimum: HUMAN_KEY_FINEST,
          maximum: null,
          unit: "s",
        },
        reason: `the ${props.limb} is not certified clear of the body at ${t.toFixed(3)} s, with no room for a key there`,
        fix: "pass a key farther from the body, take the limb more slowly, or name the bones it touches",
      });
    const position: ReturnType<typeof prepareReadPreparedVector> =
      prepareReadPreparedVector(track.position);
    const rotation: ReturnType<typeof prepareReadPreparedRotation> =
      prepareReadPreparedRotation(track.rotation);
    return clear([
      ...keys.slice(0, after),
      {
        index: next.index,
        key: {
          type: "pass",
          time: t,
          point: position(t),
          rotation: rotation(t),
        },
      },
      ...keys.slice(after),
    ]);
  }
  return clear(
    props.keys.map(
      (key: IHumanBeneathLimbKey, index: number): IPlaced => ({ index, key }),
    ),
  );
}

/**
 * A key, and the declared one it is or comes before.
 */
interface IPlaced {
  /** The declared key's place in the list. */
  index: number;

  /** The key. */
  key: IHumanBeneathLimbKey;
}
