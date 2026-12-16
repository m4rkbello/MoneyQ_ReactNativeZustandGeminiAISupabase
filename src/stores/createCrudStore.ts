import { create } from "zustand";

import { PAGE_SIZE, type CrudService, type ListParams } from "@/services/crud";

export type FetchMode = "initial" | "refresh" | "silent";

export interface Filters {
  since: string; // YYYY-MM-DD or ""
  until: string; // YYYY-MM-DD or ""
  eq: Record<string, string>; // column -> value ("" = all)
}
export const emptyFilters = (): Filters => ({ since: "", until: "", eq: {} });

export interface CrudState<Row, Input> {
  items: Row[];
  query: string;
  filters: Filters;
  loading: boolean;
  refreshing: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  error: string | null;
  fetch: (mode?: FetchMode) => Promise<void>;
  loadMore: () => Promise<void>;
  setQuery: (q: string) => void;
  setFilters: (patch: Partial<Filters>) => void;
  getOne: (id: string) => Promise<Row>;
  create: (input: Input) => Promise<Row>;
  update: (id: string, patch: Partial<Input>) => Promise<Row>;
  remove: (id: string) => Promise<void>;
}

const resets: (() => void)[] = [];
export const registerReset = (fn: () => void) => resets.push(fn);
export const resetAllStores = () => resets.forEach((r) => r());

function toParams(
  query: string,
  f: Filters,
  from: number,
  to: number,
): ListParams {
  const eq = Object.fromEntries(Object.entries(f.eq).filter(([, v]) => v));
  return {
    search: query,
    from,
    to,
    dateFrom: f.since || undefined,
    dateTo: f.until || undefined,
    filters: Object.keys(eq).length ? eq : undefined,
  };
}

export function createCrudStore<Row extends Record<string, any>, Input>(
  service: CrudService<Row, Input>,
) {
  let req = 0;
  const initial = () => ({
    items: [] as Row[],
    query: "",
    filters: emptyFilters(),
    loading: false,
    refreshing: false,
    loadingMore: false,
    hasMore: true,
    error: null as string | null,
  });

  const useStore = create<CrudState<Row, Input>>()((set, get) => ({
    ...initial(),

    fetch: async (mode = "initial") => {
      const id = ++req;
      set({
        error: null,
        loading: mode === "initial",
        refreshing: mode === "refresh",
        loadingMore: false,
      });
      try {
        const { query, filters } = get();
        const rows = await service.list(
          toParams(query, filters, 0, PAGE_SIZE - 1),
        );
        if (id !== req) return;
        set({
          items: rows,
          hasMore: rows.length === PAGE_SIZE,
          loading: false,
          refreshing: false,
        });
      } catch (e) {
        if (id !== req) return;
        set({ error: (e as Error).message, loading: false, refreshing: false });
      }
    },

    loadMore: async () => {
      const {
        loadingMore,
        hasMore,
        loading,
        refreshing,
        items,
        query,
        filters,
      } = get();
      if (loadingMore || !hasMore || loading || refreshing) return;
      const id = req;
      set({ loadingMore: true });
      try {
        const rows = await service.list(
          toParams(query, filters, items.length, items.length + PAGE_SIZE - 1),
        );
        if (id !== req) return;
        set((s) => ({
          items: [...s.items, ...rows],
          hasMore: rows.length === PAGE_SIZE,
          loadingMore: false,
        }));
      } catch (e) {
        if (id === req)
          set({ error: (e as Error).message, loadingMore: false });
      }
    },

    setQuery: (query) => {
      set({ query });
      void get().fetch("silent");
    },

    setFilters: (patch) => {
      set((s) => ({ filters: { ...s.filters, ...patch } }));
      void get().fetch("silent");
    },

    getOne: (id) => service.get(id),

    create: async (input) => {
      const row = await service.create(input);
      await get().fetch("silent");
      return row;
    },

    update: async (id, patch) => {
      const row = await service.update(id, patch);
      await get().fetch("silent");
      return row;
    },

    remove: async (id) => {
      const prev = get().items;
      set({ items: prev.filter((r) => String(r[service.pk]) !== id) });
      try {
        await service.remove(id);
      } catch (e) {
        set({ items: prev });
        throw e;
      }
    },
  }));

  registerReset(() => {
    req++;
    useStore.setState({ ...initial() });
  });
  return useStore;
}
