import { checkSchema } from "express-validator";
import { Roles } from "../constants/index.js";

const allowedRoles: string[] = Object.values(Roles);

const parsePage = (value: unknown, fallback: number, max: number) => {
    if (value === undefined || value === null || value === "") return fallback;
    const raw = typeof value === "string" ? value : String(value);
    if (!/^\d+$/.test(raw)) return fallback;
    const parsed = Number(raw);
    if (!Number.isSafeInteger(parsed) || parsed < 1) return fallback;
    return Math.min(parsed, max);
};

export default checkSchema(
    {
        q: {
            optional: true,
            customSanitizer: {
                options: (value: unknown) => {
                    if (typeof value !== "string") return "";
                    return value.trim().slice(0, 100);
                },
            },
        },
        role: {
            optional: true,
            customSanitizer: {
                options: (value: unknown) => {
                    if (typeof value !== "string") return "";
                    const trimmed = value.trim();
                    return allowedRoles.includes(trimmed) ? trimmed : "";
                },
            },
        },

        currentPage: {
            customSanitizer: {
                options: (value) => parsePage(value, 1, 100000),
            },
        },
        perPage: {
            customSanitizer: {
                options: (value) => parsePage(value, 6, 100),
            },
        },
    },
    ["query"],
);
