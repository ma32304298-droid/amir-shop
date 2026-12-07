import { test, expect } from "bun:test";
import { assertPrivateRepository } from "@/lib/site-features/store";
import type { GitHubConfig } from "@/lib/catalog/repo/github";

function config(repository: string): GitHubConfig {
  return {
    owner: "privacy-test-owner",
    repository,
    branch: "main",
    token: "test-token-not-a-real-secret",
    committerName: "Test",
    committerEmail: "test@example.invalid",
  };
}

test("feature persistence refuses public repositories", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ private: false }), {
      status: 200,
      headers: { "content-type": "application/json" },
    })) as unknown as typeof fetch;
  try {
    await expect(assertPrivateRepository(config("public-repo-test"))).rejects.toThrow(
      "repository GitHub terhubung bersifat publik"
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("feature persistence accepts a verified private repository", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ private: true }), {
      status: 200,
      headers: { "content-type": "application/json" },
    })) as unknown as typeof fetch;
  try {
    await expect(assertPrivateRepository(config("private-repo-test"))).resolves.toBeUndefined();
  } finally {
    globalThis.fetch = originalFetch;
  }
});
