import type { AutoMovieMotionCompiler } from "../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../motion-compiler/prepareBuiltinMotion";
import type { IImplementAddress } from "../IImplementAddress";
import { ADDRESSES } from "./ADDRESSES";
import type { AddressMode } from "./AddressMode";
import { compileAddress } from "./compileAddress";

/** Read the address variant, compiling it once. */
export function readAddress(
  family: IImplementAddress["family"],
  leaning: boolean,
  mode: AddressMode,
): ReturnType<typeof AutoMovieMotionCompiler.human<string>> {
  const key: string = `${family}:${leaning}:${mode}`;
  let prepare: ReturnType<typeof AutoMovieMotionCompiler.human<string>> | undefined = ADDRESSES.get(
    key,
  );
  if (prepare === undefined) {
    prepare =
      prepareBuiltinMotion<string>(() => compileAddress(family, leaning, mode));
    ADDRESSES.set(key, prepare);
  }
  return prepare;
}
