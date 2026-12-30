"use client";

import { getState } from "@/lib/store/store";

export class ApiError extends Error {
  constructor(public code: string, message: string, public status: number) {
    super(message);
  }
}

async function request(path: string, init: RequestInit): Promise<Response> {
  const headers = new Headers(init.headers);
  if (getState().simulateFailure) headers.set("x-axis-simulate-failure", "1");
  let res: Response;
  try {
    res = await fetch(path, { ...init, headers, signal: AbortSignal.timeout(20_000) });
  } catch (e) {
    const timeout = e instanceof DOMException && e.name === "TimeoutError";
    throw new ApiError(timeout ? "timeout" : "network", "Request failed", 0);
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: { code: string; message: string } } | null;
    throw new ApiError(body?.error?.code ?? "unknown", body?.error?.message ?? res.statusText, res.status);
  }
  return res;
}

export async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await request(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  return ((await res.json()) as { data: T }).data;
}

export async function postForBlob(path: string, body: unknown): Promise<Blob> {
  const res = await request(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  return res.blob();
}

export async function getRaw(path: string): Promise<{ status: number; ms: number; body: unknown }> {
  const t = performance.now();
  const res = await request(path, { method: "GET" });
  const body: unknown = await res.json();
  return { status: res.status, ms: Math.round(performance.now() - t), body };
}
