const express = require('express');
const router = express.Router();
const { orderController } = require('../controllers');
const { authMiddleware } = require('../middleware');

router.use(authMiddleware);

router.post('/', orderController.createOrder);
router.get('/my-orders', orderController.getUserOrders);
router.get('/my-orders/:id', orderController.getOrder);

router.get('/admin/all', orderController.getAllOrders);
router.put('/admin/:id/status', orderController.updateOrderStatus);

module.exports = router;
