import {
  AutoMovieArchetypeMotorcycle,
  AutoMovieArchetypeTransitBus,
} from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieExportFile,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { exportSedan } from "../../fixtures/e2e-template-sdk/internal/exportSedan";
import type { IExportVehicle } from "./IExportVehicle";
import type { INativeImport } from "./INativeImport";
import type { IReaders } from "./IReaders";
import { createExportCard } from "./createExportCard";
import { createExportOptics } from "./createExportOptics";
import { createExportRig } from "./createExportRig";
import { createExportTimeline } from "./createExportTimeline";
import { createExportVehicle } from "./createExportVehicle";
import { damageExportFiles } from "./damageExportFiles";
import { importNatively } from "./importNatively";
import { inspectNativeCard } from "./inspectNativeCard";
import { inspectNativeOptics } from "./inspectNativeOptics";
import { inspectNativeRest } from "./inspectNativeRest";
import { inspectNativeRig } from "./inspectNativeRig";
import { inspectNativeTimeline } from "./inspectNativeTimeline";
import { inspectNativeVehicle } from "./inspectNativeVehicle";
import { openReaders } from "./openReaders";
import { validateGltf } from "./validateGltf";

/** Observe the actual importers after moving the file set out of its original directory. */
export async function test_e2e_export_native(): Promise<void> {
  const readers: IReaders = await openReaders();
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const subjects: readonly ISubject[] = listSubjects(
      compiler,
      readers.recipient,
    );
    for (const format of ["gltf", "glb"] as const)
      for (const { name, deliver } of subjects) {
        const start: number = performance.now();
        const { files, inspect }: IDelivery = await deliver(format);
        const elapsed: number = performance.now() - start;
        for (const { name: asset } of files) {
          if (!/\.gl(?:b|tf)$/u.test(asset)) continue;
          await validateGltf(files, asset);
          await assert.rejects(
            validateGltf(damageExportFiles(files, "accessor", asset), asset),
            /invalid glTF/u,
          );
        }
        await importNatively(readers, format, files, inspect);
        console.log({
          subject: name,
          format,
          elapsed,
          bytes: files.reduce(
            (sum: number, file: IAutoMovieExportFile): number => sum + file.bytes.byteLength,
            0,
          ),
          processPeakKiB: process.resourceUsage().maxRSS,
          recipient: readers.recipient,
        });
      }
  } finally {
    compiler.close();
  }
}

/** One delivery and what it must be in the readers. */
interface IDelivery {
  readonly files: readonly IAutoMovieExportFile[];
  readonly inspect: (imported: INativeImport) => Promise<void>;
}

interface ISubject {
  readonly name: string;
  readonly deliver: (format: "glb" | "gltf") => Promise<IDelivery>;
}

function listSubjects(
  compiler: AutoMovieCompiler,
  recipient: string,
): ISubject[] {
  const location: IAutoMovieCompilerLocation = {
    file: "test_e2e_export_native.ts",
    line: 72,
    column: 3,
  };
  return [
    {
      name: "timeline",
      deliver: async (format) => ({ files: await createExportTimeline(format, recipient), inspect: inspectNativeTimeline }),
    },
    {
      name: "optics",
      deliver: async (format) => ({ files: await createExportOptics(format, recipient), inspect: inspectNativeOptics }),
    },
    ...(["part", "skeleton", "eight", "turn", "expression"] as const).map((
      kind,
    ): ISubject => ({
      name: kind,
      deliver: async (format) => ({
        files: await createExportRig(format, kind, recipient),
        inspect: (imported: INativeImport): Promise<void> => inspectNativeRig(kind, imported),
      }),
    })),
    {
      name: "rest",
      deliver: async (format) => ({ files: await createExportRig(format, "rest", recipient), inspect: inspectNativeRest }),
    },
    ...[
      exportSedan(),
      AutoMovieArchetypeTransitBus.create({ location, aisleWidth: 0.59 }),
      AutoMovieArchetypeMotorcycle.create({
        location, kind: "motorcycle", model: "mt07",
        seatWidth: 0.3, seatDepth: 0.35, gripDiameter: 0.022225, forkRise: 0.2, forkBack: 0.3,
        pegRadius: 0.012, footrestHeight: 0.34,
      }),
    ].map((declaration): ISubject => {
      const vehicle: IExportVehicle = createExportVehicle(compiler, declaration, recipient);
      return {
        name: vehicle.name,
        async deliver(format: "glb" | "gltf"): Promise<IDelivery> {
          const { files, pointers } = await vehicle.deliver(format);
          return {
            files,
            inspect: (imported: INativeImport): Promise<void> => inspectNativeVehicle(vehicle, pointers, imported),
          };
        },
      };
    }),
    {
      name: "card",
      async deliver(format: "glb" | "gltf"): Promise<IDelivery> {
        const files: readonly IAutoMovieExportFile[] = await createExportCard(format, recipient);
        assert.ok(files.reduce((
          sum: number,
          file: IAutoMovieExportFile,
        ): number => sum + file.bytes.byteLength, 0) <= 65536);
        return { files, inspect: inspectNativeCard };
      },
    },
  ];
}
