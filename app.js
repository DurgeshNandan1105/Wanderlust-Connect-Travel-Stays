if(process.env.NODE_ENV != "production"){
require('dotenv').config();
}

const express = require("express");
const app = express();
const mongoose = require("mongoose");
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const ExpressError = require("./utils/ExpressError.js");
const session = require("express-session");
const MongoStore = require("connect-mongo").default;
const flash = require("connect-flash");
const passport = require("passport");
const LocalStrategy = require("passport-local");
const User = require("./models/user.js");


const listingRouter = require("./routes/listing.js");
const reviewRouter = require("./routes/review.js");
const userRouter = require("./routes/user.js");
const bookingRouter = require("./routes/booking.js");
const paymentRouter = require("./routes/payment.js");
const promoBannerRouter = require("./routes/promoBanner.js");
const adminRouter = require("./routes/admin.js");
const hostAppRouter = require("./routes/hostApplication.js");
const testimonialRouter = require("./routes/testimonial.js");
const chatbotRouter = require("./routes/chatbot.js");

const dbUrl = process.env.ATLASDB_URL;

app.set("view engine", "ejs");
app.set("views", path.join(__dirname,"views"));
app.use(express.urlencoded({extended: true}));
app.use(express.json());
app.use(methodOverride("_method"));
app.engine('ejs', ejsMate);
app.use(express.static(path.join(__dirname,"/public")));

const store = MongoStore.create({
    mongoUrl: dbUrl,
    crypto:{
       secret: process.env.SECRET,
    },
    touchAfter: 24 * 3600,
});

store.on("error",function(err){
    console.log("ERROR IN MONGO SESSION STORE",err);
});
const sessionOptions = {
    store,
    secret:  process.env.SECRET,
    resave: false,
    saveUninitialized: true,
    cookie: {
        expires: Date.now() + 7 * 24 * 60 * 60 * 1000,
        maxAge: 7 * 24 * 60 * 60 * 1000,
        httpOnly: true,
    },
};



app.use(session(sessionOptions));
app.use(flash());

app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(User.authenticate()));

passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

// Ban check middleware — block banned users before any page loads
const { isNotBanned } = require("./middleware.js");
app.use(isNotBanned);

app.use((req,res,next)=>{
    res.locals.success = req.flash("success"); 
    res.locals.error = req.flash("error"); 
    res.locals.currUser = req.user;
    // Role-based template helpers
    res.locals.isAdmin = req.isAuthenticated() && req.user && req.user.role === "admin";
    res.locals.isHost = req.isAuthenticated() && req.user && (req.user.role === "host" || req.user.role === "admin");
    res.locals.isVerifiedHost = req.isAuthenticated() && req.user && req.user.isVerifiedHost;
    res.locals.userRole = req.isAuthenticated() && req.user ? req.user.role : "guest";
    res.locals.hostApplicationStatus = req.isAuthenticated() && req.user && req.user.hostApplication ? req.user.hostApplication.status : "none";
    next();
});

app.use((req, res, next) => {
    res.locals.search = req.query.search || "";
    res.locals.category = req.query.category || "";
    next();
});

app.use("/listings", bookingRouter);
app.use("/listings", paymentRouter);
app.use("/listings", listingRouter);
app.use("/listings/:id/reviews", reviewRouter);
app.use("/", userRouter);
app.use("/promo-banners", promoBannerRouter);
app.use("/admin", adminRouter);
app.use("/", hostAppRouter);
app.use("/testimonials", testimonialRouter);
app.use("/api/chat", chatbotRouter);

// Dashboard routes (standalone)
const { isLoggedIn: isLoggedInMw } = require("./middleware.js");
const wrapAsyncFn = require("./utils/wrapAsync.js");
const bookingCtrl = require("./controllers/bookings.js");
app.get("/bookings", isLoggedInMw, wrapAsyncFn(bookingCtrl.ownerDashboard));
app.get("/my-bookings", isLoggedInMw, wrapAsyncFn(bookingCtrl.myBookings));

// Owner notification middleware
app.use((req, res, next) => {
  if (req.session.ownerNotification && req.isAuthenticated()) {
    const n = req.session.ownerNotification;
    // Only show to the listing owner
    const Listing = require("./models/listing");
    Listing.findById(n.listingId).then((listing) => {
      if (listing && listing.owner.equals(req.user._id)) {
        req.flash("success",
          `📅 New booking for "${n.listingTitle}"! Guest: @${n.guestName} | ${n.checkIn} → ${n.checkOut} (${n.nights} night${n.nights > 1 ? 's' : ''}) | ₹${n.totalPrice.toLocaleString('en-IN')}`
        );
        delete req.session.ownerNotification;
      }
    }).catch(() => {});
  }
  next();
});

app.get("/", (req, res) => {
  res.redirect("/listings");
});

app.get("/privacy", (req, res) => {
  res.render("layouts/privacy");
});

app.get("/terms", (req, res) => {
  res.render("layouts/terms");
});


app.use((req, res) => {
    res.status(404).render("error", { message: "Page not found!" });
}); 


app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }
  console.error("[ERROR]", err); // log full error for debugging
  const statusCode = err.statusCode || 500;
  const message = err.message || "Something went wrong!";
  res.status(statusCode).render("error.ejs", { message });
});


const PORT = process.env.PORT || 8080;


if (!dbUrl) {
  throw new Error("ATLASDB_URL is missing");
}

mongoose.connect(dbUrl)
  .then(() => {
    console.log("MongoDB connected");

  })
  .catch(err => {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1); // ⛔ stop app
  });

app.listen(PORT, () => {
    console.log(`app is listening on port ${PORT}`);
});