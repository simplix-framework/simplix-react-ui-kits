import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

import { refreshOnLocaleChange } from "../console-providers";

function targets(signedIn: boolean) {
  const handlers = new Set<(locale: string) => void>();
  return {
    handlers,
    i18nAdapter: {
      onLocaleChange: (handler: (locale: string) => void) => {
        handlers.add(handler);
        return () => void handlers.delete(handler);
      },
    },
    queryClient: { invalidateQueries: vi.fn(async () => {}), getQueryCache: () => new QueryClient().getQueryCache() },
    auth: { isAuthenticated: () => signedIn, getAccessToken: () => (signedIn ? "token" : null) },
    accessPolicy: { update: vi.fn(async () => {}) },
  };
}

describe("refreshOnLocaleChange", () => {
  it("reads every cached query and the signed-in reader's access again when the language changes", () => {
    const fake = targets(true);
    refreshOnLocaleChange(fake);
    for (const handler of fake.handlers) handler("ko");
    expect(fake.queryClient.invalidateQueries).toHaveBeenCalledTimes(1);
    expect(fake.accessPolicy.update).toHaveBeenCalledWith("token");
  });

  it("leaves the access read alone while nobody is signed in", () => {
    const fake = targets(false);
    refreshOnLocaleChange(fake);
    for (const handler of fake.handlers) handler("ko");
    expect(fake.queryClient.invalidateQueries).toHaveBeenCalledTimes(1);
    expect(fake.accessPolicy.update).not.toHaveBeenCalled();
  });

  it("reads a first read in flight again when it ends, and rejects nobody who joined it", async () => {
    const queryClient = new QueryClient();
    const answers: ((name: string) => void)[] = [];
    const observer = new QueryObserver(queryClient, {
      queryKey: ["visit-type"],
      queryFn: () => new Promise<string>((resolve) => answers.push(resolve)),
    });
    const failed = vi.fn();
    const stop = observer.subscribe((result) => result.isError && failed());
    const joined = queryClient.fetchQuery({ queryKey: ["visit-type"] });
    const fake = { ...targets(false), queryClient };
    refreshOnLocaleChange(fake);

    for (const handler of fake.handlers) handler("ko");
    expect(observer.getCurrentResult()).toMatchObject({ status: "pending", isError: false });
    answers[0]?.("一般訪問");
    await expect(joined).resolves.toBe("一般訪問");
    await vi.waitFor(() => expect(answers).toHaveLength(2));
    answers[1]?.("일반 방문");
    await vi.waitFor(() => expect(observer.getCurrentResult().data).toBe("일반 방문"));
    expect(answers).toHaveLength(2);
    expect(failed).not.toHaveBeenCalled();
    stop();
  });

  it("leaves a first read that failed to the screen that says so", async () => {
    const queryClient = new QueryClient();
    let refuse: (error: Error) => void = () => {};
    const queryFn = vi.fn(() => new Promise<string>((_, reject) => (refuse = reject)));
    const observer = new QueryObserver(queryClient, { queryKey: ["visit-type"], queryFn, retry: false });
    const stop = observer.subscribe(() => {});
    const fake = { ...targets(false), queryClient };
    refreshOnLocaleChange(fake);

    for (const handler of fake.handlers) handler("ko");
    refuse(new Error("refused"));
    await vi.waitFor(() => expect(observer.getCurrentResult().isError).toBe(true));
    expect(queryFn).toHaveBeenCalledTimes(1);
    stop();
  });

  it("stops listening when the stack goes, so a remount leaves one listener", () => {
    const fake = targets(true);
    const stop = refreshOnLocaleChange(fake);
    stop();
    refreshOnLocaleChange(fake);
    expect(fake.handlers.size).toBe(1);
  });
});
