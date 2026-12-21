import { readFileSync } from "node:fs";
import { defineConfig } from "tsdown";

const pkg = JSON.parse(readFileSync("package.json", "utf8")) as {
  version: string;
};

export default defineConfig({
  entry: ["src/index.ts"],
  outDir: "dist",
  platform: "node",
  format: "esm",
  define: {
    BUILD_VERSION: JSON.stringify(pkg.version),
  },
  deps: {
    alwaysBundle: [/.*/],
  },
  copy: ["SKILL.md"],
  dts: false,
  outExtensions: () => ({ js: ".js" }),
  exe: {
    fileName: "linear",
    outDir: "dist",
    targets: [
      { platform: "linux", arch: "x64", nodeVersion: "26.15.1" },
      { platform: "linux", arch: "arm64", nodeVersion: "26.15.1" },
      { platform: "darwin", arch: "arm64", nodeVersion: "26.15.1" },
    ],
  },
});
