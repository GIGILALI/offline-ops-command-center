import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const source = path.join(root, "data");
const target = path.join(root, "dist", "data");

fs.rmSync(target, { recursive: true, force: true });
fs.cpSync(source, target, { recursive: true });
console.log(`Copied editable knowledge base to ${target}`);
