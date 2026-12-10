import type { Request, Response, NextFunction } from "express";
import type { AuthRequest, RegisterUserRequest } from "../types/index.js";
import { UserService } from "../services/UserService.js";
import type { Logger } from "winston";
import { validationResult } from "express-validator";
import type { JwtPayload } from "jsonwebtoken";
import type { Tokenservice } from "../services/TokenService.js";
import createHttpError from "http-errors";
import type { CredentialService } from "../services/CredentialService.js";
import { Roles } from "../constants/index.js";
import type { User } from "../entity/User.js";
import { Config } from "../config/index.js";

const toSafeUser = (user: User) => ({
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.role,
    tenant: user.tenant
        ? {
              id: user.tenant.id,
              name: user.tenant.name,
              address: user.tenant.address,
          }
        : null,
});

export class AuthController {
    constructor(
        private readonly userService: UserService,
        private readonly logger: Logger,
        private readonly tokenService: Tokenservice,
        private readonly credentialService: CredentialService,
    ) {}

    /** Returns true when validation failed and a 400 response was sent. */
    private validationFailed(req: Request, res: Response): boolean {
        const result = validationResult(req);
        if (!result.isEmpty()) {
            res.status(400).json({
                errors: result.array(),
            });
            return true;
        }
        return false;
    }

    private cookieBaseOptions() {
        const secure = Config.NODE_ENV === "production";
        const sameSite: "none" | "strict" = secure ? "none" : "strict";
        return {
            domain: Config.MAIN_DOMAIN,
            sameSite,
            secure,
            httpOnly: true,
            path: "/",
        };
    }

    private setAuthCookies(
        res: Response,
        accessToken: string,
        refreshToken: string,
    ) {
        const base = this.cookieBaseOptions();

        res.cookie("accessToken", accessToken, {
            ...base,
            maxAge: 1000 * 60 * 60 * 24 * 1, // 1d
        });

        res.cookie("refreshToken", refreshToken, {
            ...base,
            maxAge: 1000 * 60 * 60 * 24 * 365, // 1y
        });
    }

    private clearAuthCookies(res: Response) {
        const base = this.cookieBaseOptions();
        res.clearCookie("accessToken", base);
        res.clearCookie("refreshToken", base);
    }

    private badCredentials(next: NextFunction) {
        next(createHttpError(400, "Email or password does not match"));
    }

    private async createSessionTokens(user: User) {
        const payload: JwtPayload = {
            sub: String(user.id),
            role: user.role,
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            tenant: user.tenant ? String(user.tenant?.id) : "",
        };

        const accessToken = this.tokenService.generateAccessToken(payload);

        const newRefreshToken =
            await this.tokenService.persistRefreshToken(user);

        const refreshToken = this.tokenService.generateRefreshToken({
            ...payload,
            id: String(newRefreshToken.id),
        });

        return { accessToken, refreshToken };
    }

    async register(
        req: RegisterUserRequest,
        res: Response,
        next: NextFunction,
    ) {
        if (this.validationFailed(req, res)) {
            return;
        }

        // Public self-registration always creates a customer without a tenant.
        // Tenant assignment is an admin-only operation via /users.
        const { firstName, lastName, email, password } = req.body;
        this.logger.debug("New request to register a user", {
            email,
        });
        try {
            const user = await this.userService.create({
                firstName,
                lastName,
                email,
                password,
                role: Roles.CUSTOMER,
                tenantId: undefined,
            });

            this.logger.info("User has been registered", { id: user.id });

            const { accessToken, refreshToken } =
                await this.createSessionTokens(user);
            this.setAuthCookies(res, accessToken, refreshToken);

            res.status(201).json(toSafeUser(user));
        } catch (error) {
            next(error);
            return;
        }
    }

    async login(req: RegisterUserRequest, res: Response, next: NextFunction) {
        if (this.validationFailed(req, res)) {
            return;
        }

        const { email, password } = req.body;

        this.logger.debug("New request to login a user", {
            email,
        });

        try {
            const user = await this.userService.findByEmailWithPassword(email);

            if (!user) {
                this.badCredentials(next);
                return;
            }

            const passwordMatch = await this.credentialService.comparePassword(
                password,
                user.password,
            );

            if (!passwordMatch) {
                this.badCredentials(next);
                return;
            }

            const { accessToken, refreshToken } =
                await this.createSessionTokens(user);
            this.setAuthCookies(res, accessToken, refreshToken);

            this.logger.info("User has been logged in", {
                id: user.id,
                email: user.email,
            });

            res.status(200).json({
                id: user.id,
            });
        } catch (error) {
            next(error);
            return;
        }
    }

    async self(req: AuthRequest, res: Response) {
        const userId = Number(req.auth?.sub);
        if (!Number.isSafeInteger(userId) || userId < 1) {
            res.json(null);
            return;
        }
        const user = await this.userService.findById(userId);
        res.json(user ? toSafeUser(user) : null);
    }

    async refresh(req: AuthRequest, res: Response, next: NextFunction) {
        try {
            const userId = Number(req.auth?.sub);
            const refreshTokenId = Number(req.auth?.id);
            if (
                !Number.isSafeInteger(userId) ||
                userId < 1 ||
                !Number.isSafeInteger(refreshTokenId) ||
                refreshTokenId < 1
            ) {
                next(createHttpError(401, "Invalid refresh token"));
                return;
            }

            const user = await this.userService.findById(userId);

            if (!user) {
                next(
                    createHttpError(400, "User with the token could not find"),
                );
                return;
            }

            // Rotate atomically from the client's perspective: invalidate the old
            // token before persisting a replacement so it cannot be reused.
            await this.tokenService.deleteRefreshToken(refreshTokenId);
            const { accessToken, refreshToken } =
                await this.createSessionTokens(user);

            this.setAuthCookies(res, accessToken, refreshToken);

            this.logger.info("User has been logged in", {
                id: user.id,
            });

            res.json({
                id: user.id,
            });
        } catch (err) {
            next(err);
            return;
        }
    }

    async logout(req: AuthRequest, res: Response, next: NextFunction) {
        try {
            const refreshTokenId = Number(req.auth?.id);
            if (!Number.isSafeInteger(refreshTokenId) || refreshTokenId < 1) {
                next(createHttpError(401, "Invalid refresh token"));
                return;
            }
            await this.tokenService.deleteRefreshToken(refreshTokenId);
            this.logger.info("Refresh token has been deleted", {
                id: req.auth.id,
            });
            this.logger.info("User has been logged out.", {
                id: req.auth.sub,
            });
            this.clearAuthCookies(res);

            res.json({});
        } catch (error) {
            next(error);
            return;
        }
    }
}
