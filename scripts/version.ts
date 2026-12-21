/**
 * Custom version script that:
 * 1. Runs changeset version (bumps version, updates changelog)
 * 2. Updates schema metadata
 * 3. Builds binaries
 * 4. Computes hashes
 * 5. Updates flake.nix
 */
import { exec } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { promisify } from "node:util";

const run = promisify(exec);

type PackageJson = {
  version: string;
};

const packageDir = "packages/linear-cli";

await run("pnpm changeset version");

const pkg = JSON.parse(
  await readFile(`${packageDir}/package.json`, "utf8"),
) as PackageJson;
const version = pkg.version;
console.log(`Version: ${version}`);

const schemaUrl = `https://raw.githubusercontent.com/aliou/linear-cli/v${version}/schemas/config.schema.json`;
const schema = JSON.parse(
  await readFile(`${packageDir}/schemas/config.schema.json`, "utf8"),
) as Record<string, unknown>;
schema.$id = schemaUrl;
await writeFile(
  `${packageDir}/schemas/config.schema.json`,
  `${JSON.stringify(schema, null, 2)}\n`,
);
console.log("Updated schemas/config.schema.json");

console.log("Building binaries...");
await run("pnpm run build");

console.log("Computing hashes...");
const { stdout: darwinArmHash } = await run(
  `nix hash file --sri ${packageDir}/dist/linear-darwin-arm64`,
);
const { stdout: linuxArmHash } = await run(
  `nix hash file --sri ${packageDir}/dist/linear-linux-arm64`,
);
const { stdout: linuxX64Hash } = await run(
  `nix hash file --sri ${packageDir}/dist/linear-linux-x64`,
);

console.log(`Darwin ARM64 hash: ${darwinArmHash.trim()}`);
console.log(`Linux ARM64 hash: ${linuxArmHash.trim()}`);
console.log(`Linux x64 hash: ${linuxX64Hash.trim()}`);

let flake = await readFile("flake.nix", "utf8");
flake = flake.replace(/version = "[^"]*";/, `version = "${version}";`);
flake = flake.replace(
  /("aarch64-darwin"[\s\S]*?hash = )"sha256-[^"]*"/,
  `$1"${darwinArmHash.trim()}"`,
);
flake = flake.replace(
  /("aarch64-linux"[\s\S]*?hash = )"sha256-[^"]*"/,
  `$1"${linuxArmHash.trim()}"`,
);
flake = flake.replace(
  /("x86_64-linux"[\s\S]*?hash = )"sha256-[^"]*"/,
  `$1"${linuxX64Hash.trim()}"`,
);

await writeFile("flake.nix", flake);
console.log("Updated flake.nix");

await run("rm -rf dist");

console.log(`Ready to release v${version}`);
