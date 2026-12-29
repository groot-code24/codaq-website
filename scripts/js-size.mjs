// First-load JavaScript, gzipped: node scripts/js-size.mjs http://localhost:3200/
import { gzipSync } from "node:zlib";

const url = process.argv[2] ?? "http://localhost:3000/";
const html = await (await fetch(url)).text();
const tags = [...html.matchAll(/<script[^>]*src="([^"]+)"[^>]*>/g)].filter((m) => !/nomodule/i.test(m[0]));
const files = [...new Set(tags.map((m) => m[1]))];
let total = 0;
for (const file of files) {
  const text = await (await fetch(new URL(file, url))).text();
  const size = gzipSync(text).length / 1024;
  total += size;
  const marks = ["react-dom", "ZodError", "safeParse", "turnstile", "visualElement", "MotionValue", "useSpring", "__next_error__", "supabase"].filter((m) => text.includes(m));
  console.log(size.toFixed(1).padStart(7), "KB", file.split("/").pop().slice(0, 40), marks.join(" "));
}
console.log(total.toFixed(1).padStart(7), "KB total");
