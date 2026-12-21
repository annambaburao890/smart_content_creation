
require("dotenv").config();

const axios = require("axios");
const { GoogleGenerativeAI } = require("@google/generative-ai");

// ==========================================
// GEMINI CONFIGURATION
// ==========================================

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  console.error("GEMINI_API_KEY is missing from .env file");
}

const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

const MODEL_NAME = "gemini-2.5-flash";

// Get Gemini model
const getModel = () => {
  if (!genAI) {
    throw new Error("Gemini API key is missing");
  }

  return genAI.getGenerativeModel({
    model: MODEL_NAME,
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 1000,
    },
  });
};

// ==========================================
// GENERATE CONTENT
// ==========================================

exports.generateContent = async (topic, type) => {
  try {
    const model = getModel();

    const result = await model.generateContent(
      `Generate ${type} content about ${topic}. Make it detailed and well-structured.`
    );

    return result.response.text().trim();

  } catch (error) {
    console.error("Error generating content:", error.message);
    throw new Error("Failed to generate content using AI");
  }
};

// ==========================================
// GENERATE CONTENT FROM FILE
// ==========================================

exports.generateContentFromFile = async (fileContent, type) => {
  try {
    const model = getModel();

    const result = await model.generateContent(
      `Generate ${type} content based on the following file:\n\n${fileContent}`
    );

    return result.response.text().trim();

  } catch (error) {
    console.error("Error generating content from file:", error.message);
    throw new Error("Failed to generate content from file using AI");
  }
};

// ==========================================
// GENERATE IMAGE DESCRIPTION
// ==========================================

exports.generateImage = async (prompt, base64Image) => {
  try {
    const model = getModel();

    const parts = [
      { text: prompt || "Describe this image in detail." }
    ];

    if (base64Image) {
      // Support both raw base64 and data URL formats
      let imageData = base64Image;
      let mimeType = "image/png";

      if (base64Image.startsWith("data:")) {
        const matches = base64Image.match(
          /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/
        );

        if (!matches) {
          throw new Error("Invalid base64 image format");
        }

        mimeType = matches[1];
        imageData = matches[2];
      }

      parts.push({
        inlineData: {
          mimeType,
          data: imageData,
        },
      });
    }

    const result = await model.generateContent(parts);

    return {
      imageData: base64Image || "placeholder_image_data",
      description: result.response.text().trim() || prompt,
    };

  } catch (error) {
    console.error("Error generating image description:", error.message);
    throw new Error("Failed to generate image using AI");
  }
};

// ==========================================
// FETCH IMAGES FROM PEXELS
// ==========================================

exports.getPexelsImages = async (category, perPage = 5) => {
  try {
    const pexelsApiKey = process.env.PEXELS_API_KEY;

    if (!pexelsApiKey) {
      throw new Error("PEXELS_API_KEY is missing from .env file");
    }

    const apiUrl = `https://api.pexels.com/v1/search?query=${encodeURIComponent(
      category
    )}&per_page=${perPage}`;

    const response = await axios.get(apiUrl, {
      headers: {
        Authorization: pexelsApiKey,
      },
    });

    return response.data.photos.map((photo) => ({
      url: photo.src.medium,
      photographer: photo.photographer,
      alt: photo.alt,
    }));

  } catch (error) {
    console.error(
      "Error fetching images from Pexels:",
      error.response?.data || error.message
    );

    throw new Error("Failed to fetch images from Pexels");
  }
};

// ==========================================
// RATE LIMITING CONFIGURATION
// ==========================================

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let lastRequestTime = 0;
let requestCount = 0;
let quotaResetTime = Date.now();

const MIN_REQUEST_INTERVAL = 5000;
const MAX_REQUESTS_PER_MINUTE = 10;
const QUOTA_RESET_INTERVAL = 60000;

// ==========================================
// CHAT GENERATION
// ==========================================

async function generateChatInternal(message, retryCount = 0) {
  try {
    if (!message || !message.toString().trim()) {
      return "Please enter a message.";
    }

    // Reset request count after one minute
    if (Date.now() - quotaResetTime >= QUOTA_RESET_INTERVAL) {
      requestCount = 0;
      quotaResetTime = Date.now();
    }

    // Check request limit
    if (requestCount >= MAX_REQUESTS_PER_MINUTE) {
      return "You have reached the request limit. Please wait one minute and try again.";
    }

    // Maintain minimum request interval
    const now = Date.now();
    const timeSinceLastRequest = now - lastRequestTime;

    if (timeSinceLastRequest < MIN_REQUEST_INTERVAL) {
      await wait(MIN_REQUEST_INTERVAL - timeSinceLastRequest);
    }

    lastRequestTime = Date.now();
    requestCount++;

    const model = getModel();

    const chat = model.startChat({
      history: [],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 500,
        topP: 0.8,
        topK: 40,
      },
    });

    const result = await chat.sendMessage(message.toString());

    return result.response.text().trim();

  } catch (error) {
    console.error(
      "Error generating chat response:",
      error.message || error
    );

    // Handle API rate limits
    if (error.status === 429 && retryCount < 2) {
      const retryDelay = Math.max(
        20000,
        Math.pow(2, retryCount + 1) * 5000
      );

      console.log(`Rate limited. Retrying in ${retryDelay / 1000} seconds...`);

      await wait(retryDelay);

      return generateChatInternal(message, retryCount + 1);
    }

    if (error.status === 429) {
      return "Gemini API is currently busy. Please wait a few moments and try again.";
    }

    if (error.status === 404) {
      return "Gemini model was not found. Please check your model configuration.";
    }

    if (error.status === 403 || error.status === 400) {
      return "Gemini API rejected the request. Please check your API key and request settings.";
    }

    return "I encountered an issue processing your message. Please try again.";
  }
}

exports.generateChat = async (message, retryCount = 0) => {
  return generateChatInternal(message, retryCount);
};
