import { drizzle } from "drizzle-orm/postgres-js"
import type { SQL } from "drizzle-orm"

/** Execute real query builders against deterministic rows, without a database connection. */
export function queryDatabase(execute: (query: SQL) => Promise<unknown[]>) {
  const database = drizzle.mock()
  function wrap(value: object): object {
    return new Proxy(value, {
      get(target, key, receiver) {
        if (key === "transaction") return (run: (tx: unknown) => unknown) => run(wrap(database))
        const property = Reflect.get(target, key, receiver)
        if (key === "then" && typeof property === "function") {
          const query = target as { getSQL(): SQL }
          return (resolve: (rows: unknown[]) => unknown, reject: (error: unknown) => unknown) => Promise.resolve(execute(query.getSQL())).then(resolve, reject)
        }
        if (typeof property !== "function") return property
        return (...args: unknown[]) => {
          const result = property.apply(target, args)
          return key !== "getSQL" && key !== "toSQL" && result && typeof result === "object" ? wrap(result) : result
        }
      },
    })
  }
  return wrap(database) as typeof database
}
