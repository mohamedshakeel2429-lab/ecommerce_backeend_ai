const admin = require('../config/firebase');
const { formatResponse } = require('../utils/responseFormatter');

const authMiddleware = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json(
        formatResponse(false, 'Access denied. No token provided.')
      );
    }

    try {
      const decodedToken = await admin.auth().verifyIdToken(token);
      
      req.user = {
        uid: decodedToken.uid,
        email: decodedToken.email,
        name: decodedToken.name || decodedToken.email,
      };
      
      next();
    } catch (firebaseError) {
      return res.status(401).json(
        formatResponse(false, 'Invalid token.')
      );
    }
  } catch (error) {
    next(error);
  }
};

module.exports = {
  authMiddleware
};
