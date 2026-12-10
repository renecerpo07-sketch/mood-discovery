"use client";

import { useMemo } from "react";
import { useI18n } from "./client";

/** Display names for taxonomy values in the interface language. */
export function useLabels() {
  const { t, locale } = useI18n();
  return useMemo(
    () => ({
      theme: (x: string) => t(`themes.${x}`),
      category: (x: string) => t(`common.categories.${x}`),
      kind: (x: string) => t(`kinds.${x}`),
      tier: (x: string) => t(`tiers.${x}`),
      mood: (id: string) => ({ name: t(`moods.${id}.name`), line: t(`moods.${id}.line`) }),
      list: (items: string[]) => (items.length <= 1 ? (items[0] ?? "") : new Intl.ListFormat(t.locale === "zh" ? "zh-CN" : t.locale, { type: "conjunction" }).format(items)),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, locale],
  );
}
