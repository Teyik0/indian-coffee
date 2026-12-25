import "@teyik0/furin/server-only";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u;

function storeId() {
  const id = process.env.RECHOP_STORE_ID ?? "";
  if (!UUID.test(id)) {
    throw new Error(
      "RECHOP_STORE_ID must be the id of the Indian Coffee store in Rechop."
    );
  }
  return id;
}

export const env = {
  PORT: Number(process.env.PORT ?? 3000),
  RECHOP_API_URL: process.env.RECHOP_API_URL ?? "https://api.rechop.app",
  RECHOP_STORE_ID: storeId(),
};
