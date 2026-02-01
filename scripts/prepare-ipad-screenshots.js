/**
 * Prepare iPad screenshots for App Store Connect.
 *
 * Input:
 *   screenshots/ipad-source/*.png (or .jpg)
 *
 * Output:
 *   screenshots/ipad-13/*-2048x2732.png
 *   screenshots/ipad-13/*-2064x2752.png
 *   screenshots/ipad-11/*-1668x2388.png
 *
 * Run:
 *   npm run screens:ipad
 */
/* eslint-disable no-console */

const fs = require("fs");
const path = require("path");
const Jimp = require("jimp-compact");

const projectRoot = path.join(__dirname, "..");
const inputDir = path.join(projectRoot, "screenshots", "ipad-source");
const out13Dir = path.join(projectRoot, "screenshots", "ipad-13");
const out11Dir = path.join(projectRoot, "screenshots", "ipad-11");

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath, { recursive: true });
}

function listImages(dirPath) {
  if (!fs.existsSync(dirPath)) return [];
  return fs
    .readdirSync(dirPath)
    .filter((name) => /\.(png|jpg|jpeg)$/i.test(name))
    .map((name) => path.join(dirPath, name));
}

function sampleCornerColor(img, x, y) {
  const px = img.getPixelColor(x, y);
  // Jimp uses 0xAARRGGBB
  const a = (px >>> 24) & 0xff;
  const r = (px >>> 16) & 0xff;
  const g = (px >>> 8) & 0xff;
  const b = px & 0xff;
  return { r, g, b, a };
}

function clamp255(n) {
  return Math.max(0, Math.min(255, Math.round(n)));
}

function averageRgba(colors) {
  const sums = colors.reduce(
    (acc, c) => ({ r: acc.r + c.r, g: acc.g + c.g, b: acc.b + c.b, a: acc.a + c.a }),
    { r: 0, g: 0, b: 0, a: 0 }
  );
  const n = Math.max(1, colors.length);
  return {
    r: clamp255(sums.r / n),
    g: clamp255(sums.g / n),
    b: clamp255(sums.b / n),
    a: clamp255(sums.a / n),
  };
}

function guessBackgroundColor(img) {
  const w = img.bitmap.width;
  const h = img.bitmap.height;
  const x0 = 1;
  const y0 = 1;
  const x1 = Math.max(1, w - 2);
  const y1 = Math.max(1, h - 2);
  const corners = [
    sampleCornerColor(img, x0, y0),
    sampleCornerColor(img, x1, y0),
    sampleCornerColor(img, x0, y1),
    sampleCornerColor(img, x1, y1),
  ];
  const bg = averageRgba(corners);
  return Jimp.rgbaToInt(bg.r, bg.g, bg.b, bg.a);
}

async function renderToTarget({ srcPath, outDir, targetW, targetH }) {
  const src = await Jimp.read(srcPath);
  const bgColor = guessBackgroundColor(src);
  const canvas = new Jimp(targetW, targetH, bgColor);

  const srcW = src.bitmap.width;
  const srcH = src.bitmap.height;
  const scale = Math.min(targetW / srcW, targetH / srcH);

  const newW = Math.max(1, Math.round(srcW * scale));
  const newH = Math.max(1, Math.round(srcH * scale));
  const resized = src.clone().resize(newW, newH, Jimp.RESIZE_BICUBIC);

  const x = Math.round((targetW - newW) / 2);
  const y = Math.round((targetH - newH) / 2);
  canvas.composite(resized, x, y);

  const baseName = path.basename(srcPath).replace(/\.(png|jpg|jpeg)$/i, "");
  const outPath = path.join(outDir, `${baseName}-${targetW}x${targetH}.png`);
  await canvas.writeAsync(outPath);
  return outPath;
}

async function main() {
  ensureDir(out13Dir);
  ensureDir(out11Dir);

  const files = listImages(inputDir);
  if (files.length === 0) {
    console.error(`No screenshots found in ${path.relative(projectRoot, inputDir)}`);
    process.exit(1);
  }

  const outputs = [];
  for (const f of files) {
    // 13-inch iPad (newer): 2064×2752
    // eslint-disable-next-line no-await-in-loop
    outputs.push(await renderToTarget({ srcPath: f, outDir: out13Dir, targetW: 2064, targetH: 2752 }));
    // eslint-disable-next-line no-await-in-loop
    outputs.push(await renderToTarget({ srcPath: f, outDir: out13Dir, targetW: 2048, targetH: 2732 }));
    // eslint-disable-next-line no-await-in-loop
    outputs.push(await renderToTarget({ srcPath: f, outDir: out11Dir, targetW: 1668, targetH: 2388 }));
  }

  console.log("Generated:");
  for (const p of outputs) console.log(`- ${path.relative(projectRoot, p)}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

