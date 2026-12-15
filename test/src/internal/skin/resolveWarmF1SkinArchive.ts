import { AutoMovieHumanPreparedSkin } from "@automovie/human";
import { existsSync, statSync } from "node:fs";
import * as path from "node:path";

import { humanCaptureSkinOptions } from "../../../../packages/human/src/capture/humanCaptureSkinOptions";
import { f1SpecimenDigest } from "../../../../packages/human/src/executable/f1SpecimenDigest";
import { serializeHumanMasterLodProfile } from "../../../../packages/human/src/executable/serializeHumanMasterLodProfile";
import { AutoMovieHumanF1 } from "../../../../packages/human/src/generation/AutoMovieHumanF1";
import type { IHumanSkinPreparationSpec } from "../../../../packages/human/src/internal/skin-rig/archive/IHumanSkinPreparationSpec";
import type { IWarmF1SkinArchiveResolution } from "./IWarmF1SkinArchiveResolution";

/**
 * Locate an already-prepared warm F1 prepared-skin archive on disk without
 * ever triggering cold F1 construction.
 *
 * Uses the exact canonical Campaign 6 F1 spec identity shared by
 * `subjects.ts` (`f1@body-closeups`) and `verifyHumanPreparation.mts`.
 *
 * Lookup order:
 * 1. `AUTOMOVIE_HUMAN_SKIN_ARCHIVE` (explicit file path; throws if missing).
 * 2. `AUTOMOVIE_HUMAN_SKIN_CACHE_DIR/v<version>/<identityHex>`.
 * 3. `<repoRoot>/packages/human/node_modules/.cache/automovie/human-skin/v<version>/<identityHex>`.
 * 4. `<repoRoot>/node_modules/.cache/automovie/human-skin/v<version>/<identityHex>`.
 *
 * When `AUTOMOVIE_REQUIRE_REAL_F1_READBACK` is `"1"` or `"true"`, throws if no
 * warm archive exists on disk so dedicated real-F1 CI jobs cannot pass by
 * silently skipping.
 */
export function resolveWarmF1SkinArchive(
  repoRoot: string,
  env: Readonly<Record<string, string | undefined>> = process.env,
): IWarmF1SkinArchiveResolution {
  const spec: IHumanSkinPreparationSpec = {
    revision: "f1",
    ...serializeHumanMasterLodProfile(AutoMovieHumanF1.masterLod()),
    ...humanCaptureSkinOptions("body-closeups"),
    specimenDigest: f1SpecimenDigest(),
  };
  const wire: IHumanSkinPreparationSpec = JSON.parse(
    JSON.stringify(spec),
  ) as IHumanSkinPreparationSpec;
  const identity: string = AutoMovieHumanPreparedSkin.specIdentity(wire);
  const version: number = AutoMovieHumanPreparedSkin.version;
  const versionDir: string = `v${version}`;
  const hex: string = identity.slice(7);
  const searchedPaths: string[] = [];

  const explicitFile: string | undefined =
    env.AUTOMOVIE_HUMAN_SKIN_ARCHIVE?.trim();
  const explicitIdentity: string | undefined =
    env.AUTOMOVIE_HUMAN_SKIN_IDENTITY?.trim();
  const resolvedIdentity: string =
    explicitFile !== undefined &&
    explicitFile.length > 0 &&
    explicitIdentity !== undefined &&
    explicitIdentity.length > 0
      ? explicitIdentity
      : identity;
  if (explicitFile !== undefined && explicitFile.length > 0) {
    const resolvedFile: string = path.resolve(explicitFile);
    searchedPaths.push(resolvedFile);
    if (!isReadableFile(resolvedFile))
      throw new Error(
        `AUTOMOVIE_HUMAN_SKIN_ARCHIVE points to a missing or unreadable file: ${resolvedFile} (expected F1 ${versionDir}/${resolvedIdentity.slice(7)})`,
      );
    return {
      version,
      identity: resolvedIdentity,
      archivePath: resolvedFile,
      source: "env-file",
      searchedPaths,
    };
  }

  const candidates: readonly {
    readonly source: "env-cache-dir" | "human-cache" | "repo-cache";
    readonly filePath: string;
  }[] = [
    ...(env.AUTOMOVIE_HUMAN_SKIN_CACHE_DIR !== undefined &&
    env.AUTOMOVIE_HUMAN_SKIN_CACHE_DIR.trim().length > 0
      ? [
          {
            source: "env-cache-dir" as const,
            filePath: path.join(
              path.resolve(env.AUTOMOVIE_HUMAN_SKIN_CACHE_DIR.trim()),
              versionDir,
              hex,
            ),
          },
        ]
      : []),
    {
      source: "human-cache" as const,
      filePath: path.join(
        repoRoot,
        "packages",
        "human",
        "node_modules",
        ".cache",
        "automovie",
        "human-skin",
        versionDir,
        hex,
      ),
    },
    {
      source: "repo-cache" as const,
      filePath: path.join(
        repoRoot,
        "node_modules",
        ".cache",
        "automovie",
        "human-skin",
        versionDir,
        hex,
      ),
    },
  ];

  for (const candidate of candidates) {
    searchedPaths.push(candidate.filePath);
    if (isReadableFile(candidate.filePath))
      return {
        version,
        identity,
        archivePath: candidate.filePath,
        source: candidate.source,
        searchedPaths,
      };
  }

  const requireFlag: string | undefined =
    env.AUTOMOVIE_REQUIRE_REAL_F1_READBACK?.trim().toLowerCase();
  if (requireFlag === "1" || requireFlag === "true")
    throw new Error(
      `Real-F1 warm archive required (AUTOMOVIE_REQUIRE_REAL_F1_READBACK=${env.AUTOMOVIE_REQUIRE_REAL_F1_READBACK}) for ${versionDir}/${hex}, but no warm file was found. Searched: ${searchedPaths.join(", ")}`,
    );

  return {
    version,
    identity,
    archivePath: null,
    source: "absent",
    searchedPaths,
  };
}

function isReadableFile(filePath: string): boolean {
  if (!existsSync(filePath)) return false;
  try {
    return statSync(filePath).isFile();
  } catch {
    return false;
  }
}
