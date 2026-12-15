import { supabase } from "@/lib/supabase";

export const PAGE_SIZE = 30;
export type Order = { column: string; ascending?: boolean };
export interface ListParams {
  search?: string;
  from?: number;
  to?: number;
  dateFrom?: string; // e.g. "2026-12-01"
  dateTo?: string; // e.g. "2026-12-31"
  filters?: Record<string, string | string[]>; // e.g. { type: ["income","credit"] }
}

export interface CrudService<Row, Input> {
  table: string;
  pk: string;
  list(p?: ListParams): Promise<Row[]>;
  get(id: string): Promise<Row>;
  create(input: Input): Promise<Row>;
  update(id: string, patch: Partial<Input>): Promise<Row>;
  remove(id: string): Promise<void>;
}

interface Options {
  table: string;
  pk?: string;
  order: Order | Order[];
  searchColumns?: string[]; // text columns only (ilike)
  dateColumn?: string; // column used for date-range filtering
}

// Characters that would break PostgREST's or() filter syntax.
const clean = (s: string) => s.trim().replace(/[,()%*\\]/g, "");

export function createService<Row, Input>(o: Options): CrudService<Row, Input> {
  const pk = o.pk ?? "id";
  const orders = Array.isArray(o.order) ? o.order : [o.order];

  return {
    table: o.table,
    pk,

    async list({
      search = "",
      from = 0,
      to = PAGE_SIZE - 1,
      dateFrom,
      dateTo,
      filters,
    } = {}) {
      let q = supabase.from(o.table).select("*");
      const term = clean(search);
      if (term && o.searchColumns?.length) {
        q = q.or(o.searchColumns.map((c) => `${c}.ilike.%${term}%`).join(","));
      }
      if (o.dateColumn) {
        if (dateFrom) q = q.gte(o.dateColumn, dateFrom);
        if (dateTo) q = q.lte(o.dateColumn, dateTo);
      }
      if (filters) {
        for (const [col, val] of Object.entries(filters)) {
          q = Array.isArray(val) ? q.in(col, val) : q.eq(col, val);
        }
      }
      for (const ord of orders)
        q = q.order(ord.column, { ascending: ord.ascending ?? true });
      const { data, error } = await q.range(from, to);
      if (error) throw error;
      return (data ?? []) as Row[];
    },

    async get(id) {
      const { data, error } = await supabase
        .from(o.table)
        .select("*")
        .eq(pk, id)
        .single();
      if (error) throw error;
      return data as Row;
    },

    async create(input) {
      const { data, error } = await supabase
        .from(o.table)
        .insert(input as never)
        .select()
        .single();
      if (error) throw error;
      return data as Row;
    },

    async update(id, patch) {
      const { data, error } = await supabase
        .from(o.table)
        .update(patch as never)
        .eq(pk, id)
        .select()
        .single();
      if (error) throw error;
      return data as Row;
    },

    async remove(id) {
      const { error } = await supabase.from(o.table).delete().eq(pk, id);
      if (error) throw error;
    },
  };
}
