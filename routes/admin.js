const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync.js");
const { isLoggedIn, isAdmin } = require("../middleware.js");
const adminController = require("../controllers/admin.js");

router.get(
  "/dashboard",
  isLoggedIn,
  isAdmin,
  wrapAsync(adminController.dashboard),
);

router.get(
  "/host-applications",
  isLoggedIn,
  isAdmin,
  wrapAsync(adminController.hostApplications),
);
router.get(
  "/host-applications/:id",
  isLoggedIn,
  isAdmin,
  wrapAsync(adminController.hostApplicationDetail),
);
router.post(
  "/host-applications/:id/approve",
  isLoggedIn,
  isAdmin,
  wrapAsync(adminController.approveApplication),
);
router.post(
  "/host-applications/:id/reject",
  isLoggedIn,
  isAdmin,
  wrapAsync(adminController.rejectApplication),
);

router.get(
  "/listings",
  isLoggedIn,
  isAdmin,
  wrapAsync(adminController.manageListings),
);
router.post(
  "/listings/:id/approve",
  isLoggedIn,
  isAdmin,
  wrapAsync(adminController.approveListing),
);
router.post(
  "/listings/:id/reject",
  isLoggedIn,
  isAdmin,
  wrapAsync(adminController.rejectListing),
);

router.get(
  "/users",
  isLoggedIn,
  isAdmin,
  wrapAsync(adminController.manageUsers),
);
router.post(
  "/users/:id/ban",
  isLoggedIn,
  isAdmin,
  wrapAsync(adminController.banUser),
);
router.post(
  "/users/:id/change-role",
  isLoggedIn,
  isAdmin,
  wrapAsync(adminController.changeRole),
);
router.delete(
  "/users/:id",
  isLoggedIn,
  isAdmin,
  wrapAsync(adminController.deleteUser),
);

module.exports = router;
