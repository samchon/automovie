import * as archetypes from "../../../packages/archetypes/src/index";
import * as cli from "../../../packages/cli/src/index";
import * as engine from "../../../packages/engine/src/index";
import * as evidence from "../../../packages/evidence/src/index";
import * as gallery from "../../../gallery/src/index";
import * as human from "../../../packages/human/src/index";
import * as ingest from "../../../packages/ingest/src/index";
import * as interfaces from "../../../packages/interface/src/index";
import * as motions from "../../../packages/motions/src/index";
import * as recovery from "../../../packages/recovery/src/index";
import * as render from "../../../packages/render/src/index";
import * as template from "../../../packages/template/src/index";
import * as viewer from "../../../packages/viewer/src/index";

/**
 * Bring every package's public entry into the test program.
 *
 * The test ttsc watch checks only the files the program reaches. Importing each package index
 * and using it once makes the watch type-check all package sources. Nothing runs this module.
 */
export const typeCoverage = {
  archetypes,
  cli,
  engine,
  evidence,
  gallery,
  human,
  ingest,
  interfaces,
  motions,
  recovery,
  render,
  template,
  viewer,
};
