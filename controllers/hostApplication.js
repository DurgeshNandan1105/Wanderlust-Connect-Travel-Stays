const HostApplication = require("../models/hostApplication");
const User = require("../models/user");

// GET /become-host
module.exports.renderApplicationForm = async (req, res) => {
  const user = req.user;

  // If already a host, redirect
  if (user.role === "host" || user.role === "admin") {
    req.flash("success", "You are already a host!");
    return res.redirect("/listings/new");
  }

  // If application is pending, show status page
  if (user.hostApplication && user.hostApplication.status === "pending") {
    return res.redirect("/become-host/status");
  }

  // Check for any existing application
  const existingApp = await HostApplication.findOne({
    applicant: user._id,
    status: { $in: ["pending", "under_review"] },
  });

  if (existingApp) {
    return res.redirect("/become-host/status");
  }

  res.render("host/apply.ejs");
};

// POST /become-host
module.exports.submitApplication = async (req, res) => {
  const user = req.user;

  if (user.role === "host" || user.role === "admin") {
    req.flash("success", "You are already a host!");
    return res.redirect("/listings/new");
  }

  // Check for existing pending application
  const existingApp = await HostApplication.findOne({
    applicant: user._id,
    status: { $in: ["pending", "under_review"] },
  });

  if (existingApp) {
    req.flash("error", "You already have a pending application.");
    return res.redirect("/become-host/status");
  }

  const files = req.files || {};

  // Validate required files
  if (!files.governmentId || files.governmentId.length === 0) {
    req.flash("error", "Government ID is required.");
    return res.redirect("/become-host");
  }
  if (!files.propertyProof || files.propertyProof.length === 0) {
    req.flash("error", "Property proof document is required.");
    return res.redirect("/become-host");
  }

  const idType = req.body.idType;
  if (!["aadhaar", "pan", "passport"].includes(idType)) {
    req.flash("error", "Please select a valid ID type.");
    return res.redirect("/become-host");
  }

  // Build application
  const applicationData = {
    applicant: user._id,
    idType: idType,
    governmentId: {
      url: files.governmentId[0].path,
      filename: files.governmentId[0].filename,
    },
    propertyProof: {
      url: files.propertyProof[0].path,
      filename: files.propertyProof[0].filename,
    },
  };

  if (files.selfieWithId && files.selfieWithId.length > 0) {
    applicationData.selfieWithId = {
      url: files.selfieWithId[0].path,
      filename: files.selfieWithId[0].filename,
    };
  }

  if (files.propertyPhotos && files.propertyPhotos.length > 0) {
    applicationData.propertyPhotos = files.propertyPhotos.map((f) => ({
      url: f.path,
      filename: f.filename,
    }));
  }

  const application = new HostApplication(applicationData);
  await application.save();

  // Update user's embedded status
  user.hostApplication.status = "pending";
  user.hostApplication.appliedAt = new Date();
  await user.save();

  req.flash("success", "🎉 Host application submitted! Our team will review it shortly.");
  res.redirect("/become-host/status");
};

// GET /become-host/status
module.exports.applicationStatus = async (req, res) => {
  const user = req.user;

  const application = await HostApplication.findOne({ applicant: user._id })
    .sort({ appliedAt: -1 })
    .populate("reviewedBy", "username");

  res.render("host/status.ejs", {
    application,
    userStatus: user.hostApplication ? user.hostApplication.status : "none",
  });
};
