import Category from './category.model.js';
import Product from '../products/product.model.js';
import slugify from '../../utils/slugify.js';
import { cacheRemember, cacheDel } from '../../services/cache.service.js';
import { CACHE_KEYS, CACHE_TTL } from '../../common/Constants.js';
import ApiError from '../../utils/ApiError.js';
import { sendSuccess } from '../../common/Responses.js';
import StatusCodes from '../../common/StatusCodes.js';

const buildTree = (categories, parentId = null) => {
  return categories
    .filter((c) => String(c.parent?._id || c.parent || null) === String(parentId))
    .map((c) => ({ ...c, children: buildTree(categories, c._id) }));
};

export const getCategoryTree = async (req, res, next) => {
  try {
    const tree = await cacheRemember(CACHE_KEYS.CATEGORIES_TREE, CACHE_TTL.CATEGORIES_TREE, async () => {
      const categories = await Category.find({ isActive: true }).lean();
      return buildTree(categories);
    });
    sendSuccess(res, { data: { categories: tree } });
  } catch (error) {
    next(error);
  }
};

export const getCategoryBySlug = async (req, res, next) => {
  try {
    const category = await Category.findOne({ slug: req.params.slug, isActive: true }).lean();
    if (!category) throw new ApiError(StatusCodes.NOT_FOUND, 'Category not found');
    const subcategories = await Category.find({ parent: category._id, isActive: true }).lean();
    sendSuccess(res, { data: { category: { ...category, _id: undefined }, subcategories } });
  } catch (error) {
    next(error);
  }
};

export const createCategory = async (req, res, next) => {
  try {
    const { name, description, parent } = req.body;
    const slug = slugify(name);
    const existing = await Category.findOne({ slug });
    if (existing) throw new ApiError(StatusCodes.CONFLICT, 'Category with this name already exists');

    const category = await Category.create({ name, slug, description, parent: parent || null });
    await cacheDel(CACHE_KEYS.CATEGORIES_TREE);
    const { _id, __v, ...rest } = category.toObject();
    sendSuccess(res, { statusCode: StatusCodes.CREATED, message: 'Category created', data: { category: rest } });
  } catch (error) {
    next(error);
  }
};

export const updateCategory = async (req, res, next) => {
  try {
    const { name, description, isActive } = req.body;
    const updates = {};
    if (name) { updates.name = name; updates.slug = slugify(name); }
    if (description !== undefined) updates.description = description;
    if (isActive !== undefined) updates.isActive = isActive;

    const category = await Category.findOneAndUpdate({ categoryId: req.params.categoryId }, updates, { new: true });
    if (!category) throw new ApiError(StatusCodes.NOT_FOUND, 'Category not found');
    await cacheDel(CACHE_KEYS.CATEGORIES_TREE);
    const { _id, __v, ...rest } = category.toObject();
    sendSuccess(res, { message: 'Category updated', data: { category: rest } });
  } catch (error) {
    next(error);
  }
};

export const deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findOne({ categoryId: req.params.categoryId });
    if (!category) throw new ApiError(StatusCodes.NOT_FOUND, 'Category not found');

    const productCount = await Product.countDocuments({ category: category._id });
    if (productCount > 0) {
      throw new ApiError(StatusCodes.BAD_REQUEST, `Cannot delete: ${productCount} products exist in this category`);
    }

    await category.deleteOne();
    await cacheDel(CACHE_KEYS.CATEGORIES_TREE);
    sendSuccess(res, { message: 'Category deleted' });
  } catch (error) {
    next(error);
  }
};
