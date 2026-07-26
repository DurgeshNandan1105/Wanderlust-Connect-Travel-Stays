const PromoBanner = require("../models/promoBanner");

// List all banners (admin page)
module.exports.manageBanners = async (req, res) => {
  const banners = await PromoBanner.find({})
    .sort({ order: 1, createdAt: -1 })
    .populate("createdBy");
  res.render("promoBanners/manage.ejs", { banners });
};

// Render new banner form
module.exports.renderNewForm = (req, res) => {
  res.render("promoBanners/new.ejs");
};

// Create a new banner
module.exports.createBanner = async (req, res) => {
  const file = req.file;
  if (!file) {
    req.flash("error", "Banner image is required!");
    return res.redirect("/promo-banners/new");
  }

  const newBanner = new PromoBanner(req.body.banner);
  newBanner.image = { url: file.path, filename: file.filename };
  newBanner.createdBy = req.user._id;

  await newBanner.save();
  req.flash("success", "Promotional banner created!");
  res.redirect("/promo-banners");
};

// Toggle banner active/inactive
module.exports.toggleBanner = async (req, res) => {
  const { id } = req.params;
  const banner = await PromoBanner.findById(id);
  if (!banner) {
    req.flash("error", "Banner not found!");
    return res.redirect("/promo-banners");
  }
  banner.isActive = !banner.isActive;
  await banner.save();
  req.flash(
    "success",
    `Banner ${banner.isActive ? "activated" : "deactivated"}!`
  );
  res.redirect("/promo-banners");
};

// Delete a banner
module.exports.deleteBanner = async (req, res) => {
  const { id } = req.params;
  await PromoBanner.findByIdAndDelete(id);
  req.flash("success", "Banner deleted!");
  res.redirect("/promo-banners");
};
