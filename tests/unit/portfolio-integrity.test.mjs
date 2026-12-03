import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const ts = require("typescript");

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "../..");
const SRC_DIR = path.join(ROOT_DIR, "src");
const PUBLIC_DIR = path.join(ROOT_DIR, "public");

const moduleCache = new Map();

function resolveTsTarget(fromFile, specifier) {
  let basePath = null;
  if (specifier.startsWith("@/")) {
    basePath = path.join(SRC_DIR, specifier.slice(2));
  } else if (specifier.startsWith("./") || specifier.startsWith("../")) {
    basePath = path.resolve(path.dirname(fromFile), specifier);
  } else {
    return null;
  }

  const candidates = [
    basePath,
    `${basePath}.ts`,
    `${basePath}.tsx`,
    `${basePath}.js`,
    `${basePath}.mjs`,
    path.join(basePath, "index.ts"),
    path.join(basePath, "index.tsx"),
  ];
  for (const cand of candidates) {
    if (fs.existsSync(cand) && fs.statSync(cand).isFile()) {
      return cand;
    }
  }
  throw new Error(`Cannot resolve "${specifier}" from "${fromFile}"`);
}

function loadTsModule(filePath) {
  const absPath = path.resolve(filePath);
  if (moduleCache.has(absPath)) {
    return moduleCache.get(absPath).exports;
  }

  const source = fs.readFileSync(absPath, "utf8");
  const { outputText } = ts.transpileModule(source, {
    fileName: absPath,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
      jsx: ts.JsxEmit.ReactJSX,
      esModuleInterop: true,
    },
  });

  const mod = { exports: {} };
  moduleCache.set(absPath, mod);

  const customRequire = (specifier) => {
    const resolved = resolveTsTarget(absPath, specifier);
    if (resolved) {
      return loadTsModule(resolved);
    }
    return require(specifier);
  };

  const wrapped = `(function(exports, require, module, __filename, __dirname) {\n${outputText}\n})`;
  const fn = vm.runInThisContext(wrapped, { filename: absPath });
  fn(mod.exports, customRequire, mod, absPath, path.dirname(absPath));
  return mod.exports;
}

function walkFiles(dir, exts) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

function stripCommentsPreserveLines(source) {
  // Replace block, line, and JSX comments while preserving line count
  return source
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "))
    .replace(/(^|[^:\\])\/\/[^\n]*/g, (m, prefix) => `${prefix}`);
}

const projectsMod = loadTsModule(path.join(SRC_DIR, "data/projects.ts"));
const appDataMod = loadTsModule(path.join(SRC_DIR, "app/data.ts"));
const chatContextMod = loadTsModule(path.join(SRC_DIR, "app/lib/chat-context.ts"));

test("1. 16-Project Catalog Audit (4 Spotlights + 12 Archive Dossiers)", () => {
  const { SPOTLIGHT_PROJECTS, ARCHIVE_PROJECTS, ALL_PROJECTS } = projectsMod;

  assert.equal(SPOTLIGHT_PROJECTS.length, 4, "Expected 4 Spotlight projects");
  assert.deepEqual(
    SPOTLIGHT_PROJECTS.map((p) => p.slug),
    ["synapse-pl", "forecast-harness", "paperchat", "lumen"]
  );

  assert.equal(ARCHIVE_PROJECTS.length, 12, "Expected 12 Archive projects");
  const archiveSlugs = new Set(ARCHIVE_PROJECTS.map((p) => p.slug));
  for (const deepDiveSlug of ["ad-measurement", "deriv", "churn", "smartmeter"]) {
    assert.ok(archiveSlugs.has(deepDiveSlug), `Missing Tier 1.5 slug ${deepDiveSlug}`);
  }

  assert.equal(ALL_PROJECTS.length, 16, "Expected 16 total projects");
  const uniqueSlugs = new Set(ALL_PROJECTS.map((p) => p.slug));
  assert.equal(uniqueSlugs.size, 16, "Duplicate project slugs found");

  const expectedIndices = Array.from({ length: 16 }, (_, i) =>
    String(i + 1).padStart(2, "0")
  );
  assert.deepEqual(
    ALL_PROJECTS.map((p) => p.index),
    expectedIndices,
    "Project indices must run sequentially from 01 to 16"
  );

  for (const p of ALL_PROJECTS) {
    assert.ok(
      typeof p.workflowImpact === "string" && p.workflowImpact.trim().length > 0,
      `Missing workflowImpact on ${p.slug}`
    );
  }

  for (const arch of ARCHIVE_PROJECTS) {
    assert.ok(arch.archiveDossier, `Missing archiveDossier on ${arch.slug}`);
    assert.ok(
      arch.archiveDossier.bottleneck.trim().length > 0,
      `Empty bottleneck on ${arch.slug}`
    );
    assert.ok(
      arch.archiveDossier.systemBuilt.trim().length > 0,
      `Empty systemBuilt on ${arch.slug}`
    );
    assert.ok(
      arch.archiveDossier.impact.trim().length > 0,
      `Empty impact on ${arch.slug}`
    );
  }
});

test("2A. Zero em-dashes in src/data, src/components, and src/app user-facing copy", () => {
  const files = [
    ...walkFiles(path.join(SRC_DIR, "data"), [".ts", ".tsx"]),
    ...walkFiles(path.join(SRC_DIR, "components"), [".ts", ".tsx"]),
    ...walkFiles(path.join(SRC_DIR, "app"), [".ts", ".tsx"]),
  ];

  const hits = [];
  for (const file of files) {
    const raw = fs.readFileSync(file, "utf8");
    const cleaned = stripCommentsPreserveLines(raw);
    const lines = cleaned.split("\n");
    lines.forEach((line, idx) => {
      if (line.includes("\u2014")) {
        hits.push(`${path.relative(ROOT_DIR, file)}:${idx + 1}: ${line.trim()}`);
      }
    });
  }

  assert.equal(
    hits.length,
    0,
    `Found em-dash (\u2014) in user-facing source:\n${hits.join("\n")}`
  );
});

test("2B. Strictly 2 Published IEEE Publications Only (Zero Synapse Under-Review Paper)", () => {
  const { publicationsRows } = appDataMod;
  assert.equal(publicationsRows.length, 2, "Expected strictly 2 publications");
  assert.deepEqual(
    publicationsRows.map((r) => r.venue),
    ["IEEE ITEC-AP 2025", "IEEE ICTMOD 2024"]
  );

  const chatCtx = chatContextMod.buildChatContext();
  assert.ok(chatCtx.includes("IEEE ITEC-AP 2025"));
  assert.ok(chatCtx.includes("IEEE ICTMOD 2024"));
  assert.equal(
    /under review|in review|submitted paper/i.test(chatCtx),
    false,
    "Ask AI context must not mention any under-review paper"
  );
});

test("3. Asset & Media Integrity + Smooth Scroll Prohibition", () => {
  const scanDirs = [
    path.join(SRC_DIR, "data"),
    path.join(SRC_DIR, "components/spotlight"),
  ];
  const assetRegex = /^\/[A-Za-z0-9._/-]+\.(jpg|jpeg|png|webp|svg|mp4|pdf)$/i;
  const generatedRoutes = new Set(["/icon.svg"]);
  const referencedAssets = new Set();

  for (const dir of scanDirs) {
    for (const file of walkFiles(dir, [".ts", ".tsx"])) {
      const content = fs.readFileSync(file, "utf8");
      const sf = ts.createSourceFile(file, content, ts.ScriptTarget.Latest, true);
      const visit = (node) => {
        if (
          ts.isStringLiteral(node) ||
          ts.isNoSubstitutionTemplateLiteral(node)
        ) {
          const val = node.text.trim();
          if (assetRegex.test(val) && !generatedRoutes.has(val)) {
            referencedAssets.add(val);
          }
        }
        ts.forEachChild(node, visit);
      };
      visit(sf);
    }
  }

  assert.ok(referencedAssets.size > 0, "Expected referenced public assets");
  const missing = [];
  for (const rel of referencedAssets) {
    const diskPath = path.join(PUBLIC_DIR, rel.slice(1));
    if (!fs.existsSync(diskPath)) {
      missing.push(rel);
    }
  }
  assert.equal(
    missing.length,
    0,
    `Referenced asset(s) missing from public/: ${missing.join(", ")}`
  );

  const globalsCss = fs.readFileSync(path.join(SRC_DIR, "app/globals.css"), "utf8");
  const htmlBlockMatch = globalsCss.match(/html\s*\{[^}]*\}/s);
  assert.ok(htmlBlockMatch, "Expected html {} block in globals.css");
  assert.equal(
    /scroll-behavior\s*:\s*smooth/i.test(htmlBlockMatch[0]),
    false,
    "html {} must not contain scroll-behavior: smooth"
  );
});

test("4. Ask AI Local Grounding Verification (6 Queries)", () => {
  const { answerFromLocalContext } = chatContextMod;

  const synapseReply = answerFromLocalContext(
    "How does Synapse.PL hit 17s on a $269 FPGA?"
  );
  assert.match(synapseReply, /Synapse/i);
  assert.match(synapseReply, /17s|17-second/i);
  assert.match(synapseReply, /\[source:/i);

  const forecastReply = answerFromLocalContext(
    "Tell me about Forecast Harness leakage checks"
  );
  assert.match(forecastReply, /Forecast Harness/i);
  assert.match(forecastReply, /MAE|leak/i);
  assert.match(forecastReply, /\[source:/i);

  const paperchatReply = answerFromLocalContext(
    "How does PaperChat run under 80MB RAM?"
  );
  assert.match(paperchatReply, /PaperChat/i);
  assert.match(paperchatReply, /80MB/i);
  assert.match(paperchatReply, /\[source:/i);

  const lumenReply = answerFromLocalContext(
    "How does Lumen score multi-LLM consensus?"
  );
  assert.match(lumenReply, /Lumen/i);
  assert.match(lumenReply, /Jaccard|Parallel/i);
  assert.match(lumenReply, /\[source:/i);

  const adReply = answerFromLocalContext(
    "What did the Ad Measurement Study prove?"
  );
  assert.match(adReply, /16\.1M/);
  assert.match(adReply, /1\.32/);
  assert.match(adReply, /68%/);
  assert.match(adReply, /\[source:\s*Ad Measurement Study\]/);

  const pubReply = answerFromLocalContext("What publications does Vikram have?");
  assert.match(pubReply, /IEEE ITEC-AP 2025/);
  assert.match(pubReply, /IEEE ICTMOD 2024/);
  assert.equal(/under review|Synapse/i.test(pubReply), false);
});
