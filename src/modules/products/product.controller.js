import crypto from 'crypto';
import Product from './product.model.js';
import Category from '../categories/category.model.js';
import Review from '../reviews/review.model.js';
import slugify from '../../utils/slugify.js';
import { getOffsetPagination, buildPaginationMeta } from '../../utils/pagination.js';
import { cacheRemember, cacheDel, cacheDeletePattern } from '../../services/cache.service.js';
import { CACHE_KEYS, CACHE_TTL, PRODUCT_STATUS } from '../../common/Constants.js';
import ApiError from '../../utils/ApiError.js';
import { sendSuccess } from '../../common/Responses.js';
import StatusCodes from '../../common/StatusCodes.js';
import cloudinary from '../../config/cloudinary.js';

const SORT_MAP = {
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  newest: { createdAt: -1 },
  rating: { avgRating: -1 },
  popularity: { ratingCount: -1 },
};

// Parse MongoDB-style sort strings like "-price", "price", "-avgRating"
const parseSort = (sort) => {
  if (!sort) return { createdAt: -1 };
  if (SORT_MAP[sort]) return SORT_MAP[sort];
  const field = sort.startsWith('-') ? sort.slice(1) : sort;
  const dir = sort.startsWith('-') ? -1 : 1;
  const allowed = ['price', 'avgRating', 'createdAt', 'soldCount', 'ratingCount'];
  if (!allowed.includes(field)) return { createdAt: -1 };
  return { [field]: dir };
};

const sanitizeProduct = (p) => {
  const { _id, __v, ...rest } = p;
  return rest;
};

export const listProducts = async (req, res, next) => {
  try {
    const { page, limit, skip } = getOffsetPagination(req.query);
    const { category, brand, minPrice, maxPrice, rating, inStock, tags, sort } = req.query;

    const filter = { isActive: true, status: PRODUCT_STATUS.PUBLISHED };
    if (category) {
      const cat = await Category.findOne({ categoryId: category });
      if (cat) {
        const subcats = await Category.find({ parent: cat._id }).select('_id');
        filter.category = { $in: [cat._id, ...subcats.map((c) => c._id)] };
      }
    }
    if (brand) filter.brand = new RegExp(brand, 'i');
    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined) filter.price.$gte = minPrice;
      if (maxPrice !== undefined) filter.price.$lte = maxPrice;
    }
    if (rating !== undefined) filter.avgRating = { $gte: rating };
    if (inStock) filter.stock = { $gt: 0 };
    if (tags) filter.tags = { $in: tags.split(',').map((t) => t.trim().toLowerCase()) };

    const sortOption = parseSort(sort);
    const cacheKey = CACHE_KEYS.PRODUCT_LIST(
      crypto.createHash('md5').update(JSON.stringify({ filter, sortOption, page, limit })).digest('hex')
    );

    const result = await cacheRemember(cacheKey, CACHE_TTL.PRODUCT_LIST, async () => {
      const [items, total] = await Promise.all([
        Product.find(filter).sort(sortOption).skip(skip).limit(limit).populate('category', 'name slug categoryId').lean(),
        Product.countDocuments(filter),
      ]);
      return { items: items.map(sanitizeProduct), pagination: buildPaginationMeta(total, page, limit) };
    });

    sendSuccess(res, { data: result });
  } catch (error) {
    next(error);
  }
};

export const searchProducts = async (req, res, next) => {
  try {
    const { q, sort, minPrice, maxPrice } = req.query;
    if (!q) throw new ApiError(StatusCodes.BAD_REQUEST, 'Search query required');
    const { page, limit, skip } = getOffsetPagination(req.query);

    const filter = { $text: { $search: q }, isActive: true, status: PRODUCT_STATUS.PUBLISHED };
    if (minPrice !== undefined || maxPrice !== undefined) {
      filter.price = {};
      if (minPrice !== undefined) filter.price.$gte = Number(minPrice);
      if (maxPrice !== undefined) filter.price.$lte = Number(maxPrice);
    }

    const sortOption = sort ? parseSort(sort) : { score: { $meta: 'textScore' } };
    const projection = sort ? {} : { score: { $meta: 'textScore' } };

    const [items, total] = await Promise.all([
      Product.find(filter, projection)
        .sort(sortOption)
        .skip(skip)
        .limit(limit)
        .populate('category', 'name slug categoryId')
        .lean(),
      Product.countDocuments(filter),
    ]);

    sendSuccess(res, { data: { items: items.map(sanitizeProduct), pagination: buildPaginationMeta(total, page, limit) } });
  } catch (error) {
    next(error);
  }
};

export const getFeaturedProducts = async (req, res, next) => {
  try {
    const products = await cacheRemember(CACHE_KEYS.PRODUCTS_FEATURED, CACHE_TTL.PRODUCTS_FEATURED, async () => {
      const items = await Product.find({ isFeatured: true, isActive: true, status: PRODUCT_STATUS.PUBLISHED })
        .limit(20)
        .populate('category', 'name slug categoryId')
        .lean();
      return items.map(sanitizeProduct);
    });
    sendSuccess(res, { data: { products } });
  } catch (error) {
    next(error);
  }
};

export const getProductBySlug = async (req, res, next) => {
  try {
    const product = await cacheRemember(
      CACHE_KEYS.PRODUCT_SLUG(req.params.slug),
      CACHE_TTL.PRODUCT_SLUG,
      async () => {
        const p = await Product.findOne({ slug: req.params.slug, isActive: true })
          .populate('category', 'name slug categoryId')
          .lean();
        if (!p) return null;
        const { _id, __v, ...rest } = p;
        return rest;
      }
    );
    if (!product) throw new ApiError(StatusCodes.NOT_FOUND, 'Product not found');
    sendSuccess(res, { data: { product } });
  } catch (error) {
    next(error);
  }
};

export const getProductById = async (req, res, next) => {
  try {
    const product = await Product.findOne({ productId: req.params.productId, isActive: true })
      .populate('category', 'name slug categoryId')
      .lean();
    if (!product) throw new ApiError(StatusCodes.NOT_FOUND, 'Product not found');
    const { _id, __v, ...rest } = product;
    sendSuccess(res, { data: { product: rest } });
  } catch (error) {
    next(error);
  }
};

export const getProductsByCategory = async (req, res, next) => {
  try {
    const { page, limit, skip } = getOffsetPagination(req.query);
    const { sort } = req.query;
    const cat = await Category.findOne({ categoryId: req.params.categoryId });
    if (!cat) throw new ApiError(StatusCodes.NOT_FOUND, 'Category not found');

    const subcats = await Category.find({ parent: cat._id }).select('_id');
    const catIds = [cat._id, ...subcats.map((c) => c._id)];
    const filter = { category: { $in: catIds }, isActive: true, status: PRODUCT_STATUS.PUBLISHED };
    const sortOption = parseSort(sort);

    const [items, total] = await Promise.all([
      Product.find(filter).sort(sortOption).skip(skip).limit(limit).populate('category', 'name slug categoryId').lean(),
      Product.countDocuments(filter),
    ]);

    sendSuccess(res, { data: { items: items.map(sanitizeProduct), pagination: buildPaginationMeta(total, page, limit) } });
  } catch (error) {
    next(error);
  }
};

export const createProduct = async (req, res, next) => {
  try {
    const body = req.body;
    const slug = slugify(body.name);
    const images = (req.files || []).map((f) => ({ url: f.path, publicId: f.filename }));

    const product = await Product.create({ ...body, slug, images, thumbnail: images[0]?.url });
    await cacheDeletePattern('products:list:*');
    const { _id, __v, ...rest } = product.toObject();
    sendSuccess(res, { statusCode: StatusCodes.CREATED, message: 'Product created', data: { product: rest } });
  } catch (error) {
    next(error);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    const { name, ...rest } = req.body;
    const updates = { ...rest };
    if (name) { updates.name = name; updates.slug = slugify(name); }

    const product = await Product.findOneAndUpdate({ productId: req.params.productId }, updates, { new: true, runValidators: true });
    if (!product) throw new ApiError(StatusCodes.NOT_FOUND, 'Product not found');
    await Promise.all([
      cacheDeletePattern('products:list:*'),
      cacheDel(CACHE_KEYS.PRODUCT_SLUG(product.slug), CACHE_KEYS.PRODUCTS_FEATURED),
    ]);
    const { _id, __v, ...data } = product.toObject();
    sendSuccess(res, { message: 'Product updated', data: { product: data } });
  } catch (error) {
    next(error);
  }
};

export const addProductImages = async (req, res, next) => {
  try {
    if (!req.files?.length) throw new ApiError(StatusCodes.BAD_REQUEST, 'At least one image is required');
    const images = req.files.map((f) => ({ url: f.path, publicId: f.filename }));
    const product = await Product.findOneAndUpdate(
      { productId: req.params.productId },
      { $push: { images: { $each: images } } },
      { new: true }
    );
    if (!product) throw new ApiError(StatusCodes.NOT_FOUND, 'Product not found');
    await cacheDel(CACHE_KEYS.PRODUCT_SLUG(product.slug));
    sendSuccess(res, { message: 'Images added', data: { images: product.images } });
  } catch (error) {
    next(error);
  }
};

export const deleteProductImage = async (req, res, next) => {
  try {
    const { publicId } = req.params;
    await cloudinary.uploader.destroy(publicId).catch(() => {});
    const product = await Product.findOneAndUpdate(
      { productId: req.params.productId },
      { $pull: { images: { publicId } } },
      { new: true }
    );
    if (!product) throw new ApiError(StatusCodes.NOT_FOUND, 'Product not found');
    await cacheDel(CACHE_KEYS.PRODUCT_SLUG(product.slug));
    sendSuccess(res, { message: 'Image removed', data: { images: product.images } });
  } catch (error) {
    next(error);
  }
};

export const setProductStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['draft', 'published'].includes(status)) {
      throw new ApiError(StatusCodes.BAD_REQUEST, 'Status must be draft or published');
    }
    const product = await Product.findOneAndUpdate({ productId: req.params.productId }, { status }, { new: true });
    if (!product) throw new ApiError(StatusCodes.NOT_FOUND, 'Product not found');
    await Promise.all([
      cacheDeletePattern('products:list:*'),
      cacheDel(CACHE_KEYS.PRODUCT_SLUG(product.slug), CACHE_KEYS.PRODUCTS_FEATURED),
    ]);
    sendSuccess(res, { message: `Product ${status}`, data: { status: product.status } });
  } catch (error) {
    next(error);
  }
};

export const autocomplete = async (req, res, next) => {
  try {
    const { q, limit = 10 } = req.query;
    if (!q || q.trim().length < 1) return sendSuccess(res, { data: { suggestions: [] } });

    const term = q.trim();
    const limitN = Math.min(Number(limit) || 10, 20);
    const rx = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

    const [products, categories, brandAgg, tagAgg] = await Promise.all([
      Product.find({ name: rx, isActive: true, status: PRODUCT_STATUS.PUBLISHED })
        .select('productId name slug brand price thumbnail')
        .limit(4)
        .lean(),
      Category.find({ name: rx, isActive: true, parent: null })
        .select('categoryId name slug image')
        .limit(3)
        .lean(),
      Product.aggregate([
        { $match: { isActive: true, status: PRODUCT_STATUS.PUBLISHED, brand: rx } },
        { $group: { _id: '$brand', count: { $sum: 1 } } },
        { $limit: 2 },
      ]),
      Product.aggregate([
        { $match: { isActive: true, status: PRODUCT_STATUS.PUBLISHED, tags: rx } },
        { $unwind: '$tags' },
        { $match: { tags: rx } },
        { $group: { _id: '$tags', count: { $sum: 1 } } },
        { $limit: 2 },
      ]),
    ]);

    const suggestions = [
      ...products.map((p) => ({
        type: 'product',
        id: p.productId,
        name: p.name,
        subtitle: [p.brand, p.price != null ? `₹${p.price.toLocaleString('en-IN')}` : null].filter(Boolean).join(' · '),
        slug: p.slug,
        image: p.thumbnail || null,
      })),
      ...categories.map((c) => ({
        type: 'category',
        id: c.categoryId,
        name: c.name,
        subtitle: 'Browse category',
        slug: c.slug,
        categoryId: c.categoryId,
        image: c.image || null,
      })),
      ...brandAgg.map((b) => ({
        type: 'brand',
        name: b._id,
        subtitle: `Brand · ${b.count} product${b.count !== 1 ? 's' : ''}`,
      })),
      ...tagAgg.map((t) => ({
        type: 'tag',
        name: t._id,
        subtitle: `Tag · ${t.count} product${t.count !== 1 ? 's' : ''}`,
      })),
    ].slice(0, limitN);

    sendSuccess(res, { data: { suggestions } });
  } catch (error) {
    next(error);
  }
};

export const getRelatedProducts = async (req, res, next) => {
  try {
    const product = await Product.findOne({ productId: req.params.productId });
    if (!product) throw new ApiError(StatusCodes.NOT_FOUND, 'Product not found');

    const related = await Product.find({
      category: product.category,
      _id: { $ne: product._id },
      isActive: true,
      status: PRODUCT_STATUS.PUBLISHED,
    })
      .sort({ avgRating: -1, ratingCount: -1 })
      .limit(10)
      .populate('category', 'name slug categoryId')
      .lean();

    sendSuccess(res, { data: { products: related.map(sanitizeProduct) } });
  } catch (error) {
    next(error);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findOneAndUpdate(
      { productId: req.params.productId },
      { isActive: false, status: 'draft' },
      { new: true }
    );
    if (!product) throw new ApiError(StatusCodes.NOT_FOUND, 'Product not found');
    await Promise.all([
      cacheDeletePattern('products:list:*'),
      cacheDel(CACHE_KEYS.PRODUCT_SLUG(product.slug), CACHE_KEYS.PRODUCTS_FEATURED),
    ]);
    sendSuccess(res, { message: 'Product deleted' });
  } catch (error) {
    next(error);
  }
};
