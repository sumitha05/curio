// Builds the Android app and offers it to everyone who has Curio.
//   npm run release -- "What's new, in a sentence or two."
// First raise "version" and "versionCode" in app.json. Afterwards, commit and push: phones are told once the site is live.
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const mobile = join(import.meta.dirname, "..");
const root = join(mobile, "..");
const releaseFile = join(root, "src/app-release.json");
const { version, android } = JSON.parse(readFileSync(join(mobile, "app.json"), "utf8")).expo;
const current = JSON.parse(readFileSync(releaseFile, "utf8"));
const notes = process.argv[2]?.trim();

function stop(message) {
  console.error(message);
  process.exit(1);
}
if (!notes) stop('Say what is new: npm run release -- "What’s new"');
if (current && android.versionCode <= current.versionCode) stop(`Raise "version" and "versionCode" in app.json first: ${current.version} (${current.versionCode}) is already out.`);

// The key to the "curio-app" file store. `npx vercel env pull .env.local` in the project folder fetches it.
const settings = join(root, ".env.local");
const storeToken = existsSync(settings) ? readFileSync(settings, "utf8").match(/^BLOB_READ_WRITE_TOKEN="?([^"\n]+)/m)?.[1] : null;
if (!storeToken) stop("BLOB_READ_WRITE_TOKEN is missing from .env.local. Run: npx vercel env pull .env.local");

const env = {
  ...process.env,
  ANDROID_HOME: process.env.ANDROID_HOME ?? join(homedir(), "Library/Android/sdk"),
  JAVA_HOME: process.env.JAVA_HOME ?? "/Applications/Android Studio.app/Contents/jbr/Contents/Home",
};
const run = (command, args, cwd, options = {}) => execFileSync(command, args, { cwd, env, stdio: "inherit", ...options });

run("npx", ["tsc", "--noEmit"], mobile);
run("npx", ["expo", "prebuild", "-p", "android", "--no-install"], mobile);
run("./gradlew", [":app:assembleRelease", "-PreactNativeArchitectures=arm64-v8a", "--console=plain", "-q"], join(mobile, "android"));

const apk = join(mobile, "android/app/build/outputs/apk/release/app-release.apk");
const tools = join(env.ANDROID_HOME, "build-tools");
const signer = join(tools, readdirSync(tools).sort().at(-1), "apksigner");
const certificate = run(signer, ["verify", "--print-certs", apk], mobile, { stdio: "pipe", encoding: "utf8" });
if (!/certificate DN: CN=Curio\s/.test(certificate)) stop("The app isn't signed with Curio's key, so phones would refuse it.");

const name = `Curio-${version}.apk`;
const downloads = join(homedir(), "Downloads");
if (existsSync(downloads)) copyFileSync(apk, join(downloads, name));

const upload = spawnSync("npx", ["vercel", "blob", "put", apk, "--access", "public", "--pathname", `android/${name}`, "--add-random-suffix", "--content-type", "application/vnd.android.package-archive"], { cwd: mobile, encoding: "utf8", env: { ...env, BLOB_READ_WRITE_TOKEN: storeToken } });
const output = `${upload.stdout}${upload.stderr}`; // the link is printed with the messages
const url = output.match(/https:\/\/\S+\.apk/)?.[0];
if (!url) stop(`The upload didn't return a link:\n${output}`);

writeFileSync(releaseFile, `${JSON.stringify({ versionCode: android.versionCode, version, notes, url, size: statSync(apk).size }, null, 2)}\n`);
console.log(`\nCurio ${version} is uploaded. Commit and push to announce it.`);
