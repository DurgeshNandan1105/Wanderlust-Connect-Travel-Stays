   const Listing = require("./models/listing");
    const Review = require("./models/review");
   const ExpressError = require("./utils/ExpressError.js");
   const { listingSchema, reviewSchema } = require("./schema.js");

   module.exports.isLoggedIn = (req,res,next) => {
   if(!req.isAuthenticated()){
      req.session.redirectUrl = req.originalUrl;
        req.flash("error","you must be logged in to create listing!");
       return res.redirect("/login");
    }
    next();
   };

   module.exports.saveRedirectUrl = (req, res, next) => {
      if(req.session.redirectUrl) {
         res.locals.redirectUrl = req.session.redirectUrl;
      }
      next();
   };

   module.exports.isOwner = async(req,res,next) => {
      let { id } = req.params;
   let listing = await Listing.findById(id);
   if(!listing.owner.equals(res.locals.currUser._id)){
    req.flash("error","You are not the owner of this listing");
    return res.redirect(`/listings/${id}`);

   }
   next();
   };

   // Admin check — only users with role "admin"
   module.exports.isAdmin = (req, res, next) => {
     if (!req.isAuthenticated()) {
       req.session.redirectUrl = req.originalUrl;
       req.flash("error", "You must be logged in!");
       return res.redirect("/login");
     }
     if (req.user.role !== "admin") {
       req.flash("error", "You do not have admin privileges.");
       return res.redirect("/listings");
     }
     next();
   };

   // Host check — user must be an approved host or admin
   module.exports.isApprovedHost = (req, res, next) => {
     if (!req.isAuthenticated()) {
       req.session.redirectUrl = req.originalUrl;
       req.flash("error", "You must be logged in!");
       return res.redirect("/login");
     }
     if (req.user.role === "admin") return next();
     if (req.user.role === "host" && req.user.hostApplication && req.user.hostApplication.status === "approved") {
       return next();
     }
     req.flash("error", "You need to be an approved host to do this. Apply to become a host first!");
     return res.redirect("/become-host");
   };

   // Admin or listing owner — for admin overrides on edit/delete
   module.exports.isAdminOrOwner = async (req, res, next) => {
     if (req.user.role === "admin") return next();
     let { id } = req.params;
     let listing = await Listing.findById(id);
     if (!listing) {
       req.flash("error", "Listing not found.");
       return res.redirect("/listings");
     }
     if (!listing.owner.equals(res.locals.currUser._id)) {
       req.flash("error", "You are not the owner of this listing");
       return res.redirect(`/listings/${id}`);
     }
     next();
   };

   // Ban check — block banned users from all actions
   module.exports.isNotBanned = (req, res, next) => {
     if (req.isAuthenticated() && req.user.isBanned) {
       req.logout((err) => {
         if (err) return next(err);
         req.flash("error", "Your account has been suspended. Contact support for assistance.");
         return res.redirect("/login");
       });
       return;
     }
     next();
   };

   module.exports.validateListing = (req, res, next) => {
    let { error } = listingSchema.validate(req.body);
    if (error) {
        let errMsg = error.details.map((el) => el.message).join(",");
        throw new ExpressError(400, errMsg);
    }
    next();
};
module.exports.validateReview = (req, res, next) => {
    let { error } = reviewSchema.validate(req.body);
    if (error) {
        let errMsg = error.details.map((el) => el.message).join(",");
        throw new ExpressError(400, errMsg);
    }
    next();
};

 module.exports.isReviewAuthor = async(req,res,next) => {
   let {id, reviewId } = req.params;
   let review = await Review.findById(reviewId);
   if(!review.author.equals(res.locals.currUser._id)){
    req.flash("error","You are not the author of this review");
    return res.redirect(`/listings/${id}`);
   }
   next();
   };