// Draws the app icon, splash screens and store graphics.
// Needs Chromium for Playwright once: npx playwright install chromium
// Then run: node scripts/make-brand-images.cjs
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const res = path.join(root, "android/app/src/main/res");
const BLUE = "#4f46e5";
const font = fs.readFileSync(path.join(root, "node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff2")).toString("base64");

// A cricket ball with a white face and a stitched seam, drawn in a 100x100 box.
const ball = (size) => `<svg width="${size}" height="${size}" viewBox="0 0 100 100">
  <circle cx="50" cy="50" r="46" fill="#fff"/>
  <g fill="none" stroke="${BLUE}" stroke-linecap="round" transform="rotate(35 50 50)">
    <path d="M42 5 C30 30 30 70 42 95" stroke-width="3.5" stroke-dasharray="1.5 6"/>
    <path d="M50 4 C38 30 38 70 50 96" stroke-width="5"/>
    <path d="M58 5 C46 30 46 70 58 95" stroke-width="3.5" stroke-dasharray="1.5 6"/>
  </g></svg>`;

const page_ = (w, h, body, bg) => `<style>@font-face{font-family:B;src:url(data:font/woff2;base64,${font})}
  html,body{margin:0;width:${w}px;height:${h}px;background:${bg ?? "transparent"};overflow:hidden}
  .c{width:100%;height:100%;display:flex;align-items:center;justify-content:center;gap:4%;color:#fff;font-family:B}</style><div class="c">${body}</div>`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const draw = async (file, w, h, body, bg) => {
    await page.setViewportSize({ width: w, height: h });
    await page.setContent(page_(w, h, body, bg));
    await page.evaluate(() => document.fonts.ready);
    const png = await page.screenshot({ omitBackground: !bg });
    if (file) fs.writeFileSync(file, png);
    return png;
  };

  for (const [d, s] of Object.entries({ mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 })) {
    const dir = path.join(res, `mipmap-${d}`);
    await draw(path.join(dir, "ic_launcher.png"), s, s, `<div style="width:92%;height:92%;border-radius:22%;background:${BLUE};display:flex;align-items:center;justify-content:center">${ball(s * 0.66)}</div>`);
    await draw(path.join(dir, "ic_launcher_round.png"), s, s, `<div style="width:92%;height:92%;border-radius:50%;background:${BLUE};display:flex;align-items:center;justify-content:center">${ball(s * 0.62)}</div>`);
    const f = Math.round(s * 2.25); // adaptive foreground: the launcher crops to the middle 2/3
    await draw(path.join(dir, "ic_launcher_foreground.png"), f, f, ball(f * 0.48));
  }

  for (const dir of fs.readdirSync(res).filter((d) => d.startsWith("drawable"))) {
    const file = path.join(res, dir, "splash.png");
    if (!fs.existsSync(file)) continue;
    const head = fs.readFileSync(file);
    const [w, h] = [head.readUInt32BE(16), head.readUInt32BE(20)];
    await draw(file, w, h, ball(Math.min(w, h) * 0.3), BLUE);
  }

  // favicon.ico holding a single PNG
  const png = await draw(null, 48, 48, `<div style="width:100%;height:100%;border-radius:22%;background:${BLUE};display:flex;align-items:center;justify-content:center">${ball(34)}</div>`);
  const header = Buffer.alloc(22);
  header.writeUInt16LE(1, 2); header.writeUInt16LE(1, 4); header[6] = 48; header[7] = 48;
  header.writeUInt16LE(1, 10); header.writeUInt16LE(32, 12); header.writeUInt32LE(png.length, 14); header.writeUInt32LE(22, 18);
  fs.writeFileSync(path.join(root, "public/favicon.ico"), Buffer.concat([header, png]));

  const word = (size) => `<span style="font-size:${size}px;letter-spacing:1px">NeoScorer</span>`;
  await draw(path.join(root, "src/assets/sponsor-logo.png"), 512, 256, ball(130) + word(84), BLUE);
  await draw(path.join(root, "src/assets/ad-banner.png"), 1024, 256, ball(150) + `<div>${word(96)}<div style="font-size:40px">Live cricket scoring</div></div>`, BLUE);
  await draw(path.join(root, "docs/play-store/icon-512.png"), 512, 512, ball(360), BLUE);
  await draw(path.join(root, "docs/play-store/feature-graphic-1024x500.png"), 1024, 500, ball(230) + `<div>${word(130)}<div style="font-size:54px">Live cricket scoring</div></div>`, BLUE);
  await browser.close();
})();
