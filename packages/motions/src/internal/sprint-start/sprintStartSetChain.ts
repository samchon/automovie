import type { ISprintSetChainPoint } from "./ISprintSetChainPoint";

import type { ISprintSetChainProps } from "./ISprintSetChainProps";
import type { ISprintSetChain } from "./ISprintSetChain";

/**
 * Solve the sagittal support chain of the front leg and the trunk.
 *
 * The set on the chain.
 * Parameter props: The chain's ends, lengths and angles.
 * Returns: The set whose shoulders lie the arms' reach from the wrists, the hip
 * above the knee's line and the shoulders ahead of the hip; of several, the
 * one whose shoulders stand nearest over the wrists. None when no elevation
 * of the shank reaches.
 */
export function sprintStartSetChain(
  props: ISprintSetChainProps,
): ISprintSetChain | undefined {
  const knee: number = (props.knee * Math.PI) / 180;
  const hip: number = (props.hip * Math.PI) / 180;
  const raiseKnee = prepareTurn(knee);
  const lowerKnee = prepareTurn(-knee);
  const turnHip = prepareTurn(hip);
  const turnBack = prepareTurn(-hip);

  // The chain at an elevation of the shank above the run's heading.
  function placed(elevation: number): ISprintSetChain & IOfNext {
    const k: ISprintSetChainPoint = {
      u: props.ankle.u + props.shank * Math.cos(elevation),
      v: props.ankle.v + props.shank * Math.sin(elevation),
    };
    // The thigh turned from the knee-to-ankle direction by the knee's
    // angle, to the side that puts the hip above.
    const down: ISprintSetChainPoint = {
      u: (props.ankle.u - k.u) / props.shank,
      v: (props.ankle.v - k.v) / props.shank,
    };
    const h: ISprintSetChainPoint = higher(
      at(k, raiseKnee(down), props.thigh),
      at(k, lowerKnee(down), props.thigh),
    );
    // The trunk turned from the hip-to-knee direction by the hip's angle,
    // to the side that puts the shoulders ahead.
    const thigh: ISprintSetChainPoint = {
      u: (k.u - h.u) / props.thigh,
      v: (k.v - h.v) / props.thigh,
    };
    const a: ISprintSetChainPoint = at(h, turnHip(thigh), props.trunk);
    const b: ISprintSetChainPoint = at(h, turnBack(thigh), props.trunk);
    const s: ISprintSetChainPoint = a.u >= b.u ? a : b;
    return {
      hip: h,
      shoulders: s,
      miss: Math.hypot(s.u - props.wrist.u, s.v - props.wrist.v) - props.arm,
    };
  }
  function admitted(set: ISprintSetChain): boolean {
    return set.shoulders.u > set.hip.u && set.shoulders.v > props.wrist.v;
  }
  let best: ISprintSetChain | undefined;

  // The elevations are bracketed a degree apart.
  const STEP: number = Math.PI / 180;
  let last: ISprintSetChain & IOfNext = placed(STEP);
  for (let e: number = 2 * STEP; e < Math.PI / 2; e += STEP) {
    const next: ISprintSetChain & IOfNext = placed(e);
    if (Math.sign(next.miss) !== Math.sign(last.miss)) {
      let low: number = e - STEP;
      let high: number = e;
      const sign: number = Math.sign(last.miss);
      for (let i: number = 0; i < 50; ++i) {
        const middle: number = (low + high) / 2;
        if (Math.sign(placed(middle).miss) === sign) low = middle;
        else high = middle;
      }
      const root: ISprintSetChain = placed((low + high) / 2);
      if (
        admitted(root) &&
        (best === undefined ||
          Math.abs(root.shoulders.u - props.wrist.u) <
            Math.abs(best.shoulders.u - props.wrist.u))
      )
        best = { hip: root.hip, shoulders: root.shoulders };
    }
    last = next;
  }
  return best;
}

/**
 * A unit direction turned counterclockwise in the plane (toward up from along)
 * by `angle` radians.
 */
function prepareTurn(
  angle: number,
): (d: ISprintSetChainPoint) => ISprintSetChainPoint {
  const c: number = Math.cos(angle);
  const s: number = Math.sin(angle);
  return (d) => ({ u: d.u * c - d.v * s, v: d.u * s + d.v * c });
}

/**
 * The point `length` along a unit direction from `from`.
 */
function at(
  from: ISprintSetChainPoint,
  d: ISprintSetChainPoint,
  length: number,
): ISprintSetChainPoint {
  return { u: from.u + d.u * length, v: from.v + d.v * length };
}

/**
 * The higher of two points.
 */
function higher(
  a: ISprintSetChainPoint,
  b: ISprintSetChainPoint,
): ISprintSetChainPoint {
  return a.v >= b.v ? a : b;
}

/**
 * The record of `IOfNext`'s site.
 */
type IOfNext = { miss: number };
