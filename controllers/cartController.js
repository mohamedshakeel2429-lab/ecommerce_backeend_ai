const { Cart, Product } = require('../models');
const { formatResponse } = require('../utils/responseFormatter');

const getCart = async (req, res, next) => {
  try {
    let cart = await Cart.findOne({ user: req.user._id }).populate('items.product');

    if (!cart) {
      cart = await Cart.create({
        user: req.user._id,
        items: [],
        totalAmount: 0
      });
    }

    await cart.calculateTotal();
    await cart.save();

    res.status(200).json(
      formatResponse(true, 'Cart retrieved successfully', { cart })
    );
  } catch (error) {
    next(error);
  }
};

const addToCart = async (req, res, next) => {
  try {
    const { productId, quantity = 1 } = req.body;

    if (!productId) {
      return res.status(400).json(
        formatResponse(false, 'Please provide productId')
      );
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json(
        formatResponse(false, 'Product not found')
      );
    }

    if (product.stock < quantity) {
      return res.status(400).json(
        formatResponse(false, 'Insufficient stock available')
      );
    }

    let cart = await Cart.findOne({ user: req.user._id });

    if (!cart) {
      cart = new Cart({
        user: req.user._id,
        items: [],
        totalAmount: 0
      });
    }

    const itemIndex = cart.items.findIndex(
      item => item.product.toString() === productId
    );

    if (itemIndex > -1) {
      cart.items[itemIndex].quantity += quantity;
    } else {
      cart.items.push({
        product: productId,
        quantity
      });
    }

    await cart.calculateTotal();
    await cart.save();
    await cart.populate('items.product');

    res.status(200).json(
      formatResponse(true, 'Item added to cart successfully', { cart })
    );
  } catch (error) {
    next(error);
  }
};

const removeFromCart = async (req, res, next) => {
  try {
    const { productId } = req.params;

    let cart = await Cart.findOne({ user: req.user._id });

    if (!cart) {
      return res.status(404).json(
        formatResponse(false, 'Cart not found')
      );
    }

    const itemIndex = cart.items.findIndex(
      item => item.product.toString() === productId
    );

    if (itemIndex === -1) {
      return res.status(404).json(
        formatResponse(false, 'Item not found in cart')
      );
    }

    cart.items.splice(itemIndex, 1);

    await cart.calculateTotal();
    await cart.save();
    await cart.populate('items.product');

    res.status(200).json(
      formatResponse(true, 'Item removed from cart successfully', { cart })
    );
  } catch (error) {
    next(error);
  }
};

const updateCartItemQuantity = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const { quantity } = req.body;

    if (!quantity || quantity < 1) {
      return res.status(400).json(
        formatResponse(false, 'Please provide a valid quantity')
      );
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json(
        formatResponse(false, 'Product not found')
      );
    }

    if (product.stock < quantity) {
      return res.status(400).json(
        formatResponse(false, 'Insufficient stock available')
      );
    }

    let cart = await Cart.findOne({ user: req.user._id });

    if (!cart) {
      return res.status(404).json(
        formatResponse(false, 'Cart not found')
      );
    }

    const itemIndex = cart.items.findIndex(
      item => item.product.toString() === productId
    );

    if (itemIndex === -1) {
      return res.status(404).json(
        formatResponse(false, 'Item not found in cart')
      );
    }

    cart.items[itemIndex].quantity = quantity;

    await cart.calculateTotal();
    await cart.save();
    await cart.populate('items.product');

    res.status(200).json(
      formatResponse(true, 'Cart item quantity updated successfully', { cart })
    );
  } catch (error) {
    next(error);
  }
};

const clearCart = async (req, res, next) => {
  try {
    let cart = await Cart.findOne({ user: req.user._id });

    if (!cart) {
      return res.status(404).json(
        formatResponse(false, 'Cart not found')
      );
    }

    cart.items = [];
    cart.totalAmount = 0;
    await cart.save();

    res.status(200).json(
      formatResponse(true, 'Cart cleared successfully', { cart })
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCart,
  addToCart,
  removeFromCart,
  updateCartItemQuantity,
  clearCart
};
