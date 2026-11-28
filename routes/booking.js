const express = require("express");
const router = express.Router({ mergeParams: true });
const wrapAsync = require("../utils/wrapAsync.js");
const { isLoggedIn } = require("../middleware.js");
const bookingController = require("../controllers/bookings.js");

router.get("/:id/booked-dates", wrapAsync(bookingController.getBookedDates));
router.post(
  "/:id/bookings",
  isLoggedIn,
  wrapAsync(bookingController.createBooking),
);

router.delete(
  "/:id/bookings/:bookingId",
  isLoggedIn,
  wrapAsync(bookingController.cancelBooking),
);

module.exports = router;
