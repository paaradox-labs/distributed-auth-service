import { checkSchema } from "express-validator";

export default checkSchema({
    name: {
        trim: true,
        errorMessage: "Tenant name is required!",
        isString: true,
        notEmpty: true,
        isLength: { options: { max: 100 } },
    },
    address: {
        trim: true,
        errorMessage: "Tenant address is required!",
        isString: true,
        notEmpty: true,
        isLength: { options: { max: 255 } },
    },
});
