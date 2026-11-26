import type { NextFunction, Request, Response } from "@/lib/http"
import {
  createCategory,
  deleteCategory,
  getCategory,
  listCategories,
  updateCategory,
} from "@/services/categories"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
  sendControllerError,
} from "@/utils/controller"

export async function listCategoriesController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json(
      await listCategories(await resolveActor(response), {
        limit: parsePagination(request.query.limit, "limit"),
        offset: parsePagination(request.query.offset, "offset"),
      })
    )
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function getCategoryController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json({
      data: await getCategory(
        await resolveActor(response),
        normalizeParams(request.params)
      ),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function createCategoryController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(201).json({
      data: await createCategory(await resolveActor(response), request.body),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function updateCategoryController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json({
      data: await updateCategory(
        await resolveActor(response),
        normalizeParams(request.params),
        request.body
      ),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function deleteCategoryController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    return response.status(200).json({
      data: await deleteCategory(
        await resolveActor(response),
        normalizeParams(request.params)
      ),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}
