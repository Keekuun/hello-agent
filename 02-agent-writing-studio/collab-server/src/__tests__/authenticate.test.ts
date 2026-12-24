import { describe, it } from "node:test";
import assert from "node:assert/strict";
import * as Y from "yjs";
import {
  COLLAB_DENIED_REASON,
  COLLAB_META_KEY,
  COLLAB_SEED_ID_KEY,
} from "@hello-agent/shared";
import {
  COLLAB_TOKEN_TTL_MS,
  createCollabToken,
  resolveCollabSecret,
} from "@hello-agent/shared/collab-token";
import { authenticateConnection, CollabAuthError } from "../authenticate";

const SECRET = "test-secret";
const NOW = 1_000_000;
const DOCUMENT_ID = "doc-1";

function issueToken({
  documentId = DOCUMENT_ID,
  seedId = null,
  secret = SECRET,
}: { documentId?: string; seedId?: string | null; secret?: string } = {}) {
  return createCollabToken(
    { documentId, userId: "user-1", userName: "小明", seedId },
    secret,
    NOW,
  );
}

function authenticate(
  token: string | null,
  options: { now?: number; activeDocument?: Y.Doc } = {},
) {
  return authenticateConnection({
    token,
    documentName: DOCUMENT_ID,
    secret: SECRET,
    now: NOW,
    ...options,
  });
}

function deniedWith(reason: string) {
  return (error: unknown) =>
    error instanceof CollabAuthError && error.reason === reason;
}

function createActiveDocument(seedId?: string) {
  const doc = new Y.Doc();
  if (seedId) doc.getMap(COLLAB_META_KEY).set(COLLAB_SEED_ID_KEY, seedId);
  return doc;
}

describe("authenticateConnection", () => {
  it("accepts a valid token and returns the signed identity", () => {
    assert.deepEqual(authenticate(issueToken()), {
      user: { id: "user-1", name: "小明" },
    });
  });

  it("rejects missing and malformed tokens", () => {
    for (const token of [null, "", "abc", "a.b", "a.b.c", "."]) {
      assert.throws(
        () => authenticate(token),
        deniedWith(COLLAB_DENIED_REASON.unauthorized),
      );
    }
  });

  it("rejects a token signed with another secret", () => {
    assert.throws(
      () => authenticate(issueToken({ secret: "other" })),
      deniedWith(COLLAB_DENIED_REASON.unauthorized),
    );
  });

  it("rejects a token whose payload was modified", () => {
    const [, signature] = issueToken({ documentId: "doc-2" }).split(".");
    const [payload] = issueToken().split(".");
    assert.throws(
      () => authenticate(`${payload}.${signature}`),
      deniedWith(COLLAB_DENIED_REASON.unauthorized),
    );
  });

  it("rejects a token once it expires", () => {
    const token = issueToken();
    assert.doesNotThrow(() =>
      authenticate(token, { now: NOW + COLLAB_TOKEN_TTL_MS - 1 }),
    );
    assert.throws(
      () => authenticate(token, { now: NOW + COLLAB_TOKEN_TTL_MS }),
      deniedWith(COLLAB_DENIED_REASON.unauthorized),
    );
  });

  it("rejects a token issued for another document", () => {
    assert.throws(
      () => authenticate(issueToken({ documentId: "doc-2" })),
      deniedWith(COLLAB_DENIED_REASON.unauthorized),
    );
  });

  it("asks a client holding an outdated copy to rejoin", () => {
    assert.throws(
      () =>
        authenticate(issueToken({ seedId: "old" }), {
          activeDocument: createActiveDocument("new"),
        }),
      deniedWith(COLLAB_DENIED_REASON.staleSession),
    );
  });

  it("accepts the same copy, a new client, and an empty room", () => {
    const cases = [
      { seedId: "same", activeDocument: createActiveDocument("same") },
      { seedId: null, activeDocument: createActiveDocument("any") },
      { seedId: "old", activeDocument: createActiveDocument() },
      { seedId: "old", activeDocument: undefined },
    ];
    for (const { seedId, activeDocument } of cases) {
      assert.doesNotThrow(() =>
        authenticate(issueToken({ seedId }), { activeDocument }),
      );
    }
  });
});

describe("resolveCollabSecret", () => {
  it("prefers the dedicated secret and skips empty values", () => {
    assert.equal(
      resolveCollabSecret({ COLLAB_TOKEN_SECRET: "a", BETTER_AUTH_SECRET: "b" }),
      "a",
    );
    assert.equal(
      resolveCollabSecret({ COLLAB_TOKEN_SECRET: "", BETTER_AUTH_SECRET: "b" }),
      "b",
    );
  });

  it("fails loudly when no secret is configured", () => {
    assert.throws(() => resolveCollabSecret({}));
  });
});
