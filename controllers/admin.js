const User = require("../models/user");
const Listing = require("../models/listing");
const Booking = require("../models/booking");
const Review = require("../models/review");
const HostApplication = require("../models/hostApplication");

// GET /admin/dashboard
module.exports.dashboard = async (req, res) => {
  const totalUsers = await User.countDocuments();
  const totalHosts = await User.countDocuments({ role: "host" });
  const totalGuests = await User.countDocuments({ role: "guest" });
  const bannedUsers = await User.countDocuments({ isBanned: true });

  const pendingApplications = await HostApplication.countDocuments({ status: "pending" });
  const pendingListings = await Listing.countDocuments({ approvalStatus: "pending" });
  const totalListings = await Listing.countDocuments({ approvalStatus: "approved" });

  const totalBookings = await Booking.countDocuments({ status: "confirmed" });
  const revenueAgg = await Booking.aggregate([
    { $match: { status: "confirmed" } },
    { $group: { _id: null, total: { $sum: "$totalPrice" } } },
  ]);
  const totalRevenue = revenueAgg.length > 0 ? revenueAgg[0].total : 0;

  const recentApplications = await HostApplication.find()
    .populate("applicant", "username email")
    .sort({ appliedAt: -1 })
    .limit(5);

  const recentListings = await Listing.find()
    .populate("owner", "username")
    .sort({ createdAt: -1 })
    .limit(5);

  res.render("admin/dashboard.ejs", {
    totalUsers,
    totalHosts,
    totalGuests,
    bannedUsers,
    pendingApplications,
    pendingListings,
    totalListings,
    totalBookings,
    totalRevenue,
    recentApplications,
    recentListings,
  });
};

// GET /admin/host-applications
module.exports.hostApplications = async (req, res) => {
  const { status } = req.query;
  let filter = {};
  if (status && status !== "all") {
    filter.status = status;
  }
  const applications = await HostApplication.find(filter)
    .populate("applicant", "username email phone createdAt")
    .sort({ appliedAt: -1 });

  res.render("admin/hostApplications.ejs", {
    applications,
    currentFilter: status || "all",
  });
};

// GET /admin/host-applications/:id
module.exports.hostApplicationDetail = async (req, res) => {
  const application = await HostApplication.findById(req.params.id)
    .populate("applicant", "username email phone createdAt role hostApplication isVerifiedHost")
    .populate("reviewedBy", "username");

  if (!application) {
    req.flash("error", "Application not found.");
    return res.redirect("/admin/host-applications");
  }

  res.render("admin/hostApplicationDetail.ejs", { application });
};

// POST /admin/host-applications/:id/approve
module.exports.approveApplication = async (req, res) => {
  const application = await HostApplication.findById(req.params.id);
  if (!application) {
    req.flash("error", "Application not found.");
    return res.redirect("/admin/host-applications");
  }

  application.status = "approved";
  application.reviewedBy = req.user._id;
  application.reviewedAt = new Date();
  application.adminNotes = req.body.adminNotes || "";
  await application.save();

  // Update the user
  const user = await User.findById(application.applicant);
  if (user) {
    user.role = "host";
    user.hostApplication.status = "approved";
    user.hostApplication.reviewedAt = new Date();
    user.hostApplication.reviewedBy = req.user._id;
    user.isVerifiedHost = true;
    user.hostSince = new Date();
    await user.save();
  }

  req.flash("success", `✅ Host application approved! ${user ? user.username : "User"} is now a verified host.`);
  res.redirect("/admin/host-applications");
};

// POST /admin/host-applications/:id/reject
module.exports.rejectApplication = async (req, res) => {
  const application = await HostApplication.findById(req.params.id);
  if (!application) {
    req.flash("error", "Application not found.");
    return res.redirect("/admin/host-applications");
  }

  application.status = "rejected";
  application.reviewedBy = req.user._id;
  application.reviewedAt = new Date();
  application.rejectionReason = req.body.rejectionReason || "Application did not meet requirements.";
  application.adminNotes = req.body.adminNotes || "";
  await application.save();

  // Update user
  const user = await User.findById(application.applicant);
  if (user) {
    user.hostApplication.status = "rejected";
    user.hostApplication.reviewedAt = new Date();
    user.hostApplication.reviewedBy = req.user._id;
    user.hostApplication.rejectionReason = application.rejectionReason;
    await user.save();
  }

  req.flash("success", `❌ Host application rejected.`);
  res.redirect("/admin/host-applications");
};

// GET /admin/listings
module.exports.manageListings = async (req, res) => {
  const { status } = req.query;
  let filter = {};
  if (status && status !== "all") {
    filter.approvalStatus = status;
  }
  const listings = await Listing.find(filter)
    .populate("owner", "username email isVerifiedHost")
    .sort({ createdAt: -1 });

  res.render("admin/listings.ejs", {
    listings,
    currentFilter: status || "all",
  });
};

// POST /admin/listings/:id/approve
module.exports.approveListing = async (req, res) => {
  const listing = await Listing.findById(req.params.id);
  if (!listing) {
    req.flash("error", "Listing not found.");
    return res.redirect("/admin/listings");
  }

  listing.approvalStatus = "approved";
  listing.approvalNote = req.body.approvalNote || "";
  await listing.save();

  // Increment host's approved listings count
  const owner = await User.findById(listing.owner);
  if (owner) {
    owner.approvedListingsCount = (owner.approvedListingsCount || 0) + 1;
    await owner.save();
  }

  req.flash("success", `✅ Listing "${listing.title}" approved!`);
  res.redirect("/admin/listings");
};

// POST /admin/listings/:id/reject
module.exports.rejectListing = async (req, res) => {
  const listing = await Listing.findById(req.params.id);
  if (!listing) {
    req.flash("error", "Listing not found.");
    return res.redirect("/admin/listings");
  }

  listing.approvalStatus = "rejected";
  listing.approvalNote = req.body.approvalNote || "Listing did not meet our standards.";
  await listing.save();

  req.flash("success", `❌ Listing "${listing.title}" rejected.`);
  res.redirect("/admin/listings");
};

// GET /admin/users
module.exports.manageUsers = async (req, res) => {
  const { role, search } = req.query;
  let filter = {};
  if (role && role !== "all") {
    filter.role = role;
  }
  if (search && search.trim() !== "") {
    filter.$or = [
      { username: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
    ];
  }
  const users = await User.find(filter).sort({ createdAt: -1 });

  res.render("admin/users.ejs", {
    users,
    currentRole: role || "all",
    searchQuery: search || "",
  });
};

// POST /admin/users/:id/ban
module.exports.banUser = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    req.flash("error", "User not found.");
    return res.redirect("/admin/users");
  }
  if (user.role === "admin") {
    req.flash("error", "Cannot ban an admin user.");
    return res.redirect("/admin/users");
  }
  user.isBanned = !user.isBanned;
  user.banReason = user.isBanned ? (req.body.banReason || "Violated platform policies.") : "";
  await user.save();

  req.flash("success", user.isBanned ? `🚫 User "${user.username}" banned.` : `✅ User "${user.username}" unbanned.`);
  res.redirect("/admin/users");
};

// POST /admin/users/:id/change-role
module.exports.changeRole = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    req.flash("error", "User not found.");
    return res.redirect("/admin/users");
  }
  const newRole = req.body.role;
  if (!["guest", "host", "admin"].includes(newRole)) {
    req.flash("error", "Invalid role.");
    return res.redirect("/admin/users");
  }
  user.role = newRole;
  if (newRole === "host") {
    user.hostApplication.status = "approved";
    user.isVerifiedHost = true;
    user.hostSince = user.hostSince || new Date();
  }
  if (newRole === "guest") {
    user.hostApplication.status = "none";
    user.isVerifiedHost = false;
  }
  await user.save();

  req.flash("success", `Role changed to "${newRole}" for "${user.username}".`);
  res.redirect("/admin/users");
};

// DELETE /admin/users/:id
module.exports.deleteUser = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    req.flash("error", "User not found.");
    return res.redirect("/admin/users");
  }
  if (user.role === "admin") {
    req.flash("error", "Cannot delete an admin account.");
    return res.redirect("/admin/users");
  }

  // Delete user's listings and their reviews
  const userListings = await Listing.find({ owner: user._id });
  for (const listing of userListings) {
    await Review.deleteMany({ _id: { $in: listing.reviews } });
  }
  await Listing.deleteMany({ owner: user._id });

  // Delete user's reviews on other listings
  const userReviews = await Review.find({ author: user._id });
  for (const review of userReviews) {
    await Listing.updateMany({}, { $pull: { reviews: review._id } });
  }
  await Review.deleteMany({ author: user._id });

  // Delete bookings
  await Booking.deleteMany({ guest: user._id });

  // Delete host applications
  await HostApplication.deleteMany({ applicant: user._id });

  // Delete user
  await User.findByIdAndDelete(user._id);

  req.flash("success", `User "${user.username}" and all related data deleted.`);
  res.redirect("/admin/users");
};
