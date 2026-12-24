import fs from "node:fs";
import path from "node:path";

/** The sources of each built file, by the file's path in the build's folder. */
export type IChunkModules = Record<string, string[]>;

/** The part of a bundler's module that names its source. */
interface IModule {
  /** The source's path, absent for a module the bundler made. */
  resource?: string | null;

  /** The modules joined into this one. */
  modules?: Iterable<IModule>;
}

/** One built chunk. */
interface IChunk {
  files: Iterable<string>;
}

/** The part of a finished build that this record reads. */
interface ICompilation {
  chunks: Iterable<IChunk>;
  chunkGraph: { getChunkModulesIterable(chunk: IChunk): Iterable<IModule> };
}

/** The part of the bundler that this record listens to. */
interface ICompiler {
  hooks: {
    afterEmit: {
      tap(name: string, listener: (compilation: ICompilation) => void): void;
    };
  };
}

/**
 * A webpack plugin that writes down which sources each built file holds, so a
 * check of the build reads what the bundler did instead of searching the built
 * text for a sentence. Installed packages are left out.
 *
 * @param file Where the record is written, as JSON of `IChunkModules`.
 */
export function recordChunkModules(file: string): {
  apply(compiler: ICompiler): void;
} {
  return {
    apply(compiler: ICompiler): void {
      compiler.hooks.afterEmit.tap(
        "recordChunkModules",
        ({ chunks, chunkGraph }: ICompilation): void => {
          const record: IChunkModules = {};
          for (const chunk of chunks) {
            const sources: Set<string> = new Set();
            collect(chunkGraph.getChunkModulesIterable(chunk), sources);
            for (const built of chunk.files) record[built] = [...sources].sort();
          }
          fs.mkdirSync(path.dirname(file), { recursive: true });
          fs.writeFileSync(file, JSON.stringify(record));
        },
      );
    },
  };
}

function collect(modules: Iterable<IModule>, sources: Set<string>): void {
  for (const { resource, modules: joined } of modules) {
    if (joined !== undefined) collect(joined, sources);
    else if (resource && !resource.split(/[\\/]/).includes("node_modules"))
      sources.add(resource.replaceAll("\\", "/"));
  }
}
