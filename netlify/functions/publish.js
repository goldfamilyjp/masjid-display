// Masjid Display admin backend (Netlify Function, free tier).
// Ali only types a password. The GitHub token lives ONLY here as a
// Netlify environment variable (GITHUB_TOKEN) — never in public code,
// never on Ali's phone.
//
// Flow:
//   POST {action:"verify", password}            -> 200 {ok:true} / 401
//   POST {action:"publish", password, config}   -> commits config.json to
//        goldfamilyjp/masjid-display via GitHub Contents API.
// Password check: PBKDF2-SHA256 hash stored in config.json adminHash
// ("pbkdf2$iterations$saltHex$hashHex"). If adminHash is empty (first
// time), the first publish sets the password. Plaintext is never stored.
const crypto = require("crypto");

const REPO = process.env.GITHUB_REPO || "goldfamilyjp/masjid-display";
const ITERATIONS = 120000;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function reply(statusCode, obj) {
  return { statusCode, headers: CORS, body: JSON.stringify(obj) };
}
function hashPassword(password, saltHex, iterations) {
  return crypto
    .pbkdf2Sync(password, Buffer.from(saltHex, "hex"), iterations, 32, "sha256")
    .toString("hex");
}
function makeHash(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  return "pbkdf2$" + ITERATIONS + "$" + salt + "$" + hashPassword(password, salt, ITERATIONS);
}
function checkPassword(password, stored) {
  if (!stored) return null; // not set yet
  const parts = String(stored).split("$");
  if (parts.length !== 4 || parts[0] !== "pbkdf2") return false;
  const calc = hashPassword(password, parts[2], parseInt(parts[1], 10) || ITERATIONS);
  const a = Buffer.from(calc, "hex");
  const b = Buffer.from(parts[3], "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function github(path, options) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error("Server not set up: GITHUB_TOKEN missing");
  return fetch("https://api.github.com" + path, {
    ...options,
    headers: {
      Authorization: "Bearer " + token,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      "User-Agent": "masjid-display-admin",
      ...(options && options.headers),
    },
  });
}
function configPath(slug){
  if(!slug || slug==="shinanjo") return "config.json";
  if(!/^[a-z0-9][a-z0-9-]{1,40}$/.test(slug)) throw new Error("Bad masjid name");
  return "configs/"+slug+".json";
}
async function readCurrentConfig(path) {
  const res = await github("/repos/" + REPO + "/contents/"+path, { method: "GET" });
  if(res.status===404) return {config:{}, sha:null};
  if (!res.ok) throw new Error("GitHub read failed " + res.status);
  const data = await res.json();
  const text = Buffer.from(data.content, "base64").toString("utf8");
  return { config: JSON.parse(text), sha: data.sha };
}

const ALLOWED_KEYS = [
  "adminHash", "asrFactor", "azanFixed", "azanWeekend", "camera", "fajrAngle", "iqamah",
  "ishaAngle", "jumuah", "lat", "lng", "location", "masjidName", "news",
  "refreshAt", "settings", "slides", "timezone", "updatedAt",
];
function cleanConfig(cfg) {
  const out = {};
  for (const k of ALLOWED_KEYS) if (k in cfg) out[k] = cfg[k];
  return out;
}

exports.handler = async (event) => {
  if (event.httpMethod === "OPTIONS") return { statusCode: 204, headers: CORS, body: "" };
  if (event.httpMethod !== "POST") return reply(405, { error: "POST only" });
  let body;
  try { body = JSON.parse(event.body || "{}"); } catch (e) { return reply(400, { error: "Bad JSON" }); }
  const password = String(body.password || "");
  if (!password) return reply(400, { error: "Password required" });

  try {
    const path=configPath(String(body.slug||"").toLowerCase());
    const current = await readCurrentConfig(path);
    const stored = current.config.adminHash || "";
    const verdict = checkPassword(password, stored);

    if (body.action === "verify") {
      if (verdict === null) return reply(200, { ok: true, setup: true });
      if (!verdict) { await sleep(1200); return reply(401, { error: "Wrong password" }); }
      return reply(200, { ok: true });
    }

    if (body.action === "publish") {
      if (verdict === false) { await sleep(1200); return reply(401, { error: "Wrong password" }); }
      if (!body.config || typeof body.config !== "object")
        return reply(400, { error: "Config required" });
      const cfg = cleanConfig(body.config);
      // Password hash is server-controlled: first publish sets it,
      // later publishes keep the existing one.
      cfg.adminHash = verdict === null ? makeHash(password) : stored;
      cfg.updatedAt = new Date().toISOString();
      const text = JSON.stringify(cfg, null, 2);
      if (text.length > 200000) return reply(400, { error: "Config too large" });
      const res = await github("/repos/" + REPO + "/contents/"+path, {
        method: "PUT",
        body: JSON.stringify({
          message: "Update masjid display config (password admin)",
          content: Buffer.from(text, "utf8").toString("base64"),
          ...(current.sha?{sha:current.sha}:{}),
        }),
      });
      if (!res.ok) throw new Error("GitHub write failed " + res.status);
      return reply(200, { ok: true, setup: verdict === null });
    }

    return reply(400, { error: "Unknown action" });
  } catch (e) {
    return reply(500, { error: e.message });
  }
};
