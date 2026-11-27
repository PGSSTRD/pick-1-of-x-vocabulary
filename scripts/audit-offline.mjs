import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

const root = "dist";
const files = [];

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await walk(path);
    else files.push(path);
  }
}

await walk(root);
const forbidden = [];
for (const file of files) {
  if (file.endsWith(".map")) forbidden.push(`${file}: source map`);
  if (!/\.(html|css|js|json)$/i.test(file)) continue;
  const text = await readFile(file, "utf8");
  if (/src=["']\/|href=["']\/|url\(\s*["']?\//i.test(text)) forbidden.push(`${file}: root-relative local path`);
  if (/\.(html|css)$/i.test(file) && /(?:src|href)=["']https?:\/\/|url\(\s*["']?https?:\/\/|@import\s+["']https?:\/\//i.test(text)) {
    forbidden.push(`${file}: external asset reference`);
  }
  if (/\.js$/i.test(file) && /\b(?:fetch|WebSocket|EventSource)\s*\(|\b(?:serviceWorker\s*\.\s*register|sendBeacon)\s*\(/.test(text)) {
    forbidden.push(`${file}: runtime network or service-worker primitive`);
  }
  if (/lang[\\/].*\.json$/i.test(file) && /(?:https?:)?\/\//.test(text)) {
    forbidden.push(`${file}: non-relative network URL in language data`);
  }
}

if (forbidden.length > 0) {
  console.error(forbidden.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Offline audit passed for ${files.length} files.`);
}
