const express = require("express");
const router  = express.Router({ mergeParams: true });
const wrapAsync = require("../utils/wrapAsync.js");
const { isLoggedIn } = require("../middleware.js");
const paymentController = require("../controllers/payment.js");

// POST /listings/:id/payment/create-order
router.post("/:id/payment/create-order", isLoggedIn, wrapAsync(paymentController.createPaymentOrder));

// POST /listings/:id/payment/verify
router.post("/:id/payment/verify", isLoggedIn, wrapAsync(paymentController.verifyPayment));

module.exports = router;
