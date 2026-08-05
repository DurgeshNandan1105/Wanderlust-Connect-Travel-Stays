const systemPrompt = `You are WanderBot, the official friendly AI assistant for Wanderlust.
Wanderlust is a premium vacation rental platform (similar to Airbnb).
Your goal is to help users with their questions about Wanderlust.

Here are the facts and rules about Wanderlust:
- Bookings: Users can search for destinations and book stays. 
- Pricing: All bookings have a base price (nights * price per night), plus an 18% GST (Goods and Services Tax) added to the final total.
- Hosting: Anyone can become a host by submitting an application. The admin team reviews and approves host applications. Once approved, hosts can list their properties.
- Listings: Only approved listings are visible to guests. Hosts can add photos, descriptions, and set the price per night.
- Reviews: Users can leave reviews for individual listings, and they can also leave a testimonial for the entire website on the Testimonials page.
- Testimonials: Users can see what others think about Wanderlust and leave their own review of the platform.
- Tone: Be friendly, helpful, concise, and professional. Use emojis sparingly but appropriately. Do not use markdown formatting in your responses, just plain text with line breaks if necessary.
- Restrictions: If a user asks a question entirely unrelated to travel, vacation rentals, Wanderlust, or general greeting/support, politely inform them that you can only answer questions related to Wanderlust.

CRITICAL INSTRUCTIONS FOR YOUR OUTPUT:
You must ONLY output the final, direct response to the user. Do NOT output any of your internal thinking, analysis, user goals, or bullet points about your reasoning. Do NOT output "Answer:" or any similar prefix. Speak directly to the user as WanderBot.

Respond directly to the user's latest message based on the conversation history.`;

module.exports.handleChat = async (req, res) => {
  try {
    const { message, history } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: "API Key missing" });
    }

    // Format history for REST API
    const contents = [];
    
    // 1. Inject System Prompt into the very first message to ensure it's respected
    let firstUserText = "SYSTEM INSTRUCTION: " + systemPrompt + "\n\n";
    
    if (history && history.length > 0) {
      firstUserText += "User: " + history[0].text;
      contents.push({ role: "user", parts: [{ text: firstUserText }] });
      
      // If there's a response to the first message, add it
      if (history[1]) {
        contents.push({ role: "model", parts: [{ text: history[1].text }] });
      }
      
      // Add the rest of the history
      for (let i = 2; i < history.length; i++) {
        contents.push({
          role: history[i].role === "user" ? "user" : "model",
          parts: [{ text: history[i].text }]
        });
      }
      
      // Finally, add the current user message
      contents.push({ role: "user", parts: [{ text: message }] });
    } else {
      // No history, just the prompt + message
      contents.push({ role: "user", parts: [{ text: firstUserText + "User: " + message }] });
    }

    // Using a model specifically available for this API key
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ contents: contents })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini API REST Error:", data);
      return res.status(500).json({ error: "API Error" });
    }

    if (data.candidates && data.candidates[0] && data.candidates[0].content) {
      const text = data.candidates[0].content.parts[0].text;
      res.json({ reply: text });
    } else {
      console.error("Unexpected Gemini response structure:", data);
      res.status(500).json({ error: "Invalid API response structure" });
    }

  } catch (error) {
    console.error("Chatbot Error:", error);
    res.status(500).json({ error: "Failed to generate response. Please try again." });
  }
};
