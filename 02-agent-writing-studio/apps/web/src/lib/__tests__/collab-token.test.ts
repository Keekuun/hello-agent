import { afterEach, describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { fetchCollabToken, TransientTokenError } from "../collab/token";

function mockFetch(implementation: () => Promise<Response>) {
  return mock.method(globalThis, "fetch", implementation);
}

describe("fetchCollabToken", () => {
  afterEach(() => mock.restoreAll());

  it("sends the seed id and returns the token", async () => {
    const fetchMock = mockFetch(async () => Response.json({ token: "abc" }));
    assert.equal(await fetchCollabToken("doc-1", "seed-1"), "abc");

    const [url, init] = fetchMock.mock.calls[0].arguments as unknown as [
      string,
      RequestInit,
    ];
    assert.equal(url, "/api/documents/doc-1/collab-token");
    assert.deepEqual(JSON.parse(init.body as string), { seedId: "seed-1" });
  });

  it("marks network failures and server errors as retryable", async () => {
    mockFetch(async () => {
      throw new TypeError("offline");
    });
    await assert.rejects(fetchCollabToken("doc-1", null), TransientTokenError);

    mock.restoreAll();
    mockFetch(async () => new Response(null, { status: 503 }));
    await assert.rejects(fetchCollabToken("doc-1", null), TransientTokenError);
  });

  it("does not retry when access is denied", async () => {
    for (const status of [401, 404]) {
      mockFetch(async () => new Response(null, { status }));
      await assert.rejects(
        fetchCollabToken("doc-1", null),
        (error) => !(error instanceof TransientTokenError),
      );
      mock.restoreAll();
    }
  });
});
