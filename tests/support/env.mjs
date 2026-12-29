// Values for the end-to-end tests only. None of them is a real key.
export const appPort = 3100;
export const bareAppPort = 3101;
export const servicesPort = 3102;

export const appEnv = {
  CODAQ_PREVIEW_ORIGIN: `http://localhost:${appPort}`,
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: "test-site-key",
  NEXT_TELEMETRY_DISABLED: "1",
};

export const secrets = {
  SUPABASE_URL: `http://127.0.0.1:${servicesPort}`,
  SUPABASE_SECRET_KEY: "test-supabase-key",
  RESEND_API_KEY: "re_test",
  TURNSTILE_SECRET_KEY: "test-turnstile-key",
  WAITLIST_SECRET: "test-secret-test-secret-test-secret",
};
