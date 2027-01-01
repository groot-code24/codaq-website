// Loaded before next start in tests: sends calls for Neon, Resend and Cloudflare to the stand-in server.
const target = `http://127.0.0.1:${process.env.TEST_SERVICES_PORT}`;
const realFetch = globalThis.fetch;
globalThis.fetch = (input, init) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  for (const host of ["https://api.neon.test", "https://api.resend.com", "https://challenges.cloudflare.com"]) {
    if (url.startsWith(host)) return realFetch(target + url.slice(host.length), init);
  }
  return realFetch(input, init);
};
