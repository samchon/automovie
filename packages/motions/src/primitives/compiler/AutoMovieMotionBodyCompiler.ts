import type { IAutoMovieMotionHumanBodyQuery } from "@automovie/interface";

import { createHumanBody } from "../../internal/motion-compiler/body/createHumanBody";
import { narrowHumanBody } from "../../internal/motion-compiler/body/narrowHumanBody";
import { measureHumanArm } from "../../internal/motion-compiler/body-measure/measureHumanArm";
import { measureHumanLeg } from "../../internal/motion-compiler/body-measure/measureHumanLeg";
import { prepareMeasureHumanFloor } from "../../internal/motion-compiler/body-measure/prepareMeasureHumanFloor";
import { prepareMeasureHumanJoint } from "../../internal/motion-compiler/body-measure/prepareMeasureHumanJoint";
import { prepareHumanHandFrameAt } from "../../internal/motion-compiler/hand-frame/prepareHumanHandFrameAt";
import { prepareHumanHandFrameOfPose } from "../../internal/motion-compiler/hand-frame/prepareHumanHandFrameOfPose";
import { prepareHumanHandFrameOf } from "../../internal/motion-compiler/hand-frame/prepareHumanHandFrameOf";

const services = {
  create: createHumanBody,
  narrow: narrowHumanBody,
  arm: measureHumanArm,
  leg: measureHumanLeg,
  floor: prepareMeasureHumanFloor,
  joint: prepareMeasureHumanJoint,
  displayed: prepareHumanHandFrameAt,
  posed: prepareHumanHandFrameOfPose,
  resolved: prepareHumanHandFrameOf,
};

type Inputs = IAutoMovieMotionHumanBodyQuery.IInputs;
type Sources = {
  [K in keyof Inputs]: Parameters<(typeof services)[K]>[0];
};
type Outputs = {
  [K in keyof Inputs]: ReturnType<(typeof services)[K]>;
};
type Readers = {
  [K in keyof Inputs]: (source: Sources[K], ...args: Inputs[K]) => Outputs[K];
};

/** Prepare independent measurements and readers from fixed body queries. */
export namespace AutoMovieMotionBodyCompiler {
  /**
   * Select the service without touching a skeleton, body or performance.
   * Apply the plan once per source. Keep that source unchanged while using
   * its readers. A refused construction leaves earlier bindings intact.
   *
   * @example
   *   const reach = AutoMovieMotionBodyCompiler.compile({ type: "arm", args: ["tip"] });
   *   const metres = reach(body);
   */
  export function compile<K extends keyof Inputs>(
    query: IAutoMovieMotionHumanBodyQuery<K>,
  ): (source: Sources[K]) => Outputs[K] {
    const readers: Readers = services;
    const read: Readers[K] = readers[query.type];
    const args: Inputs[K] = query.args;
    return (source: Sources[K]): Outputs[K] => read(source, ...args);
  }
}
