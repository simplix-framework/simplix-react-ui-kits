import { onlineManager } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const dispatched = vi.hoisted(() => vi.fn());
vi.mock("../../error", () => ({ dispatchError: dispatched }));

import { createConsoleQueryClient } from "../query-client";

/** A refusal the product turns into a notice page of its own. */
const refusal = Object.assign(new Error("refused"), { status: 403, code: "ADDRESS_REFUSED" });
/** A rejection nobody has answered yet. */
const rejection = Object.assign(new Error("The record is in use"), { status: 409 });
const answered = (error: unknown) => (error as { code?: unknown } | null)?.code === "ADDRESS_REFUSED";

function failRead(client: ReturnType<typeof createConsoleQueryClient>, error: unknown) {
  client.getQueryCache().config.onError?.(error as Error, { meta: undefined } as never);
}

function failWrite(client: ReturnType<typeof createConsoleQueryClient>, error: unknown) {
  client.getMutationCache().config.onError?.(error as Error, undefined, undefined, { meta: undefined } as never, {} as never);
}

function retryOf(client: ReturnType<typeof createConsoleQueryClient>) {
  return client.getDefaultOptions().queries?.retry;
}

describe("createConsoleQueryClient", () => {
  beforeEach(() => dispatched.mockClear());

  it("sends a failed read and a failed write to the dialog", () => {
    const client = createConsoleQueryClient();
    failRead(client, rejection);
    failWrite(client, rejection);
    expect(dispatched).toHaveBeenCalledTimes(2);
  });

  it("keeps a failure the product answered itself out of the dialog", () => {
    const client = createConsoleQueryClient({ answered });
    failRead(client, refusal);
    failWrite(client, refusal);
    expect(dispatched).not.toHaveBeenCalled();
  });

  it("still sends every other failure to the dialog when the product answers some", () => {
    const client = createConsoleQueryClient({ answered });
    failRead(client, rejection);
    failWrite(client, rejection);
    expect(dispatched).toHaveBeenCalledTimes(2);
  });

  it("leaves a refusal that names fields to the form, and tells it where no form stands behind the write", () => {
    const client = createConsoleQueryClient();
    const refused = Object.assign(new Error("invalid"), { status: 400, body: JSON.stringify({ type: "ERROR", errorCode: "VAL_VALIDATION_FAILED", errorDetail: [{ field: "website", message: "Enter a web address." }] }) });
    const fail = (meta: object | undefined) => client.getMutationCache().config.onError?.(refused, undefined, undefined, { meta } as never, {} as never);
    fail(undefined);
    expect(dispatched).not.toHaveBeenCalled();
    fail({ noForm: true });
    expect(dispatched).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ category: "validation" }));
  });

  it("tries a failed read once more, and never one the product answered", () => {
    const retry = retryOf(createConsoleQueryClient({ answered }));
    if (typeof retry !== "function") throw new Error("the retry rule is a function when the product answers failures");
    expect(retry(0, rejection)).toBe(true);
    expect(retry(1, rejection)).toBe(false);
    expect(retry(0, refusal)).toBe(false);
  });

  it("tries a failed read once more when the product answers none", () => {
    const retry = retryOf(createConsoleQueryClient());
    if (typeof retry !== "function") throw new Error("the retry rule is a function");
    expect([retry(0, rejection), retry(1, rejection)]).toEqual([true, false]);
  });

  describe("while the browser says offline", () => {
    beforeEach(() => onlineManager.setOnline(false));
    afterEach(() => onlineManager.setOnline(true));

    it("sends a command at once, which fails, and holds none back for the connection to return", async () => {
      const client = createConsoleQueryClient();
      const send = vi.fn().mockRejectedValue(Object.assign(new TypeError("Failed to fetch"), { path: "/visits", method: "POST", timedOut: false }));
      await expect(client.getMutationCache().build(client, { mutationFn: send }).execute(undefined)).rejects.toThrow("Failed to fetch");
      onlineManager.setOnline(true);
      await Promise.resolve();
      expect(send).toHaveBeenCalledTimes(1);
    });

    it("tells a read as failed, and not as one still waiting", async () => {
      const client = createConsoleQueryClient();
      const read = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
      await expect(client.fetchQuery({ queryKey: ["visit"], queryFn: read, retry: false })).rejects.toThrow("Failed to fetch");
    });
  });

  describe("a request that met no answer", () => {
    const unanswered = (method: string, timedOut: boolean) => Object.assign(new TypeError("Failed to fetch"), { path: "/items", method, timedOut });

    it("does not repeat unseen a read that ran out of its time, and repeats one whose connection was lost", () => {
      const retry = retryOf(createConsoleQueryClient());
      if (typeof retry !== "function") throw new Error("the retry rule is a function");
      expect(retry(0, unanswered("GET", true))).toBe(false);
      expect(retry(0, unanswered("GET", false))).toBe(true);
    });

    it("reads the screen again after a command, one a form tells itself included", async () => {
      const client = createConsoleQueryClient();
      const read = vi.spyOn(client, "invalidateQueries").mockResolvedValue();
      const run = (error: unknown) => client.getMutationCache().config.onError?.(error as Error, undefined, undefined, { meta: { handledByForm: true } } as never, {} as never);
      run(unanswered("POST", true));
      expect(read).toHaveBeenCalledTimes(1);
      run(rejection);
      expect(read).toHaveBeenCalledTimes(1);
      expect(dispatched).not.toHaveBeenCalled();
    });
  });
});
