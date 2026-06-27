import ApiError from '../utils/ApiError.js';
import StatusCodes from '../common/StatusCodes.js';
import { ROLES } from '../common/Constants.js';

const requireAdmin = (req, res, next) => {
  if (req.user?.role !== ROLES.ADMIN) {
    throw new ApiError(StatusCodes.FORBIDDEN, 'Admin access required');
  }
  next();
};

export default requireAdmin;
