document.addEventListener("DOMContentLoaded", () => {
  const chatFab = document.getElementById("chatFab");
  const chatbotWrapper = document.getElementById("chatbotWrapper");
  const chatInput = document.getElementById("chatInput");
  const chatSendBtn = document.getElementById("chatSendBtn");
  const chatBody = document.getElementById("chatBody");
  
  // Keep track of conversation history for the AI
  let chatHistory = [];
  
  // Toggle chat window
  if(chatFab) {
    chatFab.addEventListener("click", () => {
      chatbotWrapper.classList.toggle("open");
      if (chatbotWrapper.classList.contains("open")) {
        chatInput.focus();
      }
    });
  }

  // Handle sending message
  const sendMessage = async () => {
    const text = chatInput.value.trim();
    if (!text) return;

    // 1. Show user message
    appendMessage("user", text);
    chatInput.value = "";
    chatSendBtn.disabled = true;

    // 2. Show typing indicator
    const typingId = showTypingIndicator();

    try {
      // 3. Send to backend
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          message: text,
          history: chatHistory 
        })
      });

      const data = await response.json();

      // Remove typing indicator
      removeElement(typingId);

      if (response.ok && data.reply) {
        // Update history
        chatHistory.push({ role: "user", text: text });
        chatHistory.push({ role: "model", text: data.reply });
        
        // Show bot message
        appendMessage("bot", data.reply);
      } else {
        const errMsg = (data && data.error) ? data.error : "Oops! Something went wrong on my end. Please try again later.";
        appendMessage("bot", errMsg);
      }
    } catch (error) {
      removeElement(typingId);
      appendMessage("bot", "Sorry, I'm having trouble connecting right now.");
    } finally {
      chatSendBtn.disabled = false;
      chatInput.focus();
    }
  };

  // Event listeners for sending
  chatSendBtn.addEventListener("click", sendMessage);
  chatInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
      sendMessage();
    }
  });

  // UI Helpers
  function formatMarkdown(text) {
    if (!text) return "";
    let html = text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

    // Bold **text**
    html = html.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
    // Code `text`
    html = html.replace(/`(.*?)`/g, "<code class='chat-code'>$1</code>");
    // Newlines
    html = html.replace(/\n/g, "<br>");

    return html;
  }

  function appendMessage(sender, text) {
    const msgDiv = document.createElement("div");
    msgDiv.classList.add("chat-msg", sender);
    msgDiv.innerHTML = formatMarkdown(text);
    chatBody.appendChild(msgDiv);
    chatBody.scrollTop = chatBody.scrollHeight;
  }

  function showTypingIndicator() {
    const id = "typing-" + Date.now();
    const typingDiv = document.createElement("div");
    typingDiv.id = id;
    typingDiv.classList.add("typing-indicator");
    typingDiv.innerHTML = `
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
    `;
    chatBody.appendChild(typingDiv);
    chatBody.scrollTop = chatBody.scrollHeight;
    return id;
  }

  function removeElement(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
  }
});
