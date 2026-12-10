import "reflect-metadata";

import express, {
    type Express,
    type NextFunction,
    type Request,
    type Response,
} from "express";
import fs from "node:fs";
import path from "node:path";

import authRouter from "./routes/auth.js";
import tenantRouter from "./routes/tenant.js";
import cookieParser from "cookie-parser";
import userRouter from "./routes/user.js";
import { Config } from "./config/index.js";
import { globalErrorHandler } from "./middlewares/globalErrorHandler.js";
import cors from "cors";

const app: Express = express();
const ALLOWED_DOMAINS = [Config.CLIENT_UI_DOMAIN, Config.ADMIN_UI_DOMAIN];

app.set("trust proxy", 1);
app.use(
    cors({
        origin: ALLOWED_DOMAINS as string[],
        credentials: true,
    }),
);
app.disable("x-powered-by");
app.use(cookieParser());
app.use(express.json({ limit: "100kb" }));

// Serve only the public JWKS document instead of exposing a static file tree.
app.get(
    "/.well-known/jwks.json",
    (req: Request, res: Response, next: NextFunction) => {
        const jwksPath = path.join(
            process.cwd(),
            "public",
            ".well-known",
            "jwks.json",
        );
        fs.readFile(jwksPath, (err, data) => {
            if (err) {
                res.status(404).json({ message: "JWKS not found" });
                return;
            }
            try {
                JSON.parse(data.toString("utf8"));
            } catch {
                next(new Error("Invalid JWKS document"));
                return;
            }
            res.setHeader("Cache-Control", "public, max-age=300");
            res.type("application/json").send(data);
        });
    },
);

app.get("/", async (req, res) => {
    res.status(200).send("Welcome to Authentication Page from K8s");
});

app.use("/auth", authRouter);
app.use("/tenants", tenantRouter);
app.use("/users", userRouter);

//global error handler
app.use(globalErrorHandler);

export default app;
