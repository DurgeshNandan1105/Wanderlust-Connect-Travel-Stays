const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync");
const { isLoggedIn } = require("../middleware");
const testimonialCtrl = require("../controllers/testimonials");

router.get("/", wrapAsync(testimonialCtrl.index));

router.post("/", isLoggedIn, wrapAsync(testimonialCtrl.create));

router.delete("/:id", isLoggedIn, wrapAsync(testimonialCtrl.destroy));

module.exports = router;
