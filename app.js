const express = require("express");
const app = express();
const mongoose = require("mongoose");
const Listing = require("./models/listing.js");
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const wrapAsync = require("./utils/wrapAsync.js");
const ExpressError = require("./utils/ExpressError.js");
const {listingSchema} = require("./schema.js");


const MONGO_URL = "mongodb://127.0.0.1:27017/wanderlust";

main().then(() => {
    console.log("connected to DB");
})
.catch(err => {
    console.log(err);
})

async function main() {
    await mongoose.connect(MONGO_URL);
}

app.set("view engine", "ejs");
app.set("views", path.join(__dirname,"views"));
app.use(express.urlencoded({extended: true}));
app.use(methodOverride("_method"));
app.engine('ejs', ejsMate);
app.use(express.static(path.join(__dirname,"/public")));
app.get("/", (req,res)=> {
    res.send("Hi, I am root");
});

const validateListing = (req,res,next) => {
let {error} =  listingSchema.validate(req.body);
   console.log(result);
   if(error) {
    let errMsg = error.details.map((el) => el.message).join(",");
    throw new ExpressError(400, errMsg);
   } else{
    next();
   }
};
//Index Route
app.get("/listings", async(req, res) => {
    const allListings = await Listing.find({});
    res.render("listings/index",{allListings});
});

//New Route
app.get("/listings/new", (req,res)=>{
    res.render("listings/new.ejs");
} );

//Create Route
app.post("/listings", 
    validateListing,wrapAsync(async (req,res,next) => {
   
    const newListing = new Listing(req.body.listing);
    
    await newListing.save();
    res.redirect("/listings"); 

      
})
);


//Edit Route
app.get("/listings/:id/edit", async(req,res) => {
    let {id} = req.params;
    const listing = await Listing.findById(id);
    res.render("listings/edit.ejs", {listing});
});

//update Route
app.put("/listings/:id", 
    validateListing, async (req, res) => {
    let { id } = req.params;
    await Listing.findByIdAndUpdate(id, req.body.listing);
    res.redirect(`/listings/${id}`);   
});

//Delete route
app.delete("/listings/:id", async(req,res)=>{
    let { id } = req.params;
    let deletedListing = await Listing.findByIdAndDelete(id);
    console.log(deletedListing);
    res.redirect("/listings");
});


//show Route
app.get("/listings/:id",async(req,res)=>{
    let {id} = req.params;
    const listing = await Listing.findById(id);
    res.render("listings/show.ejs",{ listing });
});


app.use((req, res) => {
    res.status(404).render("error");
});


app.use((err, req, res, next)=>{
    let {statusCode=500, message="Sommething went wrong!"} = err;
    res.status(statusCode).render("error.ejs",{message});
    // res.status(statusCode).send(message);
    
});

app.listen(8080, () => {
    console.log("app is listening to port 8080");
});