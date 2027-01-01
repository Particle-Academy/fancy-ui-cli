import { describe, expect, it } from "vitest";
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { unifiedDiff } from "../src/diff.js";

describe("unifiedDiff memory", () => {
  it.each(["equal", "small-edit", "equal-large", "equal-large-crlf"])("handles %s text in a small heap", (mode) => {
    const parent = realpathSync(tmpdir());
    const directory = mkdtempSync(path.join(parent, "fancy-cli-diff-"));
    try {
      for (const name of ["diff", "diff-alignment"]) {
        const sourcePath = fileURLToPath(new URL(`../src/${name}.ts`, import.meta.url));
        if (!existsSync(sourcePath)) continue;
        const source = readFileSync(sourcePath, "utf8");
        writeFileSync(path.join(directory,`${name}.js`),ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText);
      }
      writeFileSync(path.join(directory,"package.json"),'{"type":"module"}');
      writeFileSync(path.join(directory,"run.mjs"),[
        'import assert from "node:assert/strict";',
        'import {unifiedDiff} from "./diff.js";',
        'const line = process.argv[2].startsWith("equal-large") ? "x" : "ordinary line of text";',
        'const count = process.argv[2].startsWith("equal-large") ? 524288 : 2500;',
        'const prefix = Array(count).fill(line).join("\\n") + "\\n";',
        'const suffix = Array(count).fill(line).join("\\n") + "\\n";',
        'const before = prefix + "before\\n" + suffix;',
        'const equal = process.argv[2].startsWith("equal");',
        'const after = process.argv[2].endsWith("crlf") ? before.replace(/\\n/g,"\\r\\n") : equal ? before : prefix + "after\\n" + suffix;',
        'assert(before.length >= 100000);',
        'const result = unifiedDiff(before, after);',
        'if (equal) assert.equal(result, "");',
        'else assert.equal(result, "--- a\\n+++ b\\n@@ -2498,7 +2498,7 @@\\n" + (" " + line + "\\n").repeat(3) + "-before\\n+after\\n" + (" " + line + "\\n").repeat(3));',
        'console.log("exact output");',
      ].join("\n"));
      const result = spawnSync(process.execPath,["--max-old-space-size=96",path.join(directory,"run.mjs"),mode],{encoding:"utf8",timeout:10000,env:{...process.env,NODE_OPTIONS:""}});
      expect(result.error?.message ?? result.stderr).toBe("");
      expect(result.status).toBe(0);
      expect(result.stdout.trim()).toBe("exact output");
    } finally {
      const resolved = realpathSync(directory);
      if (!resolved.startsWith(parent + path.sep)) throw new Error("unexpected fixture directory");
      rmSync(resolved,{recursive:true});
    }
  },15000);

  it("keeps deletion-first ties at repeated common ends", () => {
    expect(unifiedDiff("a\nb\n","b\nb\n")).toBe("--- a\n+++ b\n@@ -1,2 +1,2 @@\n-a\n b\n+b\n");
    expect(unifiedDiff("a\nb\n","b\na\n")).toBe("--- a\n+++ b\n@@ -1,2 +1,2 @@\n-a\n b\n+a\n");
  });
});
