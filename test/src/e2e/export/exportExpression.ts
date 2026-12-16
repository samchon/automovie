import { createRigSubject } from "./createExportRig";

/** Share the edited native recipient fixture with both SDK hosts and the CLI. */
export const { exportRequest, exportSource } = createRigSubject("glb", "expression");
