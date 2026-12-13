import { readdirSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const scriptsRoot = path.join(projectRoot, "static", "js");
const files = readdirSync(scriptsRoot)
  .filter((name) => name.endsWith(".js"))
  .map((name) => path.join(scriptsRoot, name));

for (const file of files) {
  const result = spawnSync(process.execPath, ["--check", file], { stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status || 1);
}

console.log(`JavaScript syntax: ${files.length} files checked`);
