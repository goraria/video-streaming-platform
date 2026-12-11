import type { Event } from "@/modules/utils/interface"
import {
  rawCreateCategoryManagement as createCategoryServices,
  rawDeleteCategoryManagement as deleteCategoryServices,
  rawGetCategory as getCategoryServices,
  rawListCategories as listCategoriesServices,
  rawUpdateCategoryManagement as updateCategoryServices,
} from "@/models/category"
import {
  normalizeParams,
  parsePagination,
  resolveActor,
} from "@/utils/controller"

export async function actListCategories(context: Event) {
  try {
    return context.json(
      await listCategoriesServices(await resolveActor(context), {
        limit: parsePagination(context.req.query("limit"), "limit"),
        offset: parsePagination(context.req.query("offset"), "offset"),
      }),
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actGetCategory(context: Event) {
  try {
    return context.json(
      {
        data: await getCategoryServices(
          await resolveActor(context),
          normalizeParams(context.req.param())
        ),
      },
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actCreateCategory(context: Event) {
  try {
    return context.json(
      {
        data: await createCategoryServices(
          await resolveActor(context),
          await context.req.json()
        ),
      },
      201
    )
  } catch (error) {
    throw error
  }
}

export async function actUpdateCategory(context: Event) {
  try {
    return context.json(
      {
        data: await updateCategoryServices(
          await resolveActor(context),
          normalizeParams(context.req.param()),
          await context.req.json()
        ),
      },
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actDeleteCategory(context: Event) {
  try {
    return context.json(
      {
        data: await deleteCategoryServices(
          await resolveActor(context),
          normalizeParams(context.req.param())
        ),
      },
      200
    )
  } catch (error) {
    throw error
  }
}
