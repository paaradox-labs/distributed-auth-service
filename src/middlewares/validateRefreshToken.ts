import { expressjwt } from "express-jwt";
import { Config } from "../config/index.js";
import type { Request, RequestHandler } from "express";
import type { IRefreshTokenPayload, AuthCookie } from "../types/index.js";
import { AppDataSource } from "../config/data-source.js";
import { RefreshToken } from "../entity/RefreshTokens.js";
import logger from "../config/logger.js";
import { TOKEN_AUDIENCE, TOKEN_ISSUER } from "../constants/index.js";

const validateRefreshToken: RequestHandler = expressjwt({
    secret: Config.REFRESH_TOKEN_SECRET!,
    algorithms: ["HS256"],
    issuer: TOKEN_ISSUER,
    audience: TOKEN_AUDIENCE,
    getToken(req: Request) {
        const cookies = req.cookies as Partial<AuthCookie> | undefined;
        return cookies?.refreshToken;
    },
    async isRevoked(req: Request, token) {
        const payload = token?.payload as
            | Partial<IRefreshTokenPayload>
            | undefined;
        const tokenId = Number(payload?.id);
        const userId = Number(token?.payload?.sub);
        if (
            !Number.isSafeInteger(tokenId) ||
            tokenId < 1 ||
            !Number.isSafeInteger(userId) ||
            userId < 1
        ) {
            return true;
        }
        try {
            const refreshTokenRepo = AppDataSource.getRepository(RefreshToken);
            const refreshToken = await refreshTokenRepo.findOne({
                where: {
                    id: tokenId,
                    user: {
                        id: userId,
                    },
                },
            });
            if (!refreshToken) return true;
            return new Date(refreshToken.expiresAt).getTime() <= Date.now();
        } catch (err) {
            logger.error("Error while getting the refresh token", {
                id: tokenId,
                error: err instanceof Error ? err.message : String(err),
            });
        }
        return true;
    },
});

export default validateRefreshToken;
