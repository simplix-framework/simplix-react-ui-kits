import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { UIProvider } from "@simplix-react/ui";
import { describe, expect, it, vi } from "vitest";

import en from "../../layout/locales/notice/en.json";
import ja from "../../layout/locales/notice/ja.json";
import ko from "../../layout/locales/notice/ko.json";

// Only the kit's own notice catalogue answers; a key asked of any other namespace comes back as the key,
// which is how a word the product was left to write reaches the reader.
vi.mock("@simplix-react/i18n/react", () => ({
  useTranslation: (namespace: string) => ({
    t: (key: string, values: Record<string, string> = {}) => {
      const template = namespace === "console-layout-ui/notice" ? wordAt(ko, key) : undefined;
      return typeof template === "string" ? template.replace(/\{\{(\w+)\}\}/g, (_, name: string) => values[name] ?? "") : key;
    },
  }),
}));

const { NoticeDismissalsProvider } = await import("../dismissal-source");
const { NoticeCard } = await import("../notice-card");
const { DISMISSIBLE_NOTICE_KIND_STYLE } = await import("../notice-kind");

function wordAt(tree: unknown, key: string): unknown {
  return key.split(".").reduce<unknown>((node, part) => (typeof node === "object" && node !== null ? (node as Record<string, unknown>)[part] : undefined), tree);
}

/** The keys the card and the header control ask for, beside the label of each kind. */
const CONTROL_KEYS = ["notice.hide", "notice.hideShort", "notice.show", "notice.open", "notice.openHidden"];

describe("the words of a notice card and its header control", () => {
  const keys = [...CONTROL_KEYS, ...Object.values(DISMISSIBLE_NOTICE_KIND_STYLE).map((style) => style.labelKey)];

  it.each([["en", en], ["ko", ko], ["ja", ja]] as const)("are all written in the kit's own %s catalogue", (_locale, tree) => {
    for (const key of keys) expect(wordAt(tree, key), key).toEqual(expect.stringMatching(/\S/));
  });

  it("reach the card from the kit's catalogue, with no word left for the product to write", () => {
    const dismissals = { ready: true, isHidden: () => false, hiddenKeys: [], hide: () => {}, show: () => {} };
    const out = renderToStaticMarkup(
      createElement(UIProvider, {
        children: createElement(NoticeDismissalsProvider, {
          value: dismissals,
          children: createElement(NoticeCard, { noticeKey: "test.words", kind: "info", title: "점검" }),
        }),
      }),
    );
    expect(out).toContain('aria-label="“점검” 안내 숨기기"');
    expect(out).toContain('title="숨기기"');
    expect(out).not.toContain("notice.hide");
  });
});
