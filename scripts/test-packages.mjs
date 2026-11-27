import { readFile, readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import { unzipSync } from "fflate";

const releaseRoot = "release";
const names = (await readdir(releaseRoot)).filter((name) => name.endsWith(".zip")).sort();
if (names.length !== 2) throw new Error(`Expected exactly two ZIP files; found ${names.length}.`);

const engineName = names.find((name) => name.endsWith("-core.zip"));
const languageName = names.find((name) => name.endsWith("-lang-english.zip"));
if (!engineName || !languageName) throw new Error("Expected one engine -core ZIP and one English language ZIP.");

const [engineBytes, languageBytes] = await Promise.all([
  readFile(join(releaseRoot, engineName)),
  readFile(join(releaseRoot, languageName)),
]);
if (engineBytes.byteLength > 200 * 1024 * 1024 || languageBytes.byteLength > 200 * 1024 * 1024) {
  throw new Error("A package exceeds the 200 MB Curious Reader limit.");
}

const engine = unzipSync(engineBytes);
const language = unzipSync(languageBytes);
const enginePaths = Object.keys(engine);
const languagePaths = Object.keys(language);
if (!enginePaths.includes("index.html")) throw new Error("index.html is not at the engine ZIP root.");
if (enginePaths.some((path) => path.startsWith("lang/"))) throw new Error("The engine ZIP contains a language subtree.");
if (languagePaths.some((path) => !path.startsWith("lang/english/"))) throw new Error("The language ZIP contains content outside lang/english/.");
const duplicates = enginePaths.filter((path) => languagePaths.includes(path));
if (duplicates.length > 0) throw new Error(`ZIP tiers overlap: ${duplicates.join(", ")}`);
if (!languagePaths.includes("lang/english/pick_one.json")) throw new Error("The language data file is missing.");
if ([...enginePaths, ...languagePaths].some((path) => path.endsWith(".map"))) throw new Error("A source map was packaged.");

for (const name of names) {
  const size = (await stat(join(releaseRoot, name))).size;
  if (size <= 0) throw new Error(`${name} is empty.`);
}

console.log(`Package checks passed for ${engineName} and ${languageName}.`);
