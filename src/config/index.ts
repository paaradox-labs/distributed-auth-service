import path from "node:path";
import { config } from "dotenv";
import { fileURLToPath } from "node:url";
import { resolveEnvFilePath } from "./env-file-path.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
config({
    path: resolveEnvFilePath(process.env.NODE_ENV, __dirname),
});

const {
    PORT,
    NODE_ENV,
    DB_HOST,
    DB_PORT,
    DB_USERNAME,
    DB_PASSWORD,
    DB_NAME,
    DB_SSL,
    PGSSLMODE,
    DB_SSL_REJECT_UNAUTHORIZED,
    REFRESH_TOKEN_SECRET,
    JWKS_URI,
    CLIENT_UI_DOMAIN,
    ADMIN_UI_DOMAIN,
    MAIN_DOMAIN,
} = process.env;

/** Enables TLS for Postgres when the server rejects non-SSL connections (common for hosted DBs in CI). */
export function resolvePostgresSsl(
    dbSsl: string | undefined,
    pgSslMode: string | undefined,
    dbSslRejectUnauthorized: string | undefined,
): undefined | { rejectUnauthorized: boolean } {
    const raw = dbSsl ?? pgSslMode;
    if (raw === undefined || raw === "") {
        return undefined;
    }
    const v = raw.toLowerCase();
    if (v === "true" || v === "1" || v === "require") {
        return {
            // Fail closed: verify the database certificate unless explicitly disabled.
            rejectUnauthorized: dbSslRejectUnauthorized !== "false",
        };
    }
    return undefined;
}

export const Config = {
    PORT,
    NODE_ENV,
    DB_HOST: DB_HOST,
    DB_PORT: DB_PORT,
    DB_USERNAME: DB_USERNAME,
    DB_PASSWORD: DB_PASSWORD,
    DB_NAME: DB_NAME,
    POSTGRES_SSL: resolvePostgresSsl(
        DB_SSL,
        PGSSLMODE,
        DB_SSL_REJECT_UNAUTHORIZED,
    ),
    REFRESH_TOKEN_SECRET,
    JWKS_URI,
    CLIENT_UI_DOMAIN,
    ADMIN_UI_DOMAIN,
    MAIN_DOMAIN,
};
