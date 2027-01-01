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
  DATABASE_URL: "postgresql://tester:test-password@db.neon.test/codaq",
  RESEND_API_KEY: "re_test",
  TURNSTILE_SECRET_KEY: "test-turnstile-key",
  WAITLIST_SECRET: "test-secret-test-secret-test-secret",
  CRON_SECRET: "test-cron-secret",
};
