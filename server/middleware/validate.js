// Runs a Zod schema against req.body. Bad input gets a 400 with the first problem.
export const validate = (schema) => (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
        return res.status(400).json({
            success: false,
            message: result.error.issues[0].message,
        });
    }
    // replace the body with the cleaned-up version (trimmed, lowercased, normalized URL)
    req.body = result.data;
    next();
};
