const fs = require("fs");
const apiKey = process.env.GEMINI_API_KEY;

const rawData = fs.readFileSync("models.json", "utf16le");
const data = JSON.parse(rawData.replace(/^\uFEFF/, ""));
const models = data.models.filter(
  (m) =>
    m.supportedGenerationMethods &&
    m.supportedGenerationMethods.includes("generateContent"),
);

async function testAll() {
  for (const model of models) {
    const url = `https://generativelanguage.googleapis.com/v1beta/${model.name}:generateContent?key=${apiKey}`;
    const payload = {
      contents: [{ parts: [{ text: "Hello" }] }],
    };

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      console.log(`\n--- ${model.name} ---`);
      if (res.ok) {
        console.log("SUCCESS!");
        console.log(data);
      } else {
        console.log("ERROR:", data.error.message);
      }
    } catch (e) {
      console.log(`\n--- ${model.name} ---`);
      console.log("FETCH ERROR:", e.message);
    }
  }
}

testAll();
