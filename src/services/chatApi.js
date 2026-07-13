import axios from "axios";

// const API_BASE_URL = "http://localhost:5000/api";
 const API_BASE_URL = "https://ai-chatbot-backend-awgj.onrender.com/api";
// const API_BASE_URL = import.meta.env.VITE_API_URL;
/**
 * Sends a message + conversation history to the backend and
 * returns the assistant's reply text.
 */
export async function sendMessage(message, history) {
  const response = await axios.post(`${API_BASE_URL}/chat`, {
    message,
    history,
  });
  return response.data.reply;
}
