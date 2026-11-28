const Booking = require("../models/booking");
const Listing = require("../models/listing");
const Razorpay = require("razorpay");
const crypto = require("crypto");

const getRazorpayInstance = () => {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;
  return new Razorpay({ key_id, key_secret });
};

module.exports.getBookedDates = async (req, res) => {
  const { id } = req.params;

  const bookings = await Booking.find({
    listing: id,
    status: "confirmed",
    checkOut: { $gte: new Date() },
  }).select("checkIn checkOut");

  const ranges = bookings.map((b) => ({
    from: b.checkIn.toISOString().split("T")[0],
    to: b.checkOut.toISOString().split("T")[0],
  }));

  res.json(ranges);
};

module.exports.createBooking = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { checkIn, checkOut } = req.body;

    console.log(
      "[BOOKING] checkIn:",
      checkIn,
      "checkOut:",
      checkOut,
      "listingId:",
      id,
    );

    if (!checkIn || !checkOut) {
      req.flash("error", "Please select check-in and check-out dates.");
      return res.redirect(`/listings/${id}`);
    }

    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);

    console.log(
      "[BOOKING] parsed checkIn:",
      checkInDate,
      "checkOut:",
      checkOutDate,
    );

    if (isNaN(checkInDate.getTime()) || isNaN(checkOutDate.getTime())) {
      req.flash("error", "Invalid dates selected. Please try again.");
      return res.redirect(`/listings/${id}`);
    }

    if (checkInDate >= checkOutDate) {
      req.flash("error", "Check-out must be after check-in.");
      return res.redirect(`/listings/${id}`);
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (checkInDate < today) {
      req.flash("error", "Check-in date cannot be in the past.");
      return res.redirect(`/listings/${id}`);
    }

    const overlap = await Booking.findOne({
      listing: id,
      status: "confirmed",
      checkIn: { $lt: checkOutDate },
      checkOut: { $gt: checkInDate },
    });

    if (overlap) {
      req.flash(
        "error",
        "Sorry! Those dates are already booked. Please choose different dates.",
      );

      return res.redirect(`/listings/${id}`);
    }

    const listing = await Listing.findById(id);

    if (!listing) {
      req.flash("error", "Listing not found.");
      return res.redirect("/listings");
    }

    const msPerDay = 24 * 60 * 60 * 1000;

    const nights = Math.round((checkOutDate - checkInDate) / msPerDay);

    const basePrice = nights * (listing.price || 0);
    const gstAmount = Math.round(basePrice * 0.18);
    const totalPrice = basePrice + gstAmount;

    console.log(
      "[BOOKING] nights:",
      nights,
      "basePrice:",
      basePrice,
      "GST:",
      gstAmount,
      "totalPrice:",
      totalPrice,
    );

    const booking = new Booking({
      listing: id,
      guest: req.user._id,
      checkIn: checkInDate,
      checkOut: checkOutDate,
      nights: nights,
      totalPrice: totalPrice,
    });

    await booking.save();

    console.log("[BOOKING] saved:", booking._id);

    req.flash(
      "success",
      `🎉 Booking confirmed! ${nights} night${
        nights > 1 ? "s" : ""
      } — Total: ₹${totalPrice.toLocaleString("en-IN")} (incl. 18% GST).`,
    );

    try {
      req.session.ownerNotification = {
        listingId: id,
        listingTitle: listing.title,
        guestName: req.user.username,
        checkIn,
        checkOut,
        nights,
        totalPrice,
      };
    } catch (sessionErr) {
      console.warn(
        "[BOOKING] Could not set owner notification:",
        sessionErr.message,
      );
    }

    res.redirect(`/listings/${id}`);
  } catch (err) {
    console.error("[BOOKING ERROR]", err);
    next(err);
  }
};

module.exports.cancelBooking = async (req, res) => {
  const { id, bookingId } = req.params;

  const booking = await Booking.findById(bookingId);

  if (!booking) {
    req.flash("error", "Booking not found.");
    return res.redirect(`/listings/${id}`);
  }

  const listing = await Listing.findById(id);

  const isGuest = booking.guest.equals(req.user._id);

  const isOwner = listing && listing.owner.equals(req.user._id);

  if (!isGuest && !isOwner) {
    req.flash("error", "You are not authorized to cancel this booking.");

    return res.redirect(`/listings/${id}`);
  }

  booking.status = "cancelled";

  await booking.save();

  req.flash("success", "Booking cancelled successfully.");

  res.redirect(req.get("referer") || `/listings/${id}`);
};

module.exports.ownerDashboard = async (req, res) => {
  const myListings = await Listing.find({
    owner: req.user._id,
  }).select("_id title image");

  const listingIds = myListings.map((listing) => listing._id);

  const bookings = await Booking.find({
    listing: { $in: listingIds },
  })
    .populate("listing", "title image price")
    .populate("guest", "username email")
    .sort({ checkIn: 1 });

  const now = new Date();

  const upcoming = bookings.filter(
    (booking) =>
      booking.status === "confirmed" && new Date(booking.checkOut) >= now,
  );

  const past = bookings.filter(
    (booking) =>
      booking.status === "cancelled" || new Date(booking.checkOut) < now,
  );

  res.render("bookings/dashboard.ejs", {
    upcoming,
    past,
  });
};

module.exports.myBookings = async (req, res) => {
  const bookings = await Booking.find({
    guest: req.user._id,
  })
    .populate("listing", "title image price location")
    .sort({ checkIn: 1 });

  const now = new Date();

  const upcoming = bookings.filter(
    (booking) =>
      booking.status === "confirmed" && new Date(booking.checkOut) >= now,
  );

  const past = bookings.filter(
    (booking) =>
      booking.status === "cancelled" || new Date(booking.checkOut) < now,
  );

  res.render("bookings/myBookings.ejs", {
    upcoming,
    past,
  });
};

module.exports.createPaymentOrder = async (req, res) => {
  const { id } = req.params;
  const { checkIn, checkOut } = req.body;

  if (!checkIn || !checkOut) {
    return res
      .status(400)
      .json({
        success: false,
        message: "Please select check-in and check-out dates.",
      });
  }

  const checkInDate = new Date(checkIn);
  const checkOutDate = new Date(checkOut);

  if (isNaN(checkInDate.getTime()) || isNaN(checkOutDate.getTime())) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid dates selected." });
  }

  if (checkInDate >= checkOutDate) {
    return res
      .status(400)
      .json({
        success: false,
        message: "Check-out date must be after check-in date.",
      });
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (checkInDate < today) {
    return res
      .status(400)
      .json({
        success: false,
        message: "Check-in date cannot be in the past.",
      });
  }

  // Check for overlapping confirmed bookings
  const overlap = await Booking.findOne({
    listing: id,
    status: "confirmed",
    checkIn: { $lt: checkOutDate },
    checkOut: { $gt: checkInDate },
  });

  if (overlap) {
    return res.status(400).json({
      success: false,
      message:
        "Sorry! Those dates are already booked. Please choose different dates.",
    });
  }

  const listing = await Listing.findById(id);
  if (!listing) {
    return res
      .status(404)
      .json({ success: false, message: "Listing not found." });
  }

  const msPerDay = 24 * 60 * 60 * 1000;
  const nights = Math.round((checkOutDate - checkInDate) / msPerDay);
  const basePrice = nights * (listing.price || 0);
  const gstAmount = Math.round(basePrice * 0.18);
  const totalPrice = basePrice + gstAmount;

  const amountInPaise = totalPrice * 100;
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret || keyId === "rzp_test_SampleKey123") {
    return res.status(400).json({
      success: false,
      message:
        "Razorpay API credentials missing or invalid in .env! Please set your actual RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in your .env file.",
    });
  }

  const razorpay = getRazorpayInstance();

  try {
    const orderOptions = {
      amount: amountInPaise,
      currency: "INR",
      receipt: `rec_${Date.now()}_${id.substring(0, 5)}`,
      notes: {
        listingId: id,
        userId: req.user._id.toString(),
        nights: nights.toString(),
      },
    };

    const order = await razorpay.orders.create(orderOptions);
    console.log("[RAZORPAY REAL ORDER CREATED]", order.id);

    return res.json({
      success: true,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: keyId,
      listingTitle: listing.title,
      totalPrice,
      nights,
      guestName: req.user.username,
      guestEmail: req.user.email || "guest@example.com",
    });
  } catch (err) {
    console.error("[RAZORPAY ORDER ERROR]", err);
    return res.status(500).json({
      success: false,
      message:
        "Razorpay Order Creation Failed: " +
        (err.error ? err.error.description : err.message),
    });
  }
};

module.exports.verifyPayment = async (req, res) => {
  const { id } = req.params;
  const {
    checkIn,
    checkOut,
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
  } = req.body;

  if (
    !checkIn ||
    !checkOut ||
    !razorpay_order_id ||
    !razorpay_payment_id ||
    !razorpay_signature
  ) {
    return res
      .status(400)
      .json({
        success: false,
        message: "Missing payment verification parameters.",
      });
  }

  const checkInDate = new Date(checkIn);
  const checkOutDate = new Date(checkOut);

  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) {
    return res
      .status(500)
      .json({
        success: false,
        message: "Razorpay secret key not configured on server.",
      });
  }

  const generated_signature = crypto
    .createHmac("sha256", secret)
    .update(razorpay_order_id + "|" + razorpay_payment_id)
    .digest("hex");

  if (generated_signature !== razorpay_signature) {
    console.error("[RAZORPAY SIGNATURE MISMATCH]", {
      generated_signature,
      razorpay_signature,
    });
    return res
      .status(400)
      .json({
        success: false,
        message: "Payment verification failed. Invalid Razorpay signature.",
      });
  }

  const listing = await Listing.findById(id);
  if (!listing) {
    return res
      .status(404)
      .json({ success: false, message: "Listing not found." });
  }

  const msPerDay = 24 * 60 * 60 * 1000;
  const nights = Math.round((checkOutDate - checkInDate) / msPerDay);
  const basePrice = nights * (listing.price || 0);
  const gstAmount = Math.round(basePrice * 0.18);
  const totalPrice = basePrice + gstAmount;

  const booking = new Booking({
    listing: id,
    guest: req.user._id,
    checkIn: checkInDate,
    checkOut: checkOutDate,
    nights: nights,
    totalPrice: totalPrice,
    paymentId: razorpay_payment_id,
    orderId: razorpay_order_id,
    paymentStatus: "paid",
    status: "confirmed",
  });

  await booking.save();
  console.log(
    "[BOOKING SAVED WITH REAL RAZORPAY PAYMENT]",
    booking._id,
    razorpay_payment_id,
  );

  try {
    req.session.ownerNotification = {
      listingId: id,
      listingTitle: listing.title,
      guestName: req.user.username,
      checkIn,
      checkOut,
      nights,
      totalPrice,
    };
  } catch (sessionErr) {
    console.warn(
      "[BOOKING] Could not set owner notification:",
      sessionErr.message,
    );
  }

  req.flash(
    "success",
    `🎉 Payment Successful & Booking Confirmed! ${nights} night${nights > 1 ? "s" : ""} — Total: ₹${totalPrice.toLocaleString("en-IN")} (incl. 18% GST). Payment ID: ${razorpay_payment_id}`,
  );

  return res.json({
    success: true,
    redirectUrl: `/listings/${id}`,
  });
};
