const Booking = require("../models/booking");
const Listing = require("../models/listing");
const Razorpay = require("razorpay");
const crypto = require("crypto");

const getRazorpayInstance = () => {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;
  return new Razorpay({ key_id, key_secret });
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

  if (
    !keyId ||
    !keySecret ||
    keyId === "rzp_test_SampleKey123" ||
    keyId.includes("SampleKey")
  ) {
    return res.status(400).json({
      success: false,
      message:
        "Razorpay Key Missing: Please paste your actual Razorpay Test Key ID (rzp_test_...) and Secret in your .env file! See dashboard.razorpay.com -> Account & Settings -> API Keys.",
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
    let errorDetails = err.error ? err.error.description : err.message;
    if (errorDetails.toLowerCase().includes("authentication failed")) {
      errorDetails =
        "Invalid Razorpay Keys in .env! The Key ID or Key Secret in your .env file was rejected by Razorpay. Please generate a new Test Key pair at https://dashboard.razorpay.com and update your .env file.";
    }
    return res.status(400).json({
      success: false,
      message: errorDetails,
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
