// Reusable validation middleware
export const validate = (schema, source = 'body') => {
  return (req, res, next) => {

    // Get data from the selected request location
    const result = schema.safeParse(req[source])

    // Stop if validation fails
    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed.',
        errors: result.error.issues.map(issue => ({
          field: issue.path.join('.'),
          message: issue.message
        }))
      })
    }

    // Replace request data with validated data
    req[source] = result.data

    // Continue to the next middleware
    next()
  }
}