import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { createHash } from "node:crypto";
import { zipSync } from "fflate";

const engineSlug = process.env.ENGINE_SLUG || "pick-1-of-x-vocabulary";
const buildRoot = "dist";
const releaseRoot = "release";

async function collectFiles(directory) {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) result.push(...await collectFiles(path));
    else result.push(path);
  }
  return result;
}

function asZipPath(path) {
  return relative(buildRoot, path).split(sep).join("/");
}

await rm(releaseRoot, { recursive: true, force: true });
await mkdir(releaseRoot, { recursive: true });
const files = await collectFiles(buildRoot);
const engineEntries = {};
const languageEntries = {};

for (const file of files) {
  const path = asZipPath(file);
  const data = await readFile(file);
  if (path.startsWith("lang/")) {
    languageEntries[path] = data;
  } else {
    engineEntries[path] = data;
  }
}

if (!engineEntries["index.html"]) throw new Error("The engine build is missing index.html at its root.");
if (Object.keys(languageEntries).length === 0) throw new Error("The English language pack is empty.");

const engineZip = zipSync(engineEntries, { level: 6 });
const languageZip = zipSync(languageEntries, { level: 6 });
await writeFile(join(releaseRoot, `${engineSlug}-core.zip`), engineZip);
await writeFile(join(releaseRoot, `${engineSlug}-lang-english.zip`), languageZip);
await writeFile(
  join(releaseRoot, "SHA256SUMS"),
  [
    `${createHash("sha256").update(engineZip).digest("hex")}  ${engineSlug}-core.zip`,
    `${createHash("sha256").update(languageZip).digest("hex")}  ${engineSlug}-lang-english.zip`,
  ].join("\n"),
);

console.log(`Created ${engineSlug}-core.zip and ${engineSlug}-lang-english.zip.`);
