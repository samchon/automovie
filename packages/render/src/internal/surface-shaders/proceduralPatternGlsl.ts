import type { IAutoMovieProceduralPattern } from "@automovie/interface";

import { proceduralFractalGlsl } from "./proceduralFractalGlsl";

/**
 * Write a procedural pattern as the GLSL function
 * `float autoMovieProceduralPattern( vec3 point )`, which reads the uniforms
 * `applyProceduralSurfaceShading` binds: the seed `uProceduralSeed`, the feature
 * size `uProceduralScale` and the pattern's numbers `uProceduralValues`.
 *
 * Each node is the engine's own evaluation of it over
 * `AutoMovieRenderProceduralNoiseGlsl`, so the value differs from the CPU
 * reference only by 32-bit float rounding and by the octaves too fine for the
 * pixels, which fade. Equal nodes are written once. Numbers
 * are uniforms rather than text, so patterns of one structure share a program;
 * streams and octave counts, which are integers of the structure, are text.
 */
export function proceduralPatternGlsl(
  pattern: IAutoMovieProceduralPattern,
): Readonly<{ source: string; values: number[] }> {
  const values: number[] = [];
  const lines: string[] = [];
  const names: Map<string, string> = new Map();
  const cells: Map<string, string> = new Map();
  function number(value: number): string {
    values.push(value);
    return `uProceduralValues[ ${values.length - 1} ]`;
  }
  function place(at: IAutoMovieProceduralPattern.IPlace): string {
    return `vec3( ${read(at.x)}, ${read(at.y)}, ${read(at.z)} )`;
  }
  function fold(name: "min" | "max", operands: string[]): string {
    return operands.reduce(
      (held: string, operand: string): string =>
        `${name}( ${held}, ${operand} )`,
    );
  }
  function expression(node: IAutoMovieProceduralPattern): string {
    switch (node.type) {
      case "constant":
        return number(node.value);
      case "coordinate": {
        const { x, y, z }: typeof node.direction = node.direction;
        return `dot( vec3( ${number(x)}, ${number(y)}, ${number(z)} ), p )`;
      }
      case "noise":
        return `autoMovieProceduralFractal( uProceduralSeed, ${proceduralFractalGlsl(node, number)}, ${place(node.at)} )`;
      case "cells": {
        const point: string = place(node.at);
        const key: string = `${node.layer}:${point}`;
        let pair: string | undefined = cells.get(key);
        if (pair === undefined) {
          pair = `cells${cells.size}`;
          cells.set(key, pair);
          lines.push(
            `\tvec2 ${pair} = autoMovieProceduralCells( uProceduralSeed, ${node.layer}u, ${point} );`,
          );
        }
        return `${pair}.${node.nearest === 1 ? "x" : "y"}`;
      }
      case "random":
        return `float( autoMovieProceduralCell( autoMovieProceduralKey( uProceduralSeed, ${node.layer}u ), ivec3( floor( ${place(node.at)} ) ) ).x ) * ( 1.0 / 4294967296.0 )`;
      case "sum":
        return node.of.map(read).join(" + ") || "0.0";
      case "product":
        return node.of.map(read).join(" * ") || "1.0";
      case "minimum":
        return fold("min", node.of.map(read));
      case "maximum":
        return fold("max", node.of.map(read));
      case "length":
        return `sqrt( ${node.of
          .map(read)
          .map((name: string): string => `${name} * ${name}`)
          .join(" + ")} )`;
      case "floor":
        return `floor( ${read(node.of)} )`;
      case "sine":
        return `sin( ${read(node.of)} )`;
      case "ramp": {
        const argument: string = read(node.of);
        // Select the stored endpoint directly, even after a much larger key.
        const ramp: string = `ramp${names.size}`;
        let at: string = number(node.keys[0]!.at);
        let value: string = number(node.keys[0]!.value);
        lines.push(`\tfloat ${ramp} = ${value};`);
        for (let i: number = 1; i < node.keys.length; ++i) {
          const nextAt: string = number(node.keys[i]!.at);
          const nextValue: string = number(node.keys[i]!.value);
          lines.push(
            `\tif ( ${argument} >= ${nextAt} ) ${ramp} = ${nextValue};`,
            `\telse if ( ${argument} > ${at} ) ${ramp} = mix( ${value}, ${nextValue}, ( ${argument} - ${at} ) / ( ${nextAt} - ${at} ) );`,
          );
          at = nextAt;
          value = nextValue;
        }
        return ramp;
      }
    }
  }

  // The name of the variable that holds a node, written on its first use.
  function read(node: IAutoMovieProceduralPattern): string {
    const key: string = JSON.stringify(node);
    const held: string | undefined = names.get(key);
    if (held !== undefined) return held;
    const text: string = expression(node);
    const name: string = `node${names.size}`;
    names.set(key, name);
    lines.push(`\tfloat ${name} = ${text};`);
    return name;
  }
  const result: string = read(pattern);
  return {
    source: [
      "uniform uint uProceduralSeed;",
      "uniform float uProceduralScale;",
      ...(values.length === 0
        ? []
        : [`uniform float uProceduralValues[ ${values.length} ];`]),
      "float autoMovieProceduralPattern( vec3 point ) {",
      "\tvec3 p = point / uProceduralScale;",
      ...lines,
      `\treturn clamp( ${result}, 0.0, 1.0 );`,
      "}",
    ].join("\n"),
    values,
  };
}
