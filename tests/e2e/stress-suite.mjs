import fs from "node:fs";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "../..");
const FAILURES_DIR = path.join(ROOT_DIR, "tests/e2e/failures");
const PORT = 3099;
const BASE_URL = `http://127.0.0.1:${PORT}`;

const SPOTLIGHT_SLUGS = [
  "synapse-pl",
  "forecast-harness",
  "paperchat",
  "lumen",
];

const ARCHIVE_SLUGS = [
  "ad-measurement",
  "deriv",
  "churn",
  "syncrow",
  "pitch",
  "audit",
  "smartmeter",
  "powerquality",
  "smartbin",
  "carbon",
  "retail",
  "rgbled",
];

const ALL_ROUTES = [
  "/",
  ...SPOTLIGHT_SLUGS.map((s) => `/projects/${s}`),
  ...ARCHIVE_SLUGS.map((s) => `/projects/${s}`),
];

const ledger = [];

function recordResult(suite, name, status, details = "") {
  ledger.push({ suite, name, status, details });
  const icon = status === "PASS" ? "PASS" : "FAIL";
  console.log(`[${icon}] [${suite}] ${name}${details ? ` -- ${details}` : ""}`);
}

async function captureFailureScreenshot(page, label) {
  if (!page) return "";
  try {
    fs.mkdirSync(FAILURES_DIR, { recursive: true });
    const safe = label.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 70);
    const outPath = path.join(FAILURES_DIR, `${safe}.png`);
    await page.screenshot({ path: outPath, fullPage: false });
    return outPath;
  } catch {
    return "";
  }
}

async function runCheck(suite, name, getPage, fn) {
  try {
    const info = await fn();
    recordResult(suite, name, "PASS", info || "");
  } catch (err) {
    const page = typeof getPage === "function" ? getPage() : getPage;
    const shot = await captureFailureScreenshot(page, `${suite}-${name}`);
    const msg = err instanceof Error ? err.message : String(err);
    recordResult(
      suite,
      name,
      "FAIL",
      shot ? `${msg} (screenshot: ${shot})` : msg
    );
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function launchBrowser() {
  try {
    return await chromium.launch({ headless: true });
  } catch {
    return await chromium.launch({ channel: "chrome", headless: true });
  }
}

async function waitForServer(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.status === 200) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Timed out waiting for production server at ${url}`);
}

function attachListeners(page) {
  const consoleErrors = [];
  const pageErrors = [];
  const httpErrors = [];

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      consoleErrors.push(msg.text());
    }
  });
  page.on("pageerror", (err) => {
    pageErrors.push(err.message);
  });
  page.on("response", (res) => {
    if (res.status() >= 400) {
      httpErrors.push(`${res.status()} ${res.url()}`);
    }
  });

  return {
    consoleErrors,
    pageErrors,
    httpErrors,
    reset() {
      consoleErrors.length = 0;
      pageErrors.length = 0;
      httpErrors.length = 0;
    },
    assertClean(label) {
      assert(
        consoleErrors.length === 0,
        `${label} console errors (${consoleErrors.length}): ${consoleErrors.join(" | ")}`
      );
      assert(
        pageErrors.length === 0,
        `${label} page errors (${pageErrors.length}): ${pageErrors.join(" | ")}`
      );
      assert(
        httpErrors.length === 0,
        `${label} HTTP>=400 (${httpErrors.length}): ${httpErrors.join(" | ")}`
      );
    },
  };
}

async function verifyRouteOnViewport(browser, route, viewport, hasTouch, isMobile) {
  const context = await browser.newContext({ viewport, hasTouch });
  const page = await context.newPage();
  const tracker = attachListeners(page);

  await runCheck(
    `Suite 1 (${isMobile ? "Mobile 390x844" : "Desktop 1280x800"})`,
    route,
    () => page,
    async () => {
      const res = await page.goto(`${BASE_URL}${route}`, {
        waitUntil: "networkidle",
        timeout: 30000,
      });
      assert(res && res.status() === 200, `Expected HTTP 200, got ${res?.status()}`);
      await page.waitForTimeout(350);

      // Horizontal overflow
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      assert(
        overflow.scrollWidth <= overflow.innerWidth,
        `Horizontal overflow: scrollWidth=${overflow.scrollWidth} > innerWidth=${overflow.innerWidth}`
      );

      // Visible images loaded cleanly
      const brokenImages = await page.evaluate(() => {
        const imgs = Array.from(document.querySelectorAll("img"));
        return imgs
          .filter((img) => {
            const rect = img.getBoundingClientRect();
            const cs = window.getComputedStyle(img);
            return (
              rect.width > 0 &&
              rect.height > 0 &&
              cs.visibility !== "hidden" &&
              cs.display !== "none" &&
              cs.opacity !== "0"
            );
          })
          .filter((img) => !img.complete || img.naturalWidth === 0)
          .map((img) => img.getAttribute("src"));
      });
      assert(
        brokenImages.length === 0,
        `Broken visible images: ${brokenImages.join(", ")}`
      );

      // Videos have preload="none" & reachable poster
      const videoPosters = await page.evaluate(() => {
        const vids = Array.from(document.querySelectorAll("video"));
        return vids.map((v) => ({
          preload: v.getAttribute("preload"),
          poster: v.getAttribute("poster"),
        }));
      });
      for (const vp of videoPosters) {
        assert(
          vp.preload === "none",
          `Video preload="${vp.preload}" expected "none"`
        );
        assert(vp.poster, "Video missing poster attribute");
        const posterRes = await fetch(`${BASE_URL}${vp.poster}`);
        assert(
          posterRes.status === 200,
          `Video poster ${vp.poster} returned HTTP ${posterRes.status}`
        );
      }

      // Meta tags + zero em-dashes
      if (!isMobile) {
        const meta = await page.evaluate(() => ({
          title: document.title,
          ogTitle: document
            .querySelector('meta[property="og:title"]')
            ?.getAttribute("content"),
          ogDesc: document
            .querySelector('meta[property="og:description"]')
            ?.getAttribute("content"),
          twitterCard: document
            .querySelector('meta[name="twitter:card"]')
            ?.getAttribute("content"),
        }));
        assert(meta.title && meta.title.trim().length > 0, "Missing <title>");
        assert(meta.ogTitle && meta.ogTitle.trim().length > 0, "Missing og:title");
        assert(
          meta.ogDesc && meta.ogDesc.trim().length > 0,
          "Missing og:description"
        );
        assert(
          meta.twitterCard && meta.twitterCard.trim().length > 0,
          "Missing twitter:card"
        );
        for (const [k, v] of Object.entries(meta)) {
          assert(
            !String(v).includes("\u2014"),
            `Meta ${k} contains em-dash: ${v}`
          );
        }
      }

      tracker.assertClean(route);
      return `${overflow.scrollWidth}/${overflow.innerWidth}px`;
    }
  );

  await context.close();
}

async function runSuite2DrawerHeroStress(browser) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const tracker = attachListeners(page);

  await runCheck(
    "Suite 2 (Drawer + Hero Collision)",
    "Test A: Ask AI Wheel/Key Isolation at y=0",
    () => page,
    async () => {
      await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
      await page.waitForTimeout(450);
      await page.locator('header button:has-text("Ask AI")').first().click();
      await page.waitForTimeout(550);

      // Rapid wheel over dimmed left Hero
      await page.mouse.move(260, 400);
      for (let i = 0; i < 20; i++) {
        await page.mouse.wheel(0, 180);
      }
      // Rapid wheel inside Ask AI drawer
      await page.mouse.move(1060, 400);
      for (let i = 0; i < 20; i++) {
        await page.mouse.wheel(0, 180);
      }
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Space");
      await page.waitForTimeout(250);

      const state = await page.evaluate(() => {
        const hero = document.getElementById("hero");
        return {
          scrollY: window.scrollY,
          heroTop: hero ? Math.round(hero.getBoundingClientRect().top) : null,
          overflow: document.documentElement.style.overflow,
        };
      });
      assert(state.scrollY === 0, `Expected scrollY === 0, got ${state.scrollY}`);
      assert(state.heroTop === 0, `Hero shifted: heroTop=${state.heroTop}`);
      assert(state.overflow === "hidden", `Expected html overflow hidden`);
      tracker.assertClean("Test A");
      return "scrollY=0 locked";
    }
  );

  await runCheck(
    "Suite 2 (Drawer + Hero Collision)",
    "Test B: Post-Close Shell Recovery & Hero Advance",
    () => page,
    async () => {
      // Close via clicking pushed canvas scrim
      await page.mouse.click(200, 400);
      await page.waitForTimeout(900);

      let state = await page.evaluate(() => {
        const vp = document.querySelector("[data-shell-viewport]");
        return {
          overflow: document.documentElement.style.overflow,
          transform: vp ? window.getComputedStyle(vp).transform : null,
        };
      });
      assert(state.overflow !== "hidden", `Overflow remained locked: ${state.overflow}`);
      assert(state.transform === "none", `Stuck transform after scrim close: ${state.transform}`);

      // Reopen & close via [ X ]
      await page.locator('header button:has-text("Ask AI")').first().click();
      await page.waitForTimeout(600);
      await page.locator('[aria-label="Close Ask AI"]').first().click();
      await page.waitForTimeout(900);

      state = await page.evaluate(() => {
        const vp = document.querySelector("[data-shell-viewport]");
        return {
          overflow: document.documentElement.style.overflow,
          transform: vp ? window.getComputedStyle(vp).transform : null,
        };
      });
      assert(state.overflow !== "hidden", `Overflow stuck after [X] close`);
      assert(state.transform === "none", `Stuck transform after [X] close: ${state.transform}`);

      // Scroll from Hero (allow Hero suck-in + auto-scroll transition to finish)
      await page.mouse.move(640, 400);
      await page.mouse.wheel(0, 180);
      await page.waitForFunction(() => window.scrollY > 150, { timeout: 3500 });
      const afterY = await page.evaluate(() => window.scrollY);
      assert(afterY > 150, `Hero failed to advance after close: scrollY=${afterY}`);
      tracker.assertClean("Test B");
      return `advanced scrollY=${Math.round(afterY)}`;
    }
  );

  await runCheck(
    "Suite 2 (Drawer + Hero Collision)",
    "Test C: Work Mid-Transition Collision",
    () => page,
    async () => {
      tracker.reset();
      await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
      await page.waitForTimeout(450);

      await page.mouse.move(640, 400);
      await page.mouse.wheel(0, 160);
      await page.waitForTimeout(60);
      await page.locator('header button:has-text("Work")').first().click({ force: true });
      await page.waitForTimeout(600);

      assert(!page.url().includes("#work"), `URL jumped to #work: ${page.url()}`);
      const bayVisible = await page.locator("[data-dossier-bay]").isVisible();
      assert(bayVisible, "DossierPushBay did not become visible");

      await page.keyboard.press("Escape");
      await page.waitForTimeout(900);
      const transform = await page.evaluate(() => {
        const vp = document.querySelector("[data-shell-viewport]");
        return vp ? window.getComputedStyle(vp).transform : null;
      });
      assert(transform === "none", `Transform stuck after Escape: ${transform}`);
      tracker.assertClean("Test C");
      return "no #work jump, Escape clean";
    }
  );

  await runCheck(
    "Suite 2 (Drawer + Hero Collision)",
    "Test D: 10-Cycle Rapid Spam Toggle Chaos",
    () => page,
    async () => {
      tracker.reset();
      await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
      await page.waitForTimeout(450);

      const workBtn = page.locator('header button:has-text("Work")').first();
      const aiBtn = page.locator('header button:has-text("Ask AI")').first();

      for (let i = 0; i < 10; i++) {
        await workBtn.click({ force: true });
        await page.waitForTimeout(60);
        await aiBtn.click({ force: true });
        await page.waitForTimeout(60);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(60);
        await workBtn.click({ force: true });
        await page.waitForTimeout(60);
        await page.keyboard.press("Escape");
        await page.waitForTimeout(60);
      }

      await page.waitForTimeout(800);
      const settled = await page.evaluate(() => {
        const vp = document.querySelector("[data-shell-viewport]");
        return {
          transform: vp ? window.getComputedStyle(vp).transform : null,
          overflow: document.documentElement.style.overflow,
        };
      });
      assert(settled.transform === "none", `Stuck transform after chaos: ${settled.transform}`);
      assert(settled.overflow !== "hidden", `Locked overflow after chaos: ${settled.overflow}`);

      await page.mouse.move(640, 400);
      await page.mouse.wheel(0, 180);
      await page.waitForFunction(() => window.scrollY > 150, { timeout: 3500 });
      const y = await page.evaluate(() => window.scrollY);
      assert(y > 150, `Normal scroll broken after chaos: scrollY=${y}`);
      tracker.assertClean("Test D");
      return `10 cycles clean, scrollY=${Math.round(y)}`;
    }
  );

  await context.close();
}

async function runSuite3ContactVerification(browser) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const page = await context.newPage();
  const tracker = attachListeners(page);

  await runCheck(
    "Suite 3 (Contact & Dust Fade)",
    "Contact Volumetric ASCII + Particle Fade + Copy Email",
    () => page,
    async () => {
      await page.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
      await page.evaluate(() => {
        window.scrollTo(0, document.documentElement.scrollHeight);
      });
      await page.waitForTimeout(900);

      const state = await page.evaluate(() => {
        const ascii = document.querySelector('[data-volumetric-ascii="contact"]');
        const stage = document.querySelector("[data-persistent-stage]");
        const stageOpacity = stage
          ? parseFloat(window.getComputedStyle(stage).opacity)
          : null;
        return {
          hasAscii: Boolean(ascii),
          asciiActive: ascii?.getAttribute("data-ascii-active"),
          stageOpacity,
          stageAttr: stage?.getAttribute("data-stage-opacity"),
        };
      });

      assert(state.hasAscii, "Contact AsciiVolumetricHero not mounted");
      assert(
        state.stageOpacity !== null && state.stageOpacity <= 0.15,
        `PersistentParticleStage stayed visible over Contact: opacity=${state.stageOpacity} (attr=${state.stageAttr})`
      );

      const copyBtn = page.locator("[data-copy-email]");
      await copyBtn.click();
      await page.waitForTimeout(200);
      const copyText = (await copyBtn.innerText()).trim();
      assert(
        copyText.includes("COPIED"),
        `Expected copied confirmation text, got "${copyText}"`
      );
      tracker.assertClean("Contact CTA");
      return `stageOpacity=${state.stageOpacity}, ${copyText}`;
    }
  );

  await context.close();
}

async function runSuite4BenchesAndSpotlights(browser) {
  // 4A. Interactive Benches on Desktop & Mobile
  for (const vpInfo of [
    { name: "Desktop", viewport: { width: 1280, height: 800 }, hasTouch: false, mobile: false },
    { name: "Mobile", viewport: { width: 390, height: 844 }, hasTouch: true, mobile: true },
  ]) {
    const context = await browser.newContext({
      viewport: vpInfo.viewport,
      hasTouch: vpInfo.hasTouch,
    });
    const page = await context.newPage();
    const tracker = attachListeners(page);

    const checkMobileBenchTargets = async (route) => {
      if (!vpInfo.mobile) return;
      const metrics = await page.evaluate(() => {
        const bench = document.querySelector("[data-proof-bench]");
        if (!bench) return { missing: true };
        const controls = Array.from(
          bench.querySelectorAll('button, input[type="range"]')
        ).filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        });
        const tooShort = controls
          .filter((el) => el.getBoundingClientRect().height < 43.5)
          .map((el) => ({
            text: el.textContent?.trim() || el.id,
            h: Math.round(el.getBoundingClientRect().height * 10) / 10,
          }));
        return {
          count: controls.length,
          tooShort,
          overflow:
            document.documentElement.scrollWidth > window.innerWidth
              ? `${document.documentElement.scrollWidth}>${window.innerWidth}`
              : null,
        };
      });
      assert(!metrics.missing, `Missing [data-proof-bench] on ${route}`);
      assert(!metrics.overflow, `Mobile overflow on ${route}: ${metrics.overflow}`);
      assert(
        metrics.tooShort.length === 0,
        `Tap targets < 44px on ${route}: ${JSON.stringify(metrics.tooShort)}`
      );
    };

    await runCheck(
      `Suite 4A (${vpInfo.name} Benches)`,
      "AdMeasurementBench interactions",
      () => page,
      async () => {
        tracker.reset();
        await page.goto(`${BASE_URL}/projects/ad-measurement`, {
          waitUntil: "networkidle",
        });
        await page.locator('[data-proof-bench="ad-measurement"]').scrollIntoViewIfNeeded();
        await checkMobileBenchTargets("/projects/ad-measurement");

        await page.getByRole("tab", { name: /CRITEO UPLIFT CAPTURE/i }).click();
        await page.getByRole("button", { name: "RANDOM 20%" }).click();
        let text = await page.locator('[data-proof-bench="ad-measurement"]').innerText();
        assert(text.includes("48 pp vs. LightGBM"), "RANDOM 20% readout missing");

        await page.getByRole("button", { name: "100% BROADCAST" }).click();
        text = await page.locator('[data-proof-bench="ad-measurement"]').innerText();
        assert(text.includes("13.98M ITT cohort"), "100% BROADCAST readout missing");

        await page.getByRole("button", { name: "TOP 20% TARGETED" }).click();
        await page.getByRole("tab", { name: /TRANSPARENT NULLS/i }).click();
        text = await page.locator('[data-proof-bench="ad-measurement"]').innerText();
        assert(text.includes("Naive MAE 228 vs. 273"), "Transparent Nulls readout missing");
        await checkMobileBenchTargets("/projects/ad-measurement (nulls)");
        tracker.assertClean("AdMeasurementBench");
        return "all tabs & presets updated";
      }
    );

    await runCheck(
      `Suite 4A (${vpInfo.name} Benches)`,
      "DerivRiskBench slider & gates",
      () => page,
      async () => {
        tracker.reset();
        await page.goto(`${BASE_URL}/projects/deriv`, {
          waitUntil: "networkidle",
        });
        await page.locator('[data-proof-bench="deriv"]').scrollIntoViewIfNeeded();
        await checkMobileBenchTargets("/projects/deriv (audit)");

        await page.getByRole("button", { name: /PRE-FIX: LEAKED/i }).click();
        let text = await page.locator('[data-proof-bench="deriv"]').innerText();
        assert(text.includes("95.88%"), "PRE-FIX 95.88% missing");

        await page.getByRole("button", { name: /POST-FIX: VERIFIED/i }).click();
        await page.getByRole("tab", { name: /CODE-LEVEL RISK GATE SIMULATOR/i }).click();
        await checkMobileBenchTargets("/projects/deriv (gate)");

        const slider = page.locator("#deriv-confidence");
        await slider.fill("0.45");
        let status = await page.locator("[data-gate-status]").getAttribute("data-gate-status");
        assert(status === "blocked", `Expected blocked at conf=0.45, got ${status}`);

        await slider.fill("0.70");
        status = await page.locator("[data-gate-status]").getAttribute("data-gate-status");
        assert(status === "pass", `Expected pass at conf=0.70, got ${status}`);

        await page.getByRole("button", { name: "1.5" }).click();
        status = await page.locator("[data-gate-status]").getAttribute("data-gate-status");
        assert(status === "blocked", "Expected blocked at R:R 1.5");

        await page.getByRole("button", { name: "2.0" }).click();
        await page.getByRole("button", { name: "OPEN", exact: true }).click();
        status = await page.locator("[data-gate-status]").getAttribute("data-gate-status");
        assert(status === "blocked", "Expected blocked on open position");

        tracker.assertClean("DerivRiskBench");
        return "slider + gates live";
      }
    );

    await runCheck(
      `Suite 4A (${vpInfo.name} Benches)`,
      "ChurnRetentionBench tabs & verifier",
      () => page,
      async () => {
        tracker.reset();
        await page.goto(`${BASE_URL}/projects/churn`, {
          waitUntil: "networkidle",
        });
        await page.locator('[data-proof-bench="churn"]').scrollIntoViewIfNeeded();
        await checkMobileBenchTargets("/projects/churn (threshold)");

        await page.getByRole("button", { name: /F1 THRESHOLD/i }).click();
        let text = await page.locator('[data-proof-bench="churn"]').innerText();
        assert(text.includes("DEGRADED"), "F1 collapsed state missing");

        await page.getByRole("tab", { name: /GAMMA-GAMMA PARETO/i }).click();
        text = await page.locator('[data-proof-bench="churn"]').innerText();
        assert(text.includes("16.5%") && text.includes("68.1%"), "Pareto figures missing");

        await page.getByRole("tab", { name: /DUAL LEAKAGE/i }).click();
        await page.getByRole("button", { name: /SIMULATE LEAK/i }).click();
        const llmStage = await page.locator('[data-verifier-stage="llm"]').innerText();
        assert(llmStage.includes("MISMATCH BLOCKED"), `Expected MISMATCH BLOCKED, got ${llmStage}`);
        await checkMobileBenchTargets("/projects/churn (verifier)");
        tracker.assertClean("ChurnRetentionBench");
        return "threshold, pareto & verifier verified";
      }
    );

    await runCheck(
      `Suite 4A (${vpInfo.name} Benches)`,
      "SmartMeterScaleBench matrix",
      () => page,
      async () => {
        tracker.reset();
        await page.goto(`${BASE_URL}/projects/smartmeter`, {
          waitUntil: "networkidle",
        });
        await page.locator('[data-proof-bench="smartmeter"]').scrollIntoViewIfNeeded();
        await checkMobileBenchTargets("/projects/smartmeter");

        await page.getByRole("button", { name: "100K", exact: true }).click();
        let verdict = await page.locator("[data-smartmeter-verdict]").innerText();
        assert(verdict.includes("7-30X"), `Expected 7-30X at 100K, got ${verdict}`);

        await page.getByRole("button", { name: "5M", exact: true }).click();
        await page.getByRole("button", { name: "SHUFFLE-HEAVY INTERVALS" }).click();
        verdict = await page.locator("[data-smartmeter-verdict]").innerText();
        assert(verdict.includes("PANDAS STILL WINS"), `Expected shuffle flip, got ${verdict}`);

        await page.getByRole("button", { name: "10.5M", exact: true }).click();
        const benchText = await page.locator('[data-proof-bench="smartmeter"]').innerText();
        assert(benchText.includes("OOM [OUT OF MEMORY]"), "Expected pandas OOM at 10.5M");

        tracker.assertClean("SmartMeterScaleBench");
        return "crossover & OOM verified";
      }
    );

    await context.close();
  }

  // 4B. 4 Flagship Spotlights Scroll Reveal & Route Wipe Handoff
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  const tracker = attachListeners(page);

  for (const slug of SPOTLIGHT_SLUGS) {
    await runCheck(
      "Suite 4B (Spotlights)",
      `/projects/${slug} full scroll & opacity check`,
      () => page,
      async () => {
        tracker.reset();
        await page.goto(`${BASE_URL}/projects/${slug}`, {
          waitUntil: "networkidle",
        });
        const totalH = await page.evaluate(() => document.documentElement.scrollHeight);
        for (let y = 0; y <= totalH; y += 500) {
          await page.evaluate((pos) => window.scrollTo(0, pos), y);
          await page.waitForTimeout(120);
        }
        await page.waitForTimeout(450);

        const stuck = await page.evaluate(() => {
          const sections = Array.from(document.querySelectorAll("main section"));
          return sections
            .map((sec, idx) => ({
              idx,
              id: sec.id || sec.getAttribute("aria-label") || `sec-${idx}`,
              opacity: parseFloat(window.getComputedStyle(sec).opacity),
            }))
            .filter((s) => s.opacity === 0);
        });

        assert(
          stuck.length === 0,
          `Sections stuck at opacity=0 on ${slug}: ${JSON.stringify(stuck)}`
        );
        tracker.assertClean(slug);
        return `0 stuck sections across ${totalH}px`;
      }
    );
  }

  await runCheck(
    "Suite 4B (Spotlights)",
    "CalibrationRouteWipe Next Dossier handoff (synapse-pl -> forecast-harness)",
    () => page,
    async () => {
      tracker.reset();
      await page.goto(`${BASE_URL}/projects/synapse-pl`, {
        waitUntil: "networkidle",
      });
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForTimeout(400);
      await page.locator("[data-next-dossier]").click();
      await page.waitForURL("**/projects/forecast-harness", { timeout: 10000 });
      await page.waitForTimeout(600);
      tracker.assertClean("NextDossier wipe");
      return "navigated cleanly via CalibrationRouteWipe";
    }
  );

  await context.close();
}

async function main() {
  const startTs = Date.now();
  console.log("=== LAYER 2: PRODUCTION BUILD ===");
  const build = spawnSync("npm", ["run", "build"], {
    cwd: ROOT_DIR,
    stdio: "inherit",
    env: process.env,
  });
  if (build.status !== 0) {
    console.error("Production build failed cleanly aborting E2E suite.");
    process.exit(build.status ?? 1);
  }

  const server = spawn(
    "npx",
    ["next", "start", "-H", "127.0.0.1", "-p", String(PORT)],
    {
      cwd: ROOT_DIR,
      stdio: ["ignore", "pipe", "pipe"],
      env: process.env,
    }
  );

  let browser;
  try {
    await waitForServer(BASE_URL, 35000);
    console.log(`=== PRODUCTION SERVER READY AT ${BASE_URL} ===`);
    browser = await launchBrowser();

    console.log("\n=== SUITE 1: 17-ROUTE DESKTOP & MOBILE SMOKE SWEEP ===");
    for (const route of ALL_ROUTES) {
      await verifyRouteOnViewport(
        browser,
        route,
        { width: 1280, height: 800 },
        false,
        false
      );
      await verifyRouteOnViewport(
        browser,
        route,
        { width: 390, height: 844 },
        true,
        true
      );
    }

    console.log("\n=== SUITE 2: DRAWER + HERO COLLISION STRESS ===");
    await runSuite2DrawerHeroStress(browser);

    console.log("\n=== SUITE 3: CONTACT DUST-TO-ASCII & CTA ===");
    await runSuite3ContactVerification(browser);

    console.log("\n=== SUITE 4: INTERACTIVE PROOF BENCHES & SPOTLIGHTS ===");
    await runSuite4BenchesAndSpotlights(browser);
  } finally {
    if (browser) {
      await browser.close().catch(() => {});
    }
    server.kill("SIGTERM");
    await new Promise((r) => setTimeout(r, 400));
    if (!server.killed) {
      server.kill("SIGKILL");
    }
  }

  const elapsedSec = ((Date.now() - startTs) / 1000).toFixed(2);
  const passed = ledger.filter((r) => r.status === "PASS").length;
  const failed = ledger.filter((r) => r.status === "FAIL").length;

  console.log("\n=== E2E QA LEDGER SUMMARY ===");
  console.log(`Total Checks: ${ledger.length} | PASSED: ${passed} | FAILED: ${failed} | Runtime: ${elapsedSec}s`);
  if (failed > 0) {
    console.log("\nFailures:");
    for (const row of ledger.filter((r) => r.status === "FAIL")) {
      console.log(`- [${row.suite}] ${row.name}: ${row.details}`);
    }
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
