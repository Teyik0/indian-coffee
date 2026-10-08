export function routeParams<T extends { entries: object }>(
  schema: T
): T & { properties: T["entries"] } {
  return Object.assign(schema, { properties: schema.entries });
}
