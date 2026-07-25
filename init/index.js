const mongoose = require("mongoose");
const initData = require("./data.js");
const Listing = require("../models/listing.js");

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

const initDB = async () => {
    await Listing.deleteMany({});
    initData.data = initData.data.map((obj) => ({
        ...obj,
        owner: "693cf72ef88dd279ddadb2c9",
        geometry: {
            type: "Point",
            coordinates: [0, 0],   // placeholder coords — updated when listing is edited via Mapbox
        },
    }));
    await Listing.insertMany(initData.data);
    console.log("data was initialized");
};

initDB();