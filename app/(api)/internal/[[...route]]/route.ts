import { handle } from "@hono/vercel"
import { Hono } from "hono"
import { externalOriginRoutes } from "@/routes/external-origin";
import { platformServiceRoutes } from "@/routes/platform-service";
import { http, httpError, httpNotFound, httpMethods } from "@/middlewares/http"
import { gorboxRoutes } from "@/routes/gorbox"
import { categoriesRoutes } from "@/routes/categories"
import { tagsRoutes } from "@/routes/tags"
import { usersRoutes } from "@/routes/users"
import { demoRoutes } from "@/routes/demo"
import { sharedRoutes } from "@/routes/shared"
const router = new Hono()
router.use(http)
router.onError(httpError)
router.notFound(httpNotFound)
router.use(httpMethods(router))
router.route("/internal/catalog/user", usersRoutes)
router.route("/internal/catalog", gorboxRoutes)
router.route("/internal/catalog/category", categoriesRoutes)
router.route("/internal/catalog/tag", tagsRoutes)
router.route("/internal/demo", demoRoutes)
router.route("/internal", sharedRoutes)
export const runtime = "nodejs"
// The dashboard uses the same internal API across consumer applications.
router.route("/internal/admin/external-origin", externalOriginRoutes);
router.route("/internal/admin/platform-service", platformServiceRoutes);
export const dynamic = "force-dynamic"
export const GET = handle(router)
export const HEAD = handle(router)
export const POST = handle(router)
export const PUT = handle(router)
export const PATCH = handle(router)
export const DELETE = handle(router)
export const OPTIONS = handle(router)
