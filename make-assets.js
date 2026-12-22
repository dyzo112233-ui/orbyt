const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const RES = "android/app/src/main/res";
const BG = "#4F46E5";

const mark = (s) =>
  '<g transform="translate(54 54) scale(' + s + ') translate(-190 -97)">' +
  '<rect x="150" y="62" width="80" height="60" rx="24" fill="#fff"/>' +
  '<path d="M164 116 L152 144 L190 120 Z" fill="#fff"/>' +
  '<ellipse cx="190" cy="100" rx="62" ry="24" transform="rotate(-25 190 100)" fill="none" stroke="#FF7A59" stroke-width="5"/>' +
  '<circle cx="246" cy="74" r="9" fill="#FFC857" stroke="' + BG + '" stroke-width="3"/>' +
  "</g>";
const svg = (inner) =>
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108" width="108" height="108">' + inner + "</svg>";

const fg = svg(mark(0.45));
const square = svg('<rect width="108" height="108" rx="24" fill="' + BG + '"/>' + mark(0.6));
const round = svg('<circle cx="54" cy="54" r="54" fill="' + BG + '"/>' + mark(0.55));

const png = (s, px, file) =>
  sharp(Buffer.from(s), { density: Math.max(72, Math.round((72 * px) / 108)) })
    .resize(px, px)
    .png()
    .toFile(file);

const put = (file, text) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
};

(async () => {
  const dens = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  for (const [d, k] of Object.entries(dens)) {
    const dir = path.join(RES, "mipmap-" + d);
    fs.mkdirSync(dir, { recursive: true });
    await png(square, 48 * k, path.join(dir, "ic_launcher.png"));
    await png(round, 48 * k, path.join(dir, "ic_launcher_round.png"));
    await png(fg, 108 * k, path.join(dir, "orbyt_fg.png"));
  }

  put(
    path.join(RES, "values", "orbyt_colors.xml"),
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="orbyt_bg">' + BG + "</color>\n</resources>\n"
  );

  const adaptive =
    '<?xml version="1.0" encoding="utf-8"?>\n' +
    '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n' +
    '    <background android:drawable="@color/orbyt_bg"/>\n' +
    '    <foreground android:drawable="@mipmap/orbyt_fg"/>\n' +
    "</adaptive-icon>\n";
  put(path.join(RES, "mipmap-anydpi-v26", "ic_launcher.xml"), adaptive);
  put(path.join(RES, "mipmap-anydpi-v26", "ic_launcher_round.xml"), adaptive);

  const solid = await sharp({ create: { width: 32, height: 32, channels: 4, background: BG } }).png().toBuffer();
  for (const d of fs.readdirSync(RES)) {
    if (!d.startsWith("drawable")) continue;
    const f = path.join(RES, d, "splash.png");
    if (fs.existsSync(f)) fs.writeFileSync(f, solid);
  }

  const sf = path.join(RES, "values", "styles.xml");
  if (fs.existsSync(sf)) {
    let s = fs.readFileSync(sf, "utf8");
    if (!s.includes("windowSplashScreenBackground")) {
      s = s.replace(
        /(<style name="AppTheme\.NoActionBarLaunch"[^>]*parent="[^"]*SplashScreen[^"]*"[^>]*>)/,
        "$1\n        <item name=\"windowSplashScreenBackground\">@color/orbyt_bg</item>\n        <item name=\"windowSplashScreenAnimatedIcon\">@mipmap/orbyt_fg</item>"
      );
      fs.writeFileSync(sf, s);
    }
  }
  console.log("assets ready");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
