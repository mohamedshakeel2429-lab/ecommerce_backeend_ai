const { Product } = require('../models');
const { formatResponse } = require('../utils/responseFormatter');

const createProduct = async (req, res, next) => {
  try {
    const { title, description, price, stock, category, image } = req.body;

    if (!title || !description || !price || !category || !image) {
      return res.status(400).json(
        formatResponse(false, 'Please provide all required fields: title, description, price, category, image')
      );
    }

    const product = await Product.create({
      title,
      description,
      price,
      stock: stock || 0,
      category,
      image
    });

    res.status(201).json(
      formatResponse(true, 'Product created successfully', { product })
    );
  } catch (error) {
    next(error);
  }
};

const getAllProducts = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;
    const search = req.query.search || '';
    const category = req.query.category || '';

    let query = {};

    if (search) {
      query.$text = { $search: search };
    }

    if (category) {
      query.category = category.toLowerCase();
    }

    const products = await Product.find(query)
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    const total = await Product.countDocuments(query);

    res.status(200).json(
      formatResponse(true, 'Products retrieved successfully', {
        products,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      })
    );
  } catch (error) {
    next(error);
  }
};

const getProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json(
        formatResponse(false, 'Product not found')
      );
    }

    res.status(200).json(
      formatResponse(true, 'Product retrieved successfully', { product })
    );
  } catch (error) {
    next(error);
  }
};

const updateProduct = async (req, res, next) => {
  try {
    const { title, description, price, stock, category, image } = req.body;

    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json(
        formatResponse(false, 'Product not found')
      );
    }

    if (title) product.title = title;
    if (description) product.description = description;
    if (price !== undefined) product.price = price;
    if (stock !== undefined) product.stock = stock;
    if (category) product.category = category.toLowerCase();
    if (image) product.image = image;

    await product.save();

    res.status(200).json(
      formatResponse(true, 'Product updated successfully', { product })
    );
  } catch (error) {
    next(error);
  }
};

const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json(
        formatResponse(false, 'Product not found')
      );
    }

    await Product.deleteOne({ _id: req.params.id });

    res.status(200).json(
      formatResponse(true, 'Product deleted successfully')
    );
  } catch (error) {
    next(error);
  }
};

const searchProducts = async (req, res, next) => {
  try {
    const { q } = req.query;
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    if (!q) {
      return res.status(400).json(
        formatResponse(false, 'Please provide a search query')
      );
    }

    const products = await Product.find(
      { $text: { $search: q } },
      { score: { $meta: 'textScore' } }
    )
      .sort({ score: { $meta: 'textScore' } })
      .skip(skip)
      .limit(limit);

    const total = await Product.countDocuments({ $text: { $search: q } });

    res.status(200).json(
      formatResponse(true, 'Search results retrieved successfully', {
        products,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      })
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createProduct,
  getAllProducts,
  getProduct,
  updateProduct,
  deleteProduct,
  searchProducts
};
