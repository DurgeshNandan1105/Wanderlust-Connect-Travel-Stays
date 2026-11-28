const express = require("express");
const router = express.Router({ mergeParams: true });
const wrapAsync = require("../utils/wrapAsync.js");
const { isLoggedIn } = require("../middleware.js");
const paymentController = require("../controllers/payment.js");

router.post(
  "/:id/payment/create-order",
  isLoggedIn,
  wrapAsync(paymentController.createPaymentOrder),
);

router.post(
  "/:id/payment/verify",
  isLoggedIn,
  wrapAsync(paymentController.verifyPayment),
);

module.exports = router;
