const { Order, Cart, Product } = require('../models');
const { formatResponse } = require('../utils/responseFormatter');

const createOrder = async (req, res, next) => {
  try {
    const { shippingAddress } = req.body;

    if (!shippingAddress || !shippingAddress.street || !shippingAddress.city || 
        !shippingAddress.state || !shippingAddress.zipCode) {
      return res.status(400).json(
        formatResponse(false, 'Please provide complete shipping address')
      );
    }

    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');

    if (!cart || cart.items.length === 0) {
      return res.status(400).json(
        formatResponse(false, 'Cart is empty. Add items before placing an order.')
      );
    }

    for (const item of cart.items) {
      if (!item.product) {
        return res.status(400).json(
          formatResponse(false, 'Some products in your cart are no longer available')
        );
      }
      if (item.product.stock < item.quantity) {
        return res.status(400).json(
          formatResponse(false, `Insufficient stock for ${item.product.title}`)
        );
      }
    }

    const orderItems = cart.items.map(item => ({
      product: item.product._id,
      quantity: item.quantity,
      price: item.product.price
    }));

    const totalAmount = cart.items.reduce((total, item) => {
      return total + (item.product.price * item.quantity);
    }, 0);

    const order = await Order.create({
      user: req.user._id,
      items: orderItems,
      totalAmount,
      shippingAddress
    });

    for (const item of cart.items) {
      await Product.findByIdAndUpdate(
        item.product._id,
        { $inc: { stock: -item.quantity } }
      );
    }

    cart.items = [];
    cart.totalAmount = 0;
    await cart.save();

    await order.populate('items.product');

    res.status(201).json(
      formatResponse(true, 'Order placed successfully', { order })
    );
  } catch (error) {
    next(error);
  }
};

const getUserOrders = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;

    const orders = await Order.find({ user: req.user._id })
      .populate('items.product', 'title image price')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Order.countDocuments({ user: req.user._id });

    res.status(200).json(
      formatResponse(true, 'Orders retrieved successfully', {
        orders,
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

const getOrder = async (req, res, next) => {
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user._id
    }).populate('items.product', 'title image price');

    if (!order) {
      return res.status(404).json(
        formatResponse(false, 'Order not found')
      );
    }

    res.status(200).json(
      formatResponse(true, 'Order retrieved successfully', { order })
    );
  } catch (error) {
    next(error);
  }
};

const getAllOrders = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 10;
    const skip = (page - 1) * limit;
    const status = req.query.status;

    let query = {};
    if (status) {
      query.status = status;
    }

    const orders = await Order.find(query)
      .populate('user', 'name email')
      .populate('items.product', 'title image price')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Order.countDocuments(query);

    res.status(200).json(
      formatResponse(true, 'All orders retrieved successfully', {
        orders,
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

const updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;

    if (!status || !['pending', 'processing', 'shipped', 'delivered', 'cancelled'].includes(status)) {
      return res.status(400).json(
        formatResponse(false, 'Please provide a valid status')
      );
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json(
        formatResponse(false, 'Order not found')
      );
    }

    order.status = status;
    await order.save();

    await order.populate('items.product', 'title image price');
    await order.populate('user', 'name email');

    res.status(200).json(
      formatResponse(true, 'Order status updated successfully', { order })
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  getUserOrders,
  getOrder,
  getAllOrders,
  updateOrderStatus
};
