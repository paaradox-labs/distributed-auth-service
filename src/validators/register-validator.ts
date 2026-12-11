import { checkSchema } from "express-validator";

const PASSWORD_MIN = 9;
const PASSWORD_MAX = 128;

export default checkSchema({
    firstName: {
        trim: true,
        errorMessage: "First Name is required",
        isString: true,
        notEmpty: true,
        isLength: { options: { max: 100 } },
    },
    lastName: {
        trim: true,
        errorMessage: "Last Name is required",
        isString: true,
        notEmpty: true,
        isLength: { options: { max: 100 } },
    },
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
                min: PASSWORD_MIN,
                max: PASSWORD_MAX,
            },
            errorMessage: `Password length should be at least ${PASSWORD_MIN} chars!`,
        },
    },
});
