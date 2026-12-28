import { mkdir, copyFile, access } from "node:fs/promises";
import { constants } from "node:fs";

const source = new URL("../index.html", import.meta.url);
const outputDir = new URL("../dist/", import.meta.url);
const output = new URL("../dist/index.html", import.meta.url);

await access(source, constants.R_OK);
await mkdir(outputDir, { recursive: true });
await copyFile(source, output);
console.log("VANTEX Scout build complete: dist/index.html created.");
