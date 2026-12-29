"use client";
import { useStaticSearch } from "fumadocs-core/search/client";
import {
  SearchDialog,
  SearchDialogClose,
  SearchDialogContent,
  SearchDialogHeader,
  SearchDialogIcon,
  SearchDialogInput,
  SearchDialogList,
  SearchDialogOverlay,
} from "fumadocs-ui/components/dialog/search";
import type { SharedProps } from "fumadocs-ui/contexts/search";
import { useEffect } from "react";
import { VISIT_EVENTS, track } from "~/lib/visits";

const SETTLED_AFTER_MS = 1500;

/** Reports that search was used and how much it found, never the words. */
function useSearchReport(search: string, results: number | null) {
  useEffect(() => {
    if (search.trim() === "" || results === null) return;
    const timer = setTimeout(() => track(VISIT_EVENTS.searchUsed, "search", { results }), SETTLED_AFTER_MS);
    return () => clearTimeout(timer);
  }, [search, results]);
}

export default function DocsSearchDialog(props: SharedProps) {
  const search = useStaticSearch({ from: "/api/search" });
  const found = search.data?.items.length ?? 0;
  useSearchReport(search.search, search.isLoading ? null : found);

  return (
    <SearchDialog {...search} {...props}>
      <SearchDialogOverlay />
      <SearchDialogContent>
        <SearchDialogHeader>
          <SearchDialogIcon />
          <SearchDialogInput />
          <SearchDialogClose />
        </SearchDialogHeader>
        <SearchDialogList />
      </SearchDialogContent>
    </SearchDialog>
  );
}
