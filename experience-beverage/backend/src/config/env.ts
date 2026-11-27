function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable ${name}`);
  }
  return value;
}

export const env = {
  port: Number(process.env.PORT ?? 3000),
  pgHost: process.env.PGHOST ?? "localhost",
  pgPort: Number(process.env.PGPORT ?? 5432),
  pgUser: required("PGUSER"),
  pgPassword: required("PGPASSWORD"),
  pgDatabase: required("PGDATABASE"),
  staffPassword: required("STAFF_PASSWORD"),
  tokenSecret: required("TOKEN_SECRET"),
};
