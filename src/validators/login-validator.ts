import { checkSchema } from "express-validator";

export default checkSchema({
    email: {
        trim: true,
        errorMessage: "Email is required!",
        isString: true,
        notEmpty: true,
        isEmail: {
            errorMessage: "Email should be a valid email",
        },
        isLength: { options: { max: 255 } },
    },
    password: {
        errorMessage: "Password is required",
        isString: true,
        notEmpty: true,
        isLength: {
            options: {
                min: 9,
                max: 128,
            },
            errorMessage: "Password length should be at least 9 chars!",
        },
    },
});
