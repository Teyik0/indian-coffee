/** Furin 0.5.0-alpha.1 reads `properties` when validating dynamic route names. */
export function routeParams<T extends { entries: object }>(
  schema: T
): T & { properties: T["entries"] } {
  return Object.assign(schema, { properties: schema.entries });
}
