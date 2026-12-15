import type { StoreApi, UseBoundStore } from "zustand";

import type { CrudState } from "@/stores/createCrudStore";

export type Values = Record<string, any>;
export type LabelOf = (table: string, id?: string | null) => string;
export type Option = { value: string; label: string };

type Base = {
  key: string;
  label: string;
  required?: boolean;
  placeholder?: string;
  default?: unknown | (() => unknown);
  showIf?: (v: Values) => boolean;
};

export type FieldDef = Base &
  (
    | { type: "text" | "multiline" | "number" | "date" | "bool" }
    | { type: "select"; options: Option[] }
    | { type: "ref"; table: string; labelColumn: string }
  );

export interface CrudModule<Row = any, Input = any> {
  table: string;
  pk?: string;
  title: string;
  singular: string;
  dated?: boolean; // show the From/To date filter
  chips?: { key: string; label: string; options: Option[] }[]; // quick filters (column = key)
  useStore: UseBoundStore<StoreApi<CrudState<Row, Input>>>;
  /** server = ilike query on text columns, client = filter loaded rows, none = no search bar */
  search: "server" | "client" | "none";
  searchPlaceholder?: string;
  searchText?: (row: Row, labelOf: LabelOf) => string; // for search: 'client'
  fields: FieldDef[];
  rowTitle: (row: Row) => string;
  rowSubtitle?: (row: Row, labelOf: LabelOf) => string;
  rowRight?: (
    row: Row,
  ) => { text: string; tone?: "positive" | "negative" | "neutral" } | null;
  validate?: (payload: Values) => string | null;
  canCreate?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
}
