import { getColumns, type Table } from "drizzle-orm";
export function rawVideoSelection(table: Table) {
  return Object.fromEntries(Object.values(getColumns(table)).map(column => [column.name, column]));
}
