import { checkSchema } from "express-validator";
import type { UpdateUserRequest } from "../types/index.js";
import { Roles } from "../constants/index.js";

const allowedRoles = Object.values(Roles);

export default checkSchema({
    firstName: {
        trim: true,
        isString: true,
        notEmpty: true,
        errorMessage: "First Name is required!",
        isLength: { options: { max: 100 } },
    },
    lastName: {
        trim: true,
        isString: true,
        notEmpty: true,
        errorMessage: "Last Name is required!",
        isLength: { options: { max: 100 } },
    },
    role: {
        trim: true,
        isString: true,
        notEmpty: true,
        errorMessage: "Role is required!",
        isIn: {
            options: [allowedRoles],
            errorMessage: `Role must be one of: ${allowedRoles.join(", ")}`,
        },
    },
    email: {
        isEmail: {
            errorMessage: "Invalid email!",
        },
        trim: true,
        isString: true,
        notEmpty: true,
        errorMessage: "Email is required!",
        isLength: { options: { max: 255 } },
    },
    tenantId: {
        errorMessage: "Tenant ID is required",
        custom: {
            options: (value, { req }) => {
                const role = (req as UpdateUserRequest).body.role;
                if (role === Roles.ADMIN) {
                    return true;
                }
                if (value === undefined || value === null || value === "") {
                    throw new Error("Tenant ID is required");
                }
                const num = Number(value);
                if (!Number.isInteger(num) || num < 1) {
                    throw new Error("Tenant ID must be a positive integer");
                }
                return true;
            },
        },
        customSanitizer: {
            options: (value, { req }) => {
                if ((req as UpdateUserRequest).body.role === Roles.ADMIN) {
                    return undefined;
                }
                const num = Number(value);
                return Number.isNaN(num) ? undefined : num;
            },
        },
    },
});
