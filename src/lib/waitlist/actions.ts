"use server";

import { headers } from "next/headers";
import { after } from "next/server";
import { readEnv } from "./env";
import type { SignupResult } from "./options";
import { confirmPlace, leaveList, signUp, type LinkResult } from "./service";
import { connect } from "./services";

/** Vercel sets these headers itself, so a visitor cannot fake them there. */
async function visitorIp(): Promise<string | null> {
  const list = await headers();
  const value =
    list.get("x-vercel-forwarded-for") ?? list.get("x-real-ip") ?? list.get("x-forwarded-for");
  return value?.split(",")[0]?.trim() || null;
}

export async function joinWaitlist(form: FormData): Promise<SignupResult> {
  const env = readEnv();
  if (!env) return { status: "error", reason: "not_configured" };
  return signUp(
    {
      email: form.get("email"),
      role: form.get("role"),
      spamToken: form.get("spam-token"),
      ip: await visitorIp(),
    },
    connect(env),
  );
}

export async function pressConfirm(_: LinkResult, form: FormData): Promise<LinkResult> {
  const env = readEnv();
  return env ? confirmPlace(form.get("token"), connect(env), after) : "error";
}

export async function pressUnsubscribe(_: LinkResult, form: FormData): Promise<LinkResult> {
  const env = readEnv();
  return env ? leaveList(form.get("token"), connect(env)) : "error";
}
