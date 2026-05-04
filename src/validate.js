#!/usr/bin/env node

import fs from "node:fs/promises";
import path from "node:path";

const target = process.argv[2] || "output/scaler-clone";
const requiredFiles = ["index.html", "styles.css", "script.js"];
const requiredHtmlTerms = ["header", "hero", "footer", "scaler"];

async function exists(filePath) {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const missing = [];
  for (const file of requiredFiles) {
    if (!(await exists(path.join(target, file)))) missing.push(file);
  }

  if (missing.length > 0) {
    throw new Error(`Missing required files: ${missing.join(", ")}`);
  }

  const html = (await fs.readFile(path.join(target, "index.html"), "utf8")).toLowerCase();
  const css = await fs.readFile(path.join(target, "styles.css"), "utf8");
  const js = await fs.readFile(path.join(target, "script.js"), "utf8");

  const missingTerms = requiredHtmlTerms.filter((term) => !html.includes(term));
  if (missingTerms.length > 0) {
    throw new Error(`index.html is missing expected terms: ${missingTerms.join(", ")}`);
  }

  if (!html.includes("styles.css")) throw new Error("index.html does not link styles.css");
  if (!html.includes("script.js")) throw new Error("index.html does not load script.js");
  if (css.length < 2000) throw new Error("styles.css looks too small for a high-quality clone");
  if (js.length < 300) throw new Error("script.js looks too small for expected interactions");

  console.log(`Validation passed for ${target}`);
}

main().catch((error) => {
  console.error(`Validation failed: ${error.message}`);
  process.exit(1);
});
