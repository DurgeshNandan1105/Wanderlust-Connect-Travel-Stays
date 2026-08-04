const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync");
const { isLoggedIn } = require("../middleware");
const testimonialCtrl = require("../controllers/testimonials");

// GET  /testimonials
router.get("/", wrapAsync(testimonialCtrl.index));

// POST /testimonials
router.post("/", isLoggedIn, wrapAsync(testimonialCtrl.create));

// DELETE /testimonials/:id
router.delete("/:id", isLoggedIn, wrapAsync(testimonialCtrl.destroy));

module.exports = router;
