export const lookupProduct = {
  $lookup: {
    from: 'products',
    localField: 'product',
    foreignField: '_id',
    as: 'product',
  },
};

export const unwindProduct = { $unwind: '$product' };

export const lookupCategory = {
  $lookup: {
    from: 'categories',
    localField: 'category',
    foreignField: '_id',
    as: 'category',
  },
};

export const unwindCategory = { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } };

export const lookupUser = {
  $lookup: {
    from: 'users',
    localField: 'user',
    foreignField: '_id',
    as: 'user',
  },
};

export const unwindUser = { $unwind: '$user' };

export const projectPublicUser = {
  $project: {
    'user.password': 0,
    'user.otp': 0,
    'user.refreshTokens': 0,
    'user._id': 0,
  },
};

export const hideSensitiveFields = {
  $project: {
    _id: 0,
    __v: 0,
    password: 0,
    otp: 0,
    refreshTokens: 0,
  },
};

export const sortByCreatedAtDesc = { $sort: { createdAt: -1 } };

export const buildPaginationStages = (page, limit) => [
  { $skip: (page - 1) * limit },
  { $limit: limit },
];
