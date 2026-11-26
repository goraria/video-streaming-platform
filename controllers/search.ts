import type { Context } from "hono"
import type { ApiEnv } from "@/utils/interface"
import { CrudError } from "@/database/crud"
import { parsePagination } from "@/utils/controller"
import {
  rawSearchCatalog as searchCatalogServices,
  searchResultType as searchResultTypeServices,
  type SearchResultType,
} from "@/services/search"

function parseSearchType(value: unknown) {
  if (value === undefined || value === "all") return undefined
  if (
    typeof value !== "string" ||
    !searchResultTypeServices.includes(value as SearchResultType)
  ) {
    throw new CrudError(
      400,
      "invalid_search_type",
      `type must be one of: all, ${searchResultTypeServices.join(", ")}`
    )
  }
  return value as SearchResultType
}

export async function actSearch(context: Context<ApiEnv>) {
  try {
    const query =
      typeof context.req.query("query") === "string"
        ? context.req.query("query")
        : ""
    return context.json(
      await searchCatalogServices({
        query: query ?? "",
        type: parseSearchType(context.req.query("type")),
        limit: parsePagination(context.req.query("limit"), "limit"),
        offset: parsePagination(context.req.query("offset"), "offset"),
      }),
      200
    )
  } catch (error) {
    throw error
  }
}
