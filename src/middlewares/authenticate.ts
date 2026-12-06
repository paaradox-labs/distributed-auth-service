import { expressjwt, type GetVerificationKey } from "express-jwt";
import jwksClient from "jwks-rsa";
import { Config } from "../config/index.js";
import { type Request, type RequestHandler } from "express";
import type { AuthCookie } from "../types/index.js";
import { TOKEN_AUDIENCE, TOKEN_ISSUER } from "../constants/index.js";

export const extractAccessToken = (req: Request): string | undefined => {
    const authHeader = req.headers.authorization;
    if (typeof authHeader === "string") {
        const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
        const token = match?.[1]?.trim();
        if (token && token !== "undefined") {
            return token;
        }
    }

    const cookies = req.cookies as Partial<AuthCookie> | undefined;
    return cookies?.accessToken || undefined;
};

const authenticate: RequestHandler = expressjwt({
    secret: jwksClient.expressJwtSecret({
        jwksUri: Config.JWKS_URI!,
        cache: true,
        rateLimit: true,
    }) as GetVerificationKey,
    algorithms: ["RS256"],
    issuer: TOKEN_ISSUER,
    audience: TOKEN_AUDIENCE,
    getToken: extractAccessToken,
});

export const optionalAuthenticate: RequestHandler = expressjwt({
    secret: jwksClient.expressJwtSecret({
        jwksUri: Config.JWKS_URI!,
        cache: true,
        rateLimit: true,
    }) as GetVerificationKey,
    algorithms: ["RS256"],
    issuer: TOKEN_ISSUER,
    audience: TOKEN_AUDIENCE,
    credentialsRequired: false,
    getToken: extractAccessToken,
});

export default authenticate;
