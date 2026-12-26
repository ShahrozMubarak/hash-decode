// The public CF header manifest also drives equivalent Next/Vercel static asset policy.
// Dynamic HTML, owner routes and API responses are never made cacheable here.
const publicPrefixes = ["/projects/", "/team/", "/models/", "/fonts/", "/showcases/", "/demos/", "/films/"];
const publicRootPaths = new Set(["/logo.png", "/favicon.svg", "/favicon-32x32.png", "/apple-touch-icon.png"]);
const cacheValues = new Set(["public, max-age=31536000, immutable", "public, max-age=86400, must-revalidate", "public, max-age=3600, must-revalidate", "no-store"]);

const noIndexDemoPaths = new Set(["/showcases/cadillac/index.html", "/showcases/cadillac", "/showcases/octo-hive/index.html", "/showcases/octo-hive", "/demos/octo-hive-personal/index.html", "/demos/octo-hive-personal", "/demos/octo-hive-personal/workspace.html", "/demos/octo-hive-personal/game.html", "/demos/octo-hive-personal/plan.html", "/demos/octo-hive-personal/tools.html"]);

export function publicStaticCacheHeaders(manifest: string) {
  const rules: { source: string; headers: { key: string; value: string }[] }[] = [];
  let source = "";
  for (const raw of manifest.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    if (line.startsWith("/")) {
      source = line;
      continue;
    }
    if (line.toLowerCase().startsWith("x-robots-tag:")) {
      const cleanSource = source.replace(/\/$/, "");
      const value = line.slice("x-robots-tag:".length).trim();
      if (!noIndexDemoPaths.has(cleanSource) || value !== "noindex, nofollow") {
        throw new Error("Unsupported public static robots rule");
      }
      const rule = rules.find(rule => rule.source === cleanSource);
      if (rule) rule.headers.push({key: "X-Robots-Tag", value});
      else rules.push({source: cleanSource, headers: [{key: "X-Robots-Tag", value}]});
      continue;
    }
    if (!line.toLowerCase().startsWith("cache-control:")) continue;
    // Next automatically applies immutable cache-control to its hashed framework chunks.
    if (source === "/_next/static/*") continue;
    if (!/^\/[A-Za-z0-9/_.-]+\*?$/.test(source) || source.includes("..") || source.includes("//") ||
      !(publicRootPaths.has(source) || publicPrefixes.some(prefix => source.startsWith(prefix)))) {
      throw new Error("Unsupported public static cache source");
    }
    const value = line.slice("cache-control:".length).trim();
    if (!cacheValues.has(value)) throw new Error("Unsupported public static cache policy");
    const nextSource = source.endsWith("/*")
      ? source.slice(0, -1) + ":path*"
      : source.replace(/\/$/, "");
    rules.push({ source: nextSource, headers: [{ key: "Cache-Control", value }] });
  }
  return rules;
}
