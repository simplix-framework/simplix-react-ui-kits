import { beforeEach, describe, expect, it, vi } from "vitest";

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

  it("tries a failed read once more, and never one the product answered", () => {
    const retry = retryOf(createConsoleQueryClient({ answered }));
    if (typeof retry !== "function") throw new Error("the retry rule is a function when the product answers failures");
    expect(retry(0, rejection)).toBe(true);
    expect(retry(1, rejection)).toBe(false);
    expect(retry(0, refusal)).toBe(false);
  });

  it("tries a failed read once more when the product answers none", () => {
    expect(retryOf(createConsoleQueryClient())).toBe(1);
  });
});
