import * as THREE from "three";

import type { AutoMovieRenderMaterial } from "../../scene/material/AutoMovieRenderMaterial";
import { SHADER_LINES } from "./SHADER_LINES";

/**
 * Put code at named places of a shader program, in order.
 *
 * A chunk whose lines are edited, or which is replaced, stays between two
 * comments that carry its name, so a later edit of the chunk still finds it and
 * effects compose in either order.
 *
 * @throws When a place is not in the program exactly once, unless its edit is
 *   optional and it is not there at all.
 */
export function editShader(
  source: string,
  edits: readonly AutoMovieRenderMaterial.IShaderEdit[],
): string {
  let program: string = source;
  for (const { place, before, after, replace, optional } of edits) {
    if (!before && !after && replace === undefined) continue;
    const line: { chunk: string | null; text: string } | null = isLine(place)
      ? SHADER_LINES[place]
      : null;
    if (line !== null && line.chunk !== null)
      program = expandChunk(program, line.chunk);
    const target: string | RegExp =
      line?.text ?? (place === "main" ? MAIN : include(place));
    const spans: [start: number, end: number][] =
      line === null && place !== "main" && !program.includes(include(place))
        ? readChunk(program, place)
        : findAll(program, target);
    if (spans.length === 0 && optional) continue;
    if (spans.length !== 1)
      throw new Error(
        `three.js r${THREE.REVISION} has "${target}" ${spans.length} times in this program, not once, so the place "${place}" cannot be edited`,
      );
    const [start, end]: [number, number] = spans[0]!;
    const own: string =
      replace === undefined
        ? program.slice(start, end)
        : line === null
          ? wrapChunk(place, replace)
          : replace;
    program = [
      program.slice(0, start),
      before ? `${before}\n` : "",
      own,
      after ? `\n${after}` : "",
      program.slice(end),
    ].join("");
  }
  return program;
}

const MAIN: RegExp = /void\s+main\s*\(\s*\)\s*\{/gu;

function isLine(
  place: AutoMovieRenderMaterial.ShaderPlace,
): place is keyof typeof SHADER_LINES {
  return place in SHADER_LINES;
}

function include(chunk: string): string {
  return `#include <${chunk}>`;
}

function wrapChunk(chunk: string, code: string): string {
  return `// begin ${chunk}\n${code}\n// end ${chunk}`;
}

function expandChunk(program: string, chunk: string): string {
  return program.replace(include(chunk), (): string =>
    wrapChunk(chunk, THREE.ShaderChunk[chunk as keyof typeof THREE.ShaderChunk]),
  );
}

/** The span of a chunk that an earlier edit expanded or replaced. */
function readChunk(program: string, chunk: string): [number, number][] {
  const close: string = `// end ${chunk}\n`;
  const start: number = program.indexOf(`// begin ${chunk}\n`);
  const end: number = program.indexOf(close, start);
  return start < 0 || end < 0 ? [] : [[start, end + close.length - 1]];
}

function findAll(program: string, target: string | RegExp): [number, number][] {
  if (typeof target !== "string")
    return Array.from(program.matchAll(target), (
      hit: RegExpMatchArray,
    ): [number, number] =>
      [hit.index!, hit.index! + hit[0].length]);
  const spans: [number, number][] = [];
  for (
    let at: number = program.indexOf(target);
    at >= 0;
    at = program.indexOf(target, at + target.length)
  )
    spans.push([at, at + target.length]);
  return spans;
}
