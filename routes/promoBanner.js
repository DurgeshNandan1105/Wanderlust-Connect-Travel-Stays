const express = require("express");
const router = express.Router();

const wrapAsync = require("../utils/wrapAsync.js");
const { isLoggedIn } = require("../middleware.js");
const promoBannerController = require("../controllers/promoBanners.js");

const multer = require("multer");
const { storage } = require("../cloudConfig.js");
const upload = multer({ storage });

router.get("/", isLoggedIn, wrapAsync(promoBannerController.manageBanners));

router.get("/new", isLoggedIn, promoBannerController.renderNewForm);

router.post(
  "/",
  isLoggedIn,
  upload.single("bannerImage"),
  wrapAsync(promoBannerController.createBanner),
);

router.put(
  "/:id/toggle",
  isLoggedIn,
  wrapAsync(promoBannerController.toggleBanner),
);

router.delete(
  "/:id",
  isLoggedIn,
  wrapAsync(promoBannerController.deleteBanner),
);

module.exports = router;
