import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.cwd();
const packageFiles = ["frontend/package.json", "backend/requirements.txt"];
const forbiddenPackages = [
  /^openai$/i,
  /^@anthropic-ai\/sdk$/i,
  /^@google\/generative-ai$/i,
  /^@google-cloud\/vertexai$/i,
  /^@ai-sdk\/(openai|anthropic|google|vertexai)$/i,
  /^stripe$/i,
  /^razorpay$/i,
  /^paypal-rest-sdk$/i,
  /^@paypal\//i,
  /^paddle-node-sdk$/i,
  /^lemonsqueezy$/i,
];
const forbiddenHosts = [
  /api\.openai\.com/i,
  /api\.anthropic\.com/i,
  /generativelanguage\.googleapis\.com/i,
  /aiplatform\.googleapis\.com/i,
  /api\.groq\.com/i,
  /api\.together\.xyz/i,
  /api\.deepseek\.com/i,
  /api\.mistral\.ai/i,
  /api\.cohere\.ai/i,
  /api\.replicate\.com/i,
  /api\.runpod\.ai/i,
  /api\.stripe\.com/i,
  /api\.razorpay\.com/i,
  /api-m\.paypal\.com/i,
  /checkout\.stripe\.com/i,
];
const ignoredDirs = new Set(["node_modules", "dist", "build", ".git", ".next", "target"]);
const sourceRoots = ["frontend/src", "backend/app"];
const failures = [];

for (const file of packageFiles) {
  const fullPath = join(root, file);
  let contents;
  try {
    contents = readFileSync(fullPath, "utf8");
  } catch {
    continue;
  }

  if (file.endsWith("package.json")) {
    const pkg = JSON.parse(contents);
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    for (const name of Object.keys(deps)) {
      if (forbiddenPackages.some((pattern) => pattern.test(name))) {
        failures.push(`${file}: prohibited paid-provider/payment SDK "${name}"`);
      }
    }
  } else {
    for (const line of contents.split(/\r?\n/)) {
      const match = line.match(/^([A-Za-z0-9_.-]+)==/);
      if (match && forbiddenPackages.some((pattern) => pattern.test(match[1]))) {
        failures.push(`${file}: prohibited paid-provider/payment package "${match[1]}"`);
      }
    }
  }
}

function scanDirectory(directory) {
  for (const entry of readdirSync(directory)) {
    if (ignoredDirs.has(entry)) continue;
    const fullPath = join(directory, entry);
    const info = statSync(fullPath);
    if (info.isDirectory()) {
      scanDirectory(fullPath);
      continue;
    }
    if (!/\.(ts|tsx|js|jsx|py)$/.test(entry)) continue;
    const contents = readFileSync(fullPath, "utf8");
    for (const pattern of forbiddenHosts) {
      if (pattern.test(contents)) {
        failures.push(`${relative(root, fullPath)}: prohibited paid API/payment endpoint matched ${pattern}`);
      }
    }
  }
}

for (const directory of sourceRoots) {
  try {
    scanDirectory(join(root, directory));
  } catch {
    // A source root may not exist in a future split package.
  }
}

if (failures.length) {
  console.error("Free-only policy check failed:");
  for (const failure of failures) console.error(` - ${failure}`);
  process.exit(1);
}

console.log("Free-only policy check passed: no known paid AI-provider or payment SDK/endpoint found.");
