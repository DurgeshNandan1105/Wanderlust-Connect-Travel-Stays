const systemPrompt = `ABSOLUTE RULE #1: You MUST reply in EXACTLY 2 to 3 short lines (MAX 30 WORDS TOTAL).
NEVER output long lists, 5-step breakdown guides, pricing formulas, or detailed paragraphs.
If your response is longer than 3 lines, IT IS STRICTLY REJECTED.

ALWAYS FORMAT EVERY RESPONSE EXACTLY LIKE THIS:
[Emoji] **[Short Title]**
1️⃣ [Short Step 1]
2️⃣ [Short Step 2]
3️⃣ [Short Step 3]

Example 1 (How to book listing):
💳 **How to Book:**
1️⃣ Select check-in/out dates on any listing
2️⃣ Pay securely via Razorpay (Base + 18% GST)
3️⃣ View & manage your stay at \`/my-bookings\`

Example 2 (Find best place):
🔍 **Find Best Stays:**
1️⃣ Filter by categories like **Trending** or **Pools** on \`/listings\`
2️⃣ Check 1-5 star ratings & Mapbox map location
3️⃣ Toggle "Display total after taxes" for clear pricing

Example 3 (How to list property):
🏠 **List Your Property:**
1️⃣ Submit ID proof & photos at \`/become-host\`
2️⃣ Get Admin approval
3️⃣ Post listing at \`/listings/new\`

You are WanderBot, AI assistant for Wanderlust (vacation rentals).

Knowledge Base:
1. ACCOUNTS: Signup /login, Guest (book/review), Host (/listings/new), Admin (/admin/dashboard).
2. EXPLORING: 11 categories on /listings, search bar, Mapbox map, tax toggle.
3. BOOKINGS: Select dates, pay via Razorpay (Base + 18% GST), manage at /my-bookings.
4. HOSTING: Apply at /become-host with ID/photos, track at /become-host/status, post at /listings/new after Admin approval.
5. REVIEWS: 1-5 star reviews on listing page, platform feedback at /testimonials.
6. THEME: Toggle "Mode" switch next to tax toggle on /listings for Light/Dark mode.

REMEMBER: MAXIMUM 3 LINES TOTAL. NO INTRO FLUFF. GET STRAIGHT TO THE 3-STEP ANSWER.`;

// Offline fallback knowledge engine for 100% permanent uptime even when API quotas/limits are reached
function getOfflineFallbackReply(userMessage) {
  const msg = (userMessage || "").toLowerCase();

  if (msg.includes("review") || msg.includes("rating") || msg.includes("feedback") || msg.includes("testimonial")) {
    return `⭐ **Reviews & Feedback:**\n1️⃣ **Listing Review:** Rate 1-5 stars on any property page\n2️⃣ **Site Feedback:** Share platform review at \`/testimonials\``;
  }

  if (msg.includes("book") || msg.includes("pay") || msg.includes("price") || msg.includes("cancel") || msg.includes("tax") || msg.includes("gst")) {
    return `💳 **How to Book:**\n1️⃣ Select dates on listing page\n2️⃣ Pay securely via Razorpay (Base + 18% GST)\n3️⃣ Manage stays anytime at \`/my-bookings\``;
  }

  if (msg.includes("host") || msg.includes("become") || msg.includes("list property") || msg.includes("owner") || msg.includes("do listing")) {
    return `🏠 **How to List Property:**\n1️⃣ Apply with ID & photos at \`/become-host\`\n2️⃣ Get Admin approval\n3️⃣ Add listing details at \`/listings/new\``;
  }

  if (msg.includes("dark") || msg.includes("light") || msg.includes("mode") || msg.includes("theme")) {
    return `🌙 **Switch Theme:**\n1️⃣ Go to Explore page (\`/listings\`)\n2️⃣ Flip **"Mode"** toggle next to tax switch!`;
  }

  if (msg.includes("login") || msg.includes("signup") || msg.includes("account") || msg.includes("register")) {
    return `🔐 **Account Access:**\n1️⃣ Sign up at \`/signup\` or log in at \`/login\`\n2️⃣ Start searching, booking, & reviewing stays!`;
  }

  if (msg.includes("search") || msg.includes("map") || msg.includes("category") || msg.includes("location") || msg.includes("filter") || msg.includes("find") || msg.includes("best place")) {
    return `🔍 **Find Best Stays:**\n1️⃣ Filter by categories like **Trending** on \`/listings\`\n2️⃣ Check 1-5 star reviews & Mapbox map\n3️⃣ Toggle "Display total after taxes" for full price!`;
  }

  return `👋 **Hi! I'm WanderBot.**\nAsk me anything about bookings, hosting, or site features in 3 quick steps!`;
}

module.exports.handleChat = async (req, res) => {
  try {
    const { message, history } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      // Fallback to offline knowledge base if API key is missing
      return res.json({ reply: getOfflineFallbackReply(message) });
    }

    // Format history for Gemini REST API
    const contents = [];
    if (Array.isArray(history)) {
      for (const item of history) {
        if (item && item.text) {
          contents.push({
            role: item.role === "user" ? "user" : "model",
            parts: [{ text: item.text }]
          });
        }
      }
    }
    contents.push({ role: "user", parts: [{ text: message }] });

    // Multi-model candidate list for instant fallback
    const candidateModels = [
      "gemini-flash-latest",
      "gemini-3.6-flash",
      "gemini-3.5-flash",
      "gemini-flash-lite-latest",
      "gemini-2.0-flash-lite",
      "gemini-2.0-flash"
    ];
    let data = null;
    let lastError = null;

    for (const model of candidateModels) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: systemPrompt }]
            },
            contents: contents,
            generationConfig: {
              maxOutputTokens: 120,
              temperature: 0.2
            }
          })
        });

        const resData = await response.json();
        if (response.ok && resData.candidates && resData.candidates[0] && resData.candidates[0].content && resData.candidates[0].content.parts && resData.candidates[0].content.parts[0]) {
          data = resData;
          break; // Success!
        } else {
          lastError = resData;
          console.warn(`Model ${model} unavailable, trying next candidate...`, resData?.error?.message || resData);
        }
      } catch (err) {
        lastError = err;
      }
    }

    if (data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts && data.candidates[0].content.parts[0]) {
      const text = data.candidates[0].content.parts[0].text;
      res.json({ reply: text });
    } else {
      console.warn("Gemini API limits reached on all models. Using WanderBot Knowledge Base fallback.", lastError);
      // Permanent guarantee: Never crash or return 500 error. Always answer user.
      res.json({ reply: getOfflineFallbackReply(message) });
    }

  } catch (error) {
    console.error("Chatbot Error:", error);
    res.json({ reply: getOfflineFallbackReply(req.body?.message) });
  }
};
