import { readFile, stat } from "node:fs/promises";
import { dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const APP_PATH = resolve(ROOT, "index-test-supabase.html");
const BASE_URL = new URL("https://fsas-digital-hive.invalid/");

export async function validateApp() {
  const html = await readFile(APP_PATH, "utf8");
  if (!html.includes("Supabase Test") || !html.includes("FSAS_SUPABASE")) {
    throw new Error("index-test-supabase.html is not the expected Supabase test application");
  }

  const localAssets = new Map();
  const references = html.matchAll(/\b(?:src|href)\s*=\s*(["'])(.*?)\1/gi);
  for (const [, , value] of references) {
    const url = new URL(value, BASE_URL);
    if (url.protocol === "data:" || url.protocol === "blob:") continue;
    if (url.origin !== BASE_URL.origin) {
      if (url.protocol !== "http:" && url.protocol !== "https:") {
        throw new Error(`Unsupported external asset URL: ${value}`);
      }
      continue;
    }
    if (!url.pathname || url.pathname === "/") continue;

    const assetPath = resolve(ROOT, decodeURIComponent(url.pathname.slice(1)));
    const pathFromRoot = relative(ROOT, assetPath);
    if (pathFromRoot === ".." || pathFromRoot.startsWith(`..${sep}`)) {
      throw new Error(`Asset path escapes the repository: ${value}`);
    }
    const details = await stat(assetPath);
    if (!details.isFile()) throw new Error(`Referenced asset is not a file: ${value}`);
    localAssets.set(assetPath, pathFromRoot);
  }

  return {
    appPath: APP_PATH,
    localAssets: [...localAssets].map(([source, destination]) => ({ source, destination })),
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await validateApp();
  console.log("App check passed: Supabase HTML and all local referenced assets are valid.");
}
