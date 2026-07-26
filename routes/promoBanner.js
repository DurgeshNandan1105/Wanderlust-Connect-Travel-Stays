const express = require("express");
const router = express.Router();

const wrapAsync = require("../utils/wrapAsync.js");
const { isLoggedIn } = require("../middleware.js");
const promoBannerController = require("../controllers/promoBanners.js");

const multer = require("multer");
const { storage } = require("../cloudConfig.js");
const upload = multer({ storage });

// List all banners (admin management page)
router.get("/", isLoggedIn, wrapAsync(promoBannerController.manageBanners));

// Render new banner form
router.get("/new", isLoggedIn, promoBannerController.renderNewForm);

// Create a new banner
router.post(
  "/",
  isLoggedIn,
  upload.single("bannerImage"),
  wrapAsync(promoBannerController.createBanner)
);

// Toggle banner active/inactive
router.put(
  "/:id/toggle",
  isLoggedIn,
  wrapAsync(promoBannerController.toggleBanner)
);

// Delete a banner
router.delete(
  "/:id",
  isLoggedIn,
  wrapAsync(promoBannerController.deleteBanner)
);

module.exports = router;
