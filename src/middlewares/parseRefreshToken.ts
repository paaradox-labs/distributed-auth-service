import { expressjwt } from "express-jwt";
import { Config } from "../config/index.js";
import type { Request, RequestHandler } from "express";
import type { AuthCookie } from "../types/index.js";
import { TOKEN_AUDIENCE, TOKEN_ISSUER } from "../constants/index.js";

const parseRefreshToken: RequestHandler = expressjwt({
    secret: Config.REFRESH_TOKEN_SECRET!,
    algorithms: ["HS256"],
    issuer: TOKEN_ISSUER,
    audience: TOKEN_AUDIENCE,
    getToken(req: Request) {
        const cookies = req.cookies as Partial<AuthCookie> | undefined;
        return cookies?.refreshToken;
    },
});

export default parseRefreshToken;
