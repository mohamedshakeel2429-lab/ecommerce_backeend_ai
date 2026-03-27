const { User } = require('../models');
const generateToken = require('../utils/generateToken');
const { formatResponse } = require('../utils/responseFormatter');

const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json(
        formatResponse(false, 'Please provide name, email, and password')
      );
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return res.status(400).json(
        formatResponse(false, 'User already exists with this email')
      );
    }

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password
    });

    const token = generateToken(user._id);

    res.status(201).json(
      formatResponse(true, 'User registered successfully', {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role
        },
        token
      })
    );
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json(
        formatResponse(false, 'Please provide email and password')
      );
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    if (!user) {
      return res.status(401).json(
        formatResponse(false, 'Invalid credentials')
      );
    }

    const isPasswordMatch = await user.comparePassword(password);

    if (!isPasswordMatch) {
      return res.status(401).json(
        formatResponse(false, 'Invalid credentials')
      );
    }

    const token = generateToken(user._id);

    res.status(200).json(
      formatResponse(true, 'Login successful', {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role
        },
        token
      })
    );
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    res.status(200).json(
      formatResponse(true, 'User profile retrieved successfully', {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt
        }
      })
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getMe
};
