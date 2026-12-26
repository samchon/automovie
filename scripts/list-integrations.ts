import { listIntegrations } from "@automovie/config/integrations";

// The `test-run` workflow reads the runs as the matrix of its integration job.
console.log(JSON.stringify(listIntegrations(process.cwd())));
