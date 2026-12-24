import { copyFile, mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { validateApp } from "./check-app.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT_DIR = resolve(ROOT, "test-site");
const APP_FILENAME = "index-test-supabase.html";

const { appPath, localAssets } = await validateApp();

await mkdir(OUTPUT_DIR, { recursive: true });
await copyFile(appPath, resolve(OUTPUT_DIR, APP_FILENAME));
for (const asset of localAssets) {
  const destination = resolve(OUTPUT_DIR, asset.destination);
  await mkdir(dirname(destination), { recursive: true });
  await copyFile(asset.source, destination);
}

await writeFile(
  resolve(OUTPUT_DIR, "index.html"),
  `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="refresh" content="0; url=./${APP_FILENAME}">
  <title>FSAS Digital Hive test application</title>
</head>
<body>
  <p>Opening the <a href="./${APP_FILENAME}">Supabase test application</a>…</p>
</body>
</html>
`,
);

console.log(`Built test site in ${OUTPUT_DIR}`);
