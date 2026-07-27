const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync.js");
const { isLoggedIn } = require("../middleware.js");
const hostAppController = require("../controllers/hostApplication.js");

const multer = require("multer");
const { storage } = require("../cloudConfig.js");
const upload = multer({ storage });

// Multi-field upload for host application documents
const applicationUpload = upload.fields([
  { name: "governmentId", maxCount: 1 },
  { name: "selfieWithId", maxCount: 1 },
  { name: "propertyProof", maxCount: 1 },
  { name: "propertyPhotos", maxCount: 5 },
]);

router.get("/become-host", isLoggedIn, wrapAsync(hostAppController.renderApplicationForm));
router.post("/become-host", isLoggedIn, applicationUpload, wrapAsync(hostAppController.submitApplication));
router.get("/become-host/status", isLoggedIn, wrapAsync(hostAppController.applicationStatus));

module.exports = router;
