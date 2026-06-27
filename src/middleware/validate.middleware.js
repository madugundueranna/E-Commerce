import { validationResult } from 'express-validator';
import { sendError } from '../common/Responses.js';
import StatusCodes from '../common/StatusCodes.js';

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendError(res, {
      statusCode: StatusCodes.UNPROCESSABLE_ENTITY,
      message: 'Validation failed',
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
};

export default validate;
