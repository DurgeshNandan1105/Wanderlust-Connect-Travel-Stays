const express = require("express");
const router = express.Router();

const wrapAsync = require("../utils/wrapAsync.js");
const { isLoggedIn, isOwner, isApprovedHost, isAdminOrOwner, validateListing } = require("../middleware.js");
const listingController = require("../controllers/listings.js");

const multer = require("multer");
const { storage } = require("../cloudConfig.js");
const upload = multer({ storage });

router
    .route("/")
    .get(wrapAsync(listingController.index))
    .post(
        isLoggedIn,
        isApprovedHost,
        upload.array("images", 5),
        validateListing,
        wrapAsync(listingController.createListing)
    );

router.get(
    "/new",
    isLoggedIn,
    isApprovedHost,
    listingController.renderNewForm
);

router
    .route("/:id")
    .get(
        wrapAsync(listingController.showListing)
    )
    .put(
        isLoggedIn,
        isAdminOrOwner,
        upload.array("images", 5),
        validateListing,
        wrapAsync(listingController.updateListing)
    )
    .delete(
        isLoggedIn,
        isAdminOrOwner,
        wrapAsync(listingController.destroyListing)
    );

router.get(
    "/:id/edit",
    isLoggedIn,
    isAdminOrOwner,
    wrapAsync(listingController.renderEditForm)
);

module.exports = router;