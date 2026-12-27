import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { I18nextAdapter } from "@simplix-react/i18n";
import { I18nProvider } from "@simplix-react/i18n/react";
import { UIProvider } from "@simplix-react/ui";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-router", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@tanstack/react-router")>()),
  useRouter: () => ({ history: { canGoBack: () => false, back: () => undefined }, state: { location: { pathname: "/" } } }),
}));

import { PACKAGE_NAMESPACE as ERROR_NAMESPACE } from "../locales";
import en from "../locales/features/en.json";
import ja from "../locales/features/ja.json";
import ko from "../locales/features/ko.json";
import { PACKAGE_NAMESPACE as IDENTITY_NAMESPACE } from "../../identity/locales";
import { AccessDeniedPage } from "../error-pages";

/** The permission a refused screen needs: which group, and which action of it. */

let root: Root | undefined;
let host: HTMLElement | undefined;

beforeAll(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
});
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
});

/** The product's name of the group, whose own words are set apart by the mark the notice once joined with. */
const GROUP: Record<string, string> = { ko: "사용자 · 권한 역할", en: "Users · Roles", ja: "ユーザー · 権限ロール" };

async function said(locale: "ko" | "en" | "ja"): Promise<string | null> {
  const adapter = new I18nextAdapter({
    defaultLocale: locale,
    fallbackLocale: locale,
    resources: { [locale]: { [`${ERROR_NAMESPACE}/features`]: { ko, en, ja }[locale], [`${IDENTITY_NAMESPACE}/features`]: { permissionGroup: { USER_ROLE: GROUP[locale] ?? "" } } } },
  });
  await adapter.initialize();
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => root?.render(createElement(I18nProvider, { adapter, children: createElement(UIProvider, { children: <AccessDeniedPage permission={{ action: "list", subject: "USER_ROLE" }} /> }) })));
  return host.textContent;
}

describe("the permission a refused screen names", () => {
  it.each([
    ["ko", "필요한 권한은 「사용자 · 권한 역할」의 「목록 조회」입니다. 시스템 관리자에게 권한을 요청하세요."],
    ["en", 'Permission needed: "List" of "Users · Roles". Ask a system administrator for it.'],
    ["ja", "必要な権限は「ユーザー · 権限ロール」の「一覧照会」です。システム管理者に権限を依頼してください。"],
  ] as const)("tells the group from the action in %s", async (locale, sentence) => {
    expect(await said(locale)).toContain(sentence);
  });
});
