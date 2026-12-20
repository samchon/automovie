import { AutoMovieCompiler, type IAutoMovieCompilerMotion } from "@automovie/compiler";

/** Retain only the independent rig reader across draws and shape changes. */
export function prepareRenderRig(
  input: IAutoMovieCompilerMotion.IRig,
): IAutoMovieCompilerMotion.IRigReader {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const result: ReturnType<typeof compiler.motion.prepareRig> = compiler.motion.prepareRig(input);
    if (!result.success)
      throw new Error(result.errors.map((error) => error.reason).join(" "), { cause: result.errors });
    return result.value;
  } finally {
    compiler.close();
  }
}
