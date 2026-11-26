import { useMemo, useState } from "react";
import type { CrudListFilters, EntityFacet, EntityOption, EntitySearch } from "@simplix-react/ui";

/**
 * The account directory the fixture's reference fields pick from: a fixed set of accounts searched
 * in memory, so generated forms and filters that name an account have a picker to call.
 */
const DIRECTORY: readonly EntityOption[] = [
  { value: "user-1", label: "Ada Lovelace" },
  { value: "user-2", label: "Alan Turing" },
  { value: "user-3", label: "Grace Hopper" },
];

function matching(query: string, among: readonly EntityOption[] = DIRECTORY): EntityOption[] {
  const needle = query.trim().toLowerCase();
  return among.filter((option) => needle === "" || String(option.label).toLowerCase().includes(needle));
}

/** The account picker a generated form calls for a field naming an account. */
export function useUserAccountSearch(value: string): EntitySearch {
  const [query, setQuery] = useState("");
  const options = useMemo(() => {
    const found = matching(query);
    const picked = DIRECTORY.find((option) => option.value === value);
    return picked && !found.includes(picked) ? [picked, ...found] : found;
  }, [query, value]);
  return { options, loading: false, hasMore: false, onSearch: setQuery };
}

/** The account facet a generated list filter draws for a column holding an account id. */
export function createUserFacet(idField: string): (state: CrudListFilters) => EntityFacet {
  const key = `${idField}.in`;
  return function useUserFacet(state) {
    const [query, setQuery] = useState("");
    const raw = state.values[key];
    const picked = Array.isArray(raw) ? raw.map(String) : typeof raw === "string" && raw !== "" ? raw.split(",") : [];
    const options = useMemo(() => matching(query), [query]);
    const selectedOptions = DIRECTORY.filter((option) => picked.includes(String(option.value)));
    return { options, loading: false, selectedOptions, onSearch: setQuery };
  };
}

/** The folders the fixture's tree entity picks its parent from, searched in memory as the accounts are. */
const FOLDERS: readonly EntityOption[] = [
  { value: "folder-1", label: "Inbox" },
  { value: "folder-2", label: "Archive" },
];

/** The folder picker a generated form calls for the field naming a folder's parent. */
export function useNoteFolderSearch(value: string): EntitySearch {
  const [query, setQuery] = useState("");
  const options = useMemo(() => {
    const found = matching(query, FOLDERS);
    const picked = FOLDERS.find((option) => option.value === value);
    return picked && !found.includes(picked) ? [picked, ...found] : found;
  }, [query, value]);
  return { options, loading: false, hasMore: false, onSearch: setQuery };
}

/** The folder facet a generated filter draws for a column holding a folder id. */
export function createNoteFolderFacet(idField: string): (state: CrudListFilters) => EntityFacet {
  const key = `${idField}.in`;
  return function useNoteFolderFacet(state) {
    const [query, setQuery] = useState("");
    const raw = state.values[key];
    const picked = Array.isArray(raw) ? raw.map(String) : typeof raw === "string" && raw !== "" ? raw.split(",") : [];
    const options = useMemo(() => matching(query, FOLDERS), [query]);
    const selectedOptions = FOLDERS.filter((option) => picked.includes(String(option.value)));
    return { options, loading: false, selectedOptions, onSearch: setQuery };
  };
}
