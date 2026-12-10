import type { NextFunction, Request, RequestHandler, Response } from "express";
import createHttpError from "http-errors";

interface RateLimitOptions {
    name: string;
    windowMs: number;
    max: number;
    message?: string;
}

interface Bucket {
    count: number;
    resetAt: number;
}

const buckets = new Map<string, Bucket>();
let lastCleanup = Date.now();

const cleanup = (now: number) => {
    if (now - lastCleanup < 60_000) return;
    lastCleanup = now;
    for (const [key, bucket] of buckets) {
        if (bucket.resetAt <= now) {
            buckets.delete(key);
        }
    }
};

export const rateLimit = ({
    name,
    windowMs,
    max,
    message = "Too many requests, please try again later.",
}: RateLimitOptions): RequestHandler => {
    return (req: Request, res: Response, next: NextFunction) => {
        const now = Date.now();
        cleanup(now);

        const key = `${name}:${req.ip || req.socket.remoteAddress || "unknown"}`;
        let bucket = buckets.get(key);
        if (!bucket || bucket.resetAt <= now) {
            bucket = { count: 0, resetAt: now + windowMs };
            buckets.set(key, bucket);
        }

        bucket.count += 1;
        const remaining = Math.max(0, max - bucket.count);
        res.setHeader("RateLimit-Limit", String(max));
        res.setHeader("RateLimit-Remaining", String(remaining));
        res.setHeader(
            "RateLimit-Reset",
            String(Math.ceil(bucket.resetAt / 1000)),
        );

        if (bucket.count > max) {
            res.setHeader("Retry-After", String(Math.ceil(windowMs / 1000)));
            next(createHttpError(429, message));
            return;
        }

        next();
    };
};

export const resetRateLimits = () => {
    buckets.clear();
    lastCleanup = Date.now();
};
