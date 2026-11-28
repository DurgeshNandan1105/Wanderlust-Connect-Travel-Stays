const fs = require("fs");
const path = require("path");

const dir = path.join(__dirname, "../public/videos");
const files = fs.readdirSync(dir).filter((f) => f.endsWith(".mp4"));

console.log("Found files:", files);

if (files.length >= 1) {
  fs.renameSync(path.join(dir, files[0]), path.join(dir, "banner-video-1.mp4"));
  console.log("Renamed file 1 to banner-video-1.mp4");
}

if (files.length >= 2) {
  fs.renameSync(path.join(dir, files[1]), path.join(dir, "banner-video-2.mp4"));
  console.log("Renamed file 2 to banner-video-2.mp4");
}
