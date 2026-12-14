const { spawn } = require("node:child_process");
const { rmSync } = require("node:fs");
const path = require("node:path");

process.chdir(path.resolve(__dirname, ".."));
const dev = process.argv.includes("--dev");
const children = new Set();
let stopping = false;

function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) child.kill();
}

// Run local CLIs directly, without npm subprocesses or shell wrappers.
function start(pkg, command, args) {
  const dir = path.resolve("node_modules", pkg);
  const { bin } = require(path.join(dir, "package.json"));
  const child = spawn(process.execPath, [path.join(dir, bin[command]), ...args], {
    stdio: "inherit",
  });
  children.add(child);
  child.on("error", (error) => {
    console.error(error);
    stop(1);
  });
  child.once("exit", (code) => {
    children.delete(child);
    if (dev || code !== 0) stop(code || 1);
  });
}

process.once("SIGINT", () => stop(130));
process.once("SIGTERM", () => stop(143));
rmSync("_site", { recursive: true, force: true });
try {
  start("@11ty/eleventy", "eleventy", dev ? ["--serve", "--watch", "--incremental"] : []);
  start("@tailwindcss/cli", "tailwindcss", [
    "-i", "./styles/tailwind.css", "-o", "./_site/base.css",
    dev ? "--watch=always" : "--minify",
  ]);
} catch (error) {
  console.error(error);
  stop(1);
}
