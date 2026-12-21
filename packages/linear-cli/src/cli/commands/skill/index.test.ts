import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, test } from "vitest";
import {
  parseSkillName,
  resolveInstalledSkill,
  skillCandidateDirs,
} from "./index";

const SKILL_CONTENT = `---
name: test-skill
description: "A test skill."
---

# Test skill
`;

let tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(
    tempDirs.map((dir) => rm(dir, { recursive: true, force: true })),
  );
  tempDirs = [];
});

async function makeSkillDir(withSkill: boolean): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "skill-path-"));
  tempDirs.push(dir);
  if (withSkill) {
    await writeFile(join(dir, "SKILL.md"), SKILL_CONTENT);
  }
  return dir;
}

describe("parseSkillName", () => {
  test("reads the name from frontmatter", () => {
    expect(parseSkillName(SKILL_CONTENT)).toBe("test-skill");
  });

  test("returns undefined without frontmatter", () => {
    expect(parseSkillName("# Just markdown\n")).toBeUndefined();
    expect(parseSkillName("---\ntitle: x\n---\nbody\n")).toBeUndefined();
  });
});

describe("resolveInstalledSkill", () => {
  test("finds SKILL.md next to the directory", async () => {
    const dir = await makeSkillDir(true);
    const result = await resolveInstalledSkill([dir]);

    expect(result).not.toBeNull();
    expect(result?.path).toBe(join(dir, "SKILL.md"));
    expect(result?.name).toBe("test-skill");
  });

  test("finds SKILL.md one directory up", async () => {
    const root = await makeSkillDir(true);
    const nested = join(root, "dist");
    await mkdir(nested);

    const result = await resolveInstalledSkill([nested]);
    expect(result?.path).toBe(join(root, "SKILL.md"));
  });

  test("returns null when no readable SKILL.md exists", async () => {
    const dir = await makeSkillDir(false);
    expect(await resolveInstalledSkill([dir])).toBeNull();
  });

  test("returns the first candidate that has a SKILL.md", async () => {
    const missing = await makeSkillDir(false);
    const existing = await makeSkillDir(true);

    const result = await resolveInstalledSkill([missing, existing]);
    expect(result?.path).toBe(join(existing, "SKILL.md"));
  });
});

describe("skillCandidateDirs", () => {
  test("returns at least one directory", async () => {
    const dirs = await skillCandidateDirs();
    expect(dirs.length).toBeGreaterThan(0);
  });
});
