const Booking = require("../models/booking");
const Listing = require("../models/listing");

// GET /listings/:id/booked-dates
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


// POST /listings/:id/bookings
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
      id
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
      checkOutDate
    );

    if (
      isNaN(checkInDate.getTime()) ||
      isNaN(checkOutDate.getTime())
    ) {
      req.flash("error", "Invalid dates selected. Please try again.");
      return res.redirect(`/listings/${id}`);
    }

    if (checkInDate >= checkOutDate) {
      req.flash("error", "Check-out must be after check-in.");
      return res.redirect(`/listings/${id}`);
    }

    // Check-in cannot be in the past
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (checkInDate < today) {
      req.flash("error", "Check-in date cannot be in the past.");
      return res.redirect(`/listings/${id}`);
    }

    // Check for overlapping confirmed bookings
    const overlap = await Booking.findOne({
      listing: id,
      status: "confirmed",
      checkIn: { $lt: checkOutDate },
      checkOut: { $gt: checkInDate },
    });

    if (overlap) {
      req.flash(
        "error",
        "Sorry! Those dates are already booked. Please choose different dates."
      );

      return res.redirect(`/listings/${id}`);
    }

    // Get listing
    const listing = await Listing.findById(id);

    if (!listing) {
      req.flash("error", "Listing not found.");
      return res.redirect("/listings");
    }

    // Calculate nights and total price (including 18% GST)
    const msPerDay = 24 * 60 * 60 * 1000;

    const nights = Math.round(
      (checkOutDate - checkInDate) / msPerDay
    );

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
      totalPrice
    );

    // Create booking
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

    // Flash notification for guest
    req.flash(
      "success",
      `🎉 Booking confirmed! ${nights} night${
        nights > 1 ? "s" : ""
      } — Total: ₹${totalPrice.toLocaleString("en-IN")} (incl. 18% GST).`
    );

    // Notify owner on their next page load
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
        sessionErr.message
      );
    }

    res.redirect(`/listings/${id}`);
  } catch (err) {
    console.error("[BOOKING ERROR]", err);
    next(err);
  }
};


// DELETE /listings/:id/bookings/:bookingId
module.exports.cancelBooking = async (req, res) => {
  const { id, bookingId } = req.params;

  const booking = await Booking.findById(bookingId);

  if (!booking) {
    req.flash("error", "Booking not found.");
    return res.redirect(`/listings/${id}`);
  }

  // Find listing
  const listing = await Listing.findById(id);

  // Check whether user is guest
  const isGuest = booking.guest.equals(req.user._id);

  // Check whether user is listing owner
  const isOwner =
    listing && listing.owner.equals(req.user._id);

  if (!isGuest && !isOwner) {
    req.flash(
      "error",
      "You are not authorized to cancel this booking."
    );

    return res.redirect(`/listings/${id}`);
  }

  // Change status to cancelled
  booking.status = "cancelled";

  await booking.save();

  req.flash("success", "Booking cancelled successfully.");

  res.redirect(
    req.get("referer") || `/listings/${id}`
  );
};


// GET /bookings
// Owner dashboard — all bookings for listings I own
module.exports.ownerDashboard = async (req, res) => {

  // Find all listings owned by current user
  const myListings = await Listing.find({
    owner: req.user._id,
  }).select("_id title image");

  const listingIds = myListings.map(
    (listing) => listing._id
  );

  // Find all bookings for those listings
  const bookings = await Booking.find({
    listing: { $in: listingIds },
  })
    .populate("listing", "title image price")
    .populate("guest", "username email")
    .sort({ checkIn: 1 });

  // Split bookings into upcoming and past/cancelled
  const now = new Date();

  const upcoming = bookings.filter(
    (booking) =>
      booking.status === "confirmed" &&
      new Date(booking.checkOut) >= now
  );

  const past = bookings.filter(
    (booking) =>
      booking.status === "cancelled" ||
      new Date(booking.checkOut) < now
  );

  res.render("bookings/dashboard.ejs", {
    upcoming,
    past,
  });
};


// GET /my-bookings
// Guest dashboard — bookings made by current user
module.exports.myBookings = async (req, res) => {

  const bookings = await Booking.find({
    guest: req.user._id,
  })
    .populate("listing", "title image price location")
    .sort({ checkIn: 1 });

  const now = new Date();

  const upcoming = bookings.filter(
    (booking) =>
      booking.status === "confirmed" &&
      new Date(booking.checkOut) >= now
  );

  const past = bookings.filter(
    (booking) =>
      booking.status === "cancelled" ||
      new Date(booking.checkOut) < now
  );

  res.render("bookings/myBookings.ejs", {
    upcoming,
    past,
  });
};