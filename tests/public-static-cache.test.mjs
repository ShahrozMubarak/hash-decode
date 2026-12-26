import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { publicStaticCacheHeaders } from "../lib/public-static-cache.ts";
const manifest = readFileSync(new URL("../public/_headers", import.meta.url), "utf8");
const rules = publicStaticCacheHeaders(manifest);
const value = source => rules.find(r => r.source === source)?.headers[0]?.value;
test("public media policies translate to framework routes", () => {
  assert.equal(value("/projects/portfolio-lusion-v2/:path*"), "public, max-age=86400, must-revalidate");
  assert.equal(value("/films/hashdecode-services-04-720p.mp4"), "public, max-age=3600, must-revalidate");
  assert.equal(value("/showcases/octo-hive/status.json"), "no-store");
  assert.equal(value("/demos/octo-hive-personal/workspace.html"), "no-store");
  assert.equal(value("/demos/octo-hive-personal/game.html"), "no-store");
  assert.equal(value("/demos/octo-hive-personal/plan.html"), "no-store");
  for (const name of ["tools.html","service-worker.js","manifest.webmanifest"]) assert.equal(value("/demos/octo-hive-personal/"+name), "no-store");
  assert.equal(value("/films/hashdecode-services-04-en.vtt"), "public, max-age=3600, must-revalidate");
  assert.equal(value("/showcases/cadillac"), "no-store");
  assert.equal(value("/_next/static/:path*"), undefined);
  assert.ok(rules.some(r => /^\/showcases\/cadillac\/assets\/index-[A-Za-z0-9_-]+\.js$/.test(r.source) && r.headers[0].value.endsWith("immutable")));
});
test("rejects private/API paths and broad matchers", () => {
  for (const p of ["/api/*", "/octo/*", "/admin/*", "/*", "/", "/projects/../octo/*"]) {
    assert.throws(() => publicStaticCacheHeaders(p + "\n  Cache-Control: public, max-age=3600, must-revalidate".replace(/\\n/g,"\n")), /Unsupported public static cache source/);
  }
});
test("rejects unreviewed cache policy", () => {
  assert.throws(() => publicStaticCacheHeaders(`/films/example.mp4
  Cache-Control: public, max-age=9999999`), /Unsupported public static cache policy/);
});

test("thin demo HTML only is noindex/nofollow", () => {
  for (const source of ["/showcases/cadillac/index.html", "/showcases/cadillac", "/showcases/octo-hive/index.html", "/showcases/octo-hive", "/demos/octo-hive-personal/index.html", "/demos/octo-hive-personal", "/demos/octo-hive-personal/workspace.html", "/demos/octo-hive-personal/game.html", "/demos/octo-hive-personal/plan.html", "/demos/octo-hive-personal/tools.html"]) assert.equal(rules.find(r=>r.source===source)?.headers.find(h=>h.key==="X-Robots-Tag")?.value,"noindex, nofollow");
  for (const source of ["/films/example.mp4","/api/inquiries","/demos/octo-hive-personal/service-worker.js","/showcases/cadillac/*","/"]) assert.throws(()=>publicStaticCacheHeaders(source+"\n  X-Robots-Tag: noindex, nofollow"),/Unsupported public static robots rule/);
});
