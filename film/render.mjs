// Renders film/index.html. Needs ffmpeg and Playwright.
// Playwright is not a dependency of the site, so point PLAYWRIGHT at a copy of playwright-core:
//   export PLAYWRIGHT=/path/to/node_modules/playwright-core
//   node film/render.mjs film film/bugbutton-launch.mp4   the finished film
//   node film/render.mjs stills out/ 0 0.5 1              single pictures, to check a change
//   node film/render.mjs sound out/sound.wav              the soundtrack alone
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? "playwright-core");
const PAGE = new URL("index.html", import.meta.url).href;
const FPS = 60;
const SUBFRAMES = 8; // pictures blended into one frame, so a fast move smears and does not show copies
const SCALE = 2; // drawn at twice the size and scaled down, so slow moves stay smooth
const LOUDNESS = -14; // LUFS, the usual level for social video

/** Runs ffmpeg and gives back what it wrote to the terminal. */
function ffmpeg(args) {
  return new Promise((resolve, reject) => {
    const child = spawn("ffmpeg", ["-y", "-hide_banner", "-nostats", ...args], { stdio: ["ignore", "ignore", "pipe"] });
    let log = "";
    child.stderr.on("data", (chunk) => (log += chunk));
    child.on("error", reject);
    child.on("close", (code) => (code === 0 ? resolve(log) : reject(new Error(log.slice(-2000)))));
  });
}

async function openFilm(scale = SCALE) {
  const browser = await chromium.launch({ args: ["--force-color-profile=srgb", "--allow-file-access-from-files"] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: scale });
  const problems = [];
  page.on("pageerror", (error) => problems.push(String(error)));
  page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
  await page.goto(PAGE);
  const film = await page.evaluate(() => window.ready);
  if (problems.length > 0) throw new Error(problems.join("\n"));
  const cdp = await page.context().newCDPSession(page);
  const shoot = async (t, format = "jpeg") => {
    await page.evaluate((at) => window.seek(at), t);
    const { data } = await cdp.send("Page.captureScreenshot", { format, ...(format === "jpeg" ? { quality: 96 } : {}), optimizeForSpeed: true });
    if (problems.length > 0) throw new Error(`At ${t}s: ${problems.join("\n")}`);
    return Buffer.from(data, "base64");
  };
  return { browser, page, film, shoot };
}

async function stills(folder, times) {
  await mkdir(folder, { recursive: true });
  const { browser, shoot } = await openFilm(1);
  for (const t of times) await writeFile(path.join(folder, `t${t.toFixed(3).padStart(6, "0")}.png`), await shoot(t, "png"));
  await browser.close();
}

/** Writes the soundtrack, raised to LOUDNESS by a limiter that also catches the peaks between samples. It leaves almost 4 dB of room, because AAC makes peaks up to 2 dB higher. */
async function sound(file) {
  const { browser, page } = await openFilm(1);
  const wav = await page.evaluate(() => window.renderSound());
  await browser.close();
  const mix = `${file}.mix.wav`;
  await writeFile(mix, Buffer.from(wav, "base64"));
  for (let gain = 0, pass = 0; pass < 7; pass++) {
    const limit = `volume=${gain.toFixed(3)}dB,aresample=192000,alimiter=limit=0.65:attack=2:release=60:level=false:latency=true,aresample=48000`;
    await ffmpeg(["-i", mix, "-af", limit, "-c:a", "pcm_s24le", file]);
    const log = await ffmpeg(["-i", file, "-af", "ebur128", "-f", "null", "-"]);
    gain += LOUDNESS - Number(log.match(/Summary:[\s\S]*?I:\s+(-?[\d.]+) LUFS/)[1]);
  }
  await rm(mix);
}

/** One worker draws frames from..to and hands them to its own ffmpeg, which blends the subframes. */
async function part(from, to, file) {
  const { browser, shoot } = await openFilm();
  const blend = spawn("ffmpeg", [
    "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS * SUBFRAMES), "-c:v", "mjpeg", "-i", "-",
    "-vf", [
      "scale=1920:1080:flags=area:in_range=pc:in_color_matrix=bt601:out_range=pc",
      "format=gbrp",
      `tmix=frames=${SUBFRAMES}`,
      `select='eq(mod(n\\,${SUBFRAMES})\\,${SUBFRAMES - 1})'`,
      `setpts=N/(${FPS}*TB)`,
    ].join(","),
    "-r", String(FPS), "-c:v", "libx264rgb", "-preset", "ultrafast", "-crf", "4", file,
  ], { stdio: ["pipe", "inherit", "inherit"] });
  const closed = new Promise((resolve, reject) => blend.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg stopped with ${code}`)))));
  for (let frame = from; frame < to; frame++) {
    for (let sub = 0; sub < SUBFRAMES; sub++) {
      const picture = await shoot((frame + sub / SUBFRAMES) / FPS);
      if (!blend.stdin.write(picture)) await new Promise((resolve) => blend.stdin.once("drain", resolve));
    }
  }
  blend.stdin.end();
  await closed;
  await browser.close();
}

/** The whole picture in parts, drawn side by side. Returns the list ffmpeg joins them from. */
async function video(folder, workers = 5) {
  const { browser, film } = await openFilm(1);
  await browser.close();
  const frames = Math.round(film.duration * FPS), size = Math.ceil(frames / (workers * 4));
  const parts = Array.from({ length: Math.ceil(frames / size) }, (_, i) => ({ from: i * size, to: Math.min(frames, (i + 1) * size), file: path.join(folder, `part${String(i).padStart(2, "0")}.mkv`) }));
  const waiting = [...parts];
  let done = 0;
  await Promise.all(Array.from({ length: workers }, async () => {
    for (let job = waiting.shift(); job; job = waiting.shift()) {
      await part(job.from, job.to, job.file);
      console.log(`${++done} of ${parts.length} parts`);
    }
  }));
  const list = path.join(folder, "parts.txt");
  await writeFile(list, parts.map(({ file }) => `file '${path.resolve(file)}'`).join("\n"));
  return { list, seconds: film.duration };
}

async function film(file) {
  const folder = await mkdtemp(path.join(tmpdir(), "bugbutton-film-")), music = path.join(folder, "sound.wav");
  await sound(music);
  const { list, seconds } = await video(folder);
  await ffmpeg([
    "-f", "concat", "-safe", "0", "-i", list, "-i", music, "-map", "0:v", "-map", "1:a",
    "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709", "-c:v", "libx264", "-preset", "slow", "-crf", "15", "-profile:v", "high",
    "-c:a", "aac", "-b:a", "320k", "-t", String(seconds), "-movflags", "+faststart", file,
  ]);
  await rm(folder, { recursive: true });
}

const [command, target, ...rest] = process.argv.slice(2);
if (command === "stills") await stills(target, rest.map(Number));
else if (command === "sound") await sound(target);
else if (command === "film") await film(target);
else console.log("Usage: node film/render.mjs film|stills|sound <target>");
