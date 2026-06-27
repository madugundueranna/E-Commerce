import ApiError from '../utils/ApiError.js';
import { sendError } from '../common/Responses.js';
import StatusCodes from '../common/StatusCodes.js';

const errorMiddleware = (err, req, res, next) => {
  if (err instanceof ApiError) {
    return sendError(res, {
      statusCode: err.statusCode,
      message: err.message,
      errors: err.errors.length ? err.errors : undefined,
    });
  }

  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return sendError(res, {
      statusCode: StatusCodes.UNPROCESSABLE_ENTITY,
      message: 'Validation failed',
      errors,
    });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return sendError(res, {
      statusCode: StatusCodes.CONFLICT,
      message: `${field} already exists`,
    });
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return sendError(res, {
      statusCode: StatusCodes.UNAUTHORIZED,
      message: 'Invalid or expired token',
    });
  }

  return sendError(res, {
    statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
    message: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
  });
};

export default errorMiddleware;
