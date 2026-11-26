import type { NextFunction, Request, Response } from "@/lib/http"
import { CrudError } from "@/database/crud"
import { parsePagination, sendControllerError } from "@/utils/controller"
import {
  searchCatalog,
  searchResultType,
  type SearchResultType,
} from "@/services/search"

function parseSearchType(value: unknown) {
  if (value === undefined || value === "all") return undefined
  if (
    typeof value !== "string" ||
    !searchResultType.includes(value as SearchResultType)
  ) {
    throw new CrudError(
      400,
      "invalid_search_type",
      `type must be one of: all, ${searchResultType.join(", ")}`
    )
  }
  return value as SearchResultType
}

export async function searchController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    const query = typeof request.query.query === "string" ? request.query.query : ""
    return response.status(200).json(
      await searchCatalog({
        query,
        type: parseSearchType(request.query.type),
        limit: parsePagination(request.query.limit, "limit"),
        offset: parsePagination(request.query.offset, "offset"),
      })
    )
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}
