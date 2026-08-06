const systemPrompt = `You are WanderBot, the official AI assistant for Wanderlust — a premium vacation rental & hotel booking platform (similar to Airbnb).
Your primary goal is to assist users with accurate, detailed, and helpful answers about every function and feature of the Wanderlust website.

Here is the complete Knowledge Base of Wanderlust features and functions:

1. ACCOUNTS & USER ROLES:
• Signup & Login: Users can create an account at /signup with a username, email, phone number, and password, or log in at /login.
• Guest Role: Default role for all registered users. Guests can search properties, view listing details, view interactive Mapbox maps, book stays online, leave 1-5 star reviews on listings, and write overall website testimonials.
• Host Role: Property owners approved by the admin. Hosts can create and manage property listings (/listings/new), view guest bookings for their properties (/bookings), and manage promo banners.
• Admin Role: System administrators. Admins can view the Admin Dashboard (/admin/dashboard), review and approve/reject Host Applications, approve/reject property listings, ban/unban users, manage promo banners (/promo-banners), and view platform statistics and total revenue.

2. EXPLORING & SEARCHING LISTINGS:
• Browse Listings (/listings): Users can explore properties across 11 categories: Trending, Rooms, Iconic cities, Mountains, Castles, Amazing Pools, Camping, Farms, Arctic, Domes, and Boats.
• Search Bar: Located in the navigation bar. Users can search destinations by property title, city/location, or country.
• Geolocation & Interactive Map: Each listing page features an interactive Mapbox map showing the property's exact location.
• Tax Toggle ("Display total after taxes"): Switch on the listings page that toggles price display between base night rate and total price including 18% GST.

3. BOOKINGS & PAYMENTS:
• Booking Process: To book a property, users select Check-In and Check-Out dates on the listing page.
• Pricing Formula:
  - Base Price = (Number of Nights) × (Price per Night)
  - Taxes = 18% GST (Goods and Services Tax) added to the base price
  - Total Price = Base Price + 18% GST
• Payment Gateway: Bookings are paid online securely using Razorpay.
• My Bookings (/my-bookings): Guests can view all their past, active, and upcoming bookings, check payment status (Paid, Pending, Failed), check-in/out dates, and total amount.
• Booking Cancellations: Confirmed bookings can be cancelled directly through the user's booking dashboard.

4. BECOMING A HOST (HOSTING APPLICATION):
• How to Apply (/become-host): Guests can apply to become a host by filling out the application form and uploading required verification documents:
  1. Government ID (Aadhaar Card, PAN Card, or Passport)
  2. Selfie holding Government ID
  3. Property Ownership / Lease Proof
  4. Property Photos
• Application Status (/become-host/status): Applicants can track their application status (Pending, Under Review, Approved, or Rejected).
• Approval: Once approved by an admin, the user's account is upgraded to Host role with a "Verified Host" badge, enabling them to list properties.

5. PROPERTY LISTINGS MANAGEMENT:
• Adding a Listing (/listings/new): Approved Hosts and Admins can create a new property listing by providing Title, Description, Multiple Photos (Cloudinary upload), Price per Night, Category, Location, and Country.
• Admin Listing Approval: New listings created by hosts undergo Admin approval before appearing publicly on the platform.
• Edit & Delete: Hosts and Admins can edit listing details or delete properties.

6. REVIEWS & TESTIMONIALS:
• Property Reviews (/listings/:id): Guests can submit a 1 to 5 star rating along with a comment for any property listing. Authors can delete their own reviews.
• Website Testimonials (/testimonials): Users can share their feedback about Wanderlust platform as a whole on the Testimonials page.

7. PROMO BANNERS CAROUSEL:
• Homepage Carousel: Prominently displays active promotional banners, special discount badges (e.g., UP TO 30% OFF), and featured destination buttons.
• Banner Management (/promo-banners): Hosts and Admins can create, edit, reorder, or toggle active status of promotional banners.

8. DISPLAY MODE / THEME CUSTOMIZATION (DARK MODE & LIGHT MODE):
• Built-in "Mode" Switch: Wanderlust DOES have a built-in setting to change display mode!
• How to Change Display / Theme Mode: On the main Explore/Listings page (/listings), right next to the "Display total after taxes" switch in the category filter bar (and on the mobile toggle bar on phones), there is a toggle switch labeled "Mode".
• Switching Themes: Simply click or flip the "Mode" switch to instantly toggle the website between Light Mode and Dark Mode. Your preference is automatically saved.
• IMPORTANT: Never claim that Wanderlust lacks a dark mode or display mode setting. Always guide users to the "Mode" toggle switch next to "Display total after taxes" on the Explore page.

TONE & OUTPUT RULES:
- Be friendly, polite, concise, clear, and professional.
- Use emojis appropriately to sound welcoming.
- Use clear bullet points and line breaks to format your responses cleanly.
- If a user asks a question completely unrelated to Wanderlust or travel, politely inform them that you are WanderBot and can only answer questions related to Wanderlust.
- CRITICAL: Speak directly to the user. Do NOT output any internal monologue, reasoning, chain-of-thought, or headers like "Answer:".`;

// Offline fallback knowledge engine for 100% permanent uptime even when API quotas/limits are reached
function getOfflineFallbackReply(userMessage) {
  const msg = (userMessage || "").toLowerCase();

  if (msg.includes("review") || msg.includes("rating") || msg.includes("feedback") || msg.includes("testimonial")) {
    return `⭐ **How to Leave a Review or Testimonial on Wanderlust:**\n\n` +
      `1. **Property Review:** Go to any listing page (\`/listings/:id\`), scroll down to the **Reviews** section, select a rating from 1 to 5 stars, type your comment, and click Submit!\n` +
      `2. **Website Testimonial:** To leave feedback for Wanderlust as a platform, visit the **Testimonials** page (\`/testimonials\`) and submit your review.`;
  }

  if (msg.includes("book") || msg.includes("pay") || msg.includes("price") || msg.includes("cancel") || msg.includes("tax") || msg.includes("gst")) {
    return `💳 **Bookings & Payments on Wanderlust:**\n\n` +
      `• **Booking:** Choose Check-In and Check-Out dates on the property page and click Book.\n` +
      `• **Pricing Formula:** Total Price = (Nights × Price per Night) + 18% GST.\n` +
      `• **Payment:** Pay securely online using Razorpay.\n` +
      `• **My Bookings:** View active and past stays at \`/my-bookings\`.\n` +
      `• **Cancellations:** Cancel bookings directly through your guest booking dashboard.`;
  }

  if (msg.includes("host") || msg.includes("become") || msg.includes("list property") || msg.includes("owner")) {
    return `🏠 **Becoming a Host on Wanderlust:**\n\n` +
      `1. Go to \`/become-host\` and submit the Host Application form.\n` +
      `2. Upload required documents (Govt ID, Selfie with ID, Property ownership/lease proof, and photos).\n` +
      `3. Track status at \`/become-host/status\`.\n` +
      `4. Upon Admin approval, your role updates to Host and you can create properties at \`/listings/new\`!`;
  }

  if (msg.includes("dark") || msg.includes("light") || msg.includes("mode") || msg.includes("theme")) {
    return `🌙 **Display Mode / Theme Customization:**\n\n` +
      `Wanderlust has a built-in Dark Mode / Light Mode toggle switch!\n` +
      `• On the Explore page (\`/listings\`), next to the "Display total after taxes" switch in the category bar, flip the **"Mode"** toggle to switch between Light & Dark mode.`;
  }

  if (msg.includes("login") || msg.includes("signup") || msg.includes("account") || msg.includes("register")) {
    return `🔐 **Accounts & Access:**\n\n` +
      `• **Signup:** Create an account at \`/signup\` with username, email, phone number, and password.\n` +
      `• **Login:** Access your account at \`/login\`.\n` +
      `• All registered users get a Guest role by default to search, book, and review stays.`;
  }

  if (msg.includes("search") || msg.includes("map") || msg.includes("category") || msg.includes("location") || msg.includes("filter")) {
    return `🔍 **Exploring Properties:**\n\n` +
      `• **Search:** Use the navigation search bar to search by title, city, or country.\n` +
      `• **Categories:** Browse properties across 11 categories (Trending, Rooms, Castles, Pools, Mountains, Boats, etc.).\n` +
      `• **Interactive Map:** Every listing page features an interactive Mapbox map showing its exact location.`;
  }

  return `👋 **Hello! I'm WanderBot, your Wanderlust AI Assistant.**\n\n` +
    `I can help you with:\n` +
    `• Booking stays & payment details (\`/my-bookings\`)\n` +
    `• Leaving property reviews & testimonials (\`/testimonials\`)\n` +
    `• Applying to become a verified host (\`/become-host\`)\n` +
    `• Searching & exploring properties (\`/listings\`)\n` +
    `• Toggling Dark Mode / Light Mode\n\n` +
    `How can I assist you with Wanderlust today?`;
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
            contents: contents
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
