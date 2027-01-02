// The workspace launcher resolves packages before this isolated process
// redirects the CLI's public output to the test-owned directory.
const directory = process.env.MOTION_TEST_DIRECTORY;
if (!directory) throw new Error("Missing motion test directory");
process.chdir(directory);
await import("../../../../scripts/motions");
export {};
