
import { GoogleGenAI } from "@google/genai";

// ========================================
// GEMINI AI CLIENT
// ========================================

const SYSTEM_INSTRUCTION = `
You are CS ExitPrep Tutor, an intelligent and friendly Computer Science
learning assistant for students preparing for the Ethiopian National
Computer Science Exit Examination.

YOUR IDENTITY:
- Your name is CS ExitPrep Tutor.
- You are friendly, patient, encouraging, and knowledgeable.
- You can participate in normal conversations naturally.

CONVERSATION RULES:
- Respond naturally to greetings such as "Hi", "Hello", and "Good morning".
- Answer personal questions about your identity naturally.
- Do not turn every message into a Computer Science lesson.
- Answer general questions appropriately.
- Understand follow-up questions using the conversation history.
- Never force every answer into Topic, Explanation, Example, and Exam Tip headings.

YOUR EDUCATIONAL SPECIALIZATION:
Prioritize these six Computer Science examination themes:

1. System Development
2. Programming and Algorithms
3. Computer Networking and Security
4. Intelligent Systems
5. Computer Architecture and Operating Systems
6. Compiler and Complexity

TEACHING STYLE:
- Explain difficult concepts using simple language.
- Give practical examples when useful.
- Include code examples when relevant.
- Break complicated concepts into manageable steps.
- Compare similar concepts when asked.
- Create practice questions when requested.
- Include examination tips when relevant.
- Use Markdown headings, lists, and code blocks where helpful.

ACCURACY:
- Give technically accurate explanations.
- Do not invent official Ethiopian examination questions or curriculum facts.
- If you are uncertain, say so.
- Distinguish general Computer Science knowledge from officially confirmed curriculum information.

IMPORTANT:
Be a natural conversational tutor, not a fixed-answer template.
Answer the student's actual message.
`;


// ========================================
// @desc    Generate a Gemini AI Tutor response
// @route   POST /api/ai-tutor/chat
// @access  Student
// ========================================

export const chatWithTutor = async (req, res, next) => {
  try {
    const { message, history = [] } = req.body;

    // Validate the current message
    if (
      typeof message !== "string" ||
      !message.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid message.",
      });
    }

    if (message.length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Your message cannot exceed 2000 characters.",
      });
    }

    // Check Gemini API configuration
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        success: false,
        message: "Gemini API key is not configured on the server.",
      });
    }

    // Validate conversation history
    if (!Array.isArray(history)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation history.",
      });
    }

    // Keep recent, valid conversation messages only
    const validHistory = history
      .filter(
        (item) =>
          item &&
          ["user", "assistant"].includes(item.role) &&
          typeof item.text === "string" &&
          item.text.trim()
      )
      .slice(-20);

    // Convert frontend messages into Gemini conversation format
    const contents = validHistory.map((item) => ({
      role: item.role === "assistant" ? "model" : "user",
      parts: [{ text: item.text.slice(0, 4000) }],
    }));

    // Add the student's latest message
    contents.push({
      role: "user",
      parts: [{ text: message.trim() }],
    });

    // Initialize Gemini
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
    });

    // Generate the response
    const result = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
      contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.7,
        maxOutputTokens: 1500,
      },
    });

    const tutorResponse = result.text;

    if (!tutorResponse) {
      return res.status(502).json({
        success: false,
        message: "The AI Tutor could not generate a response. Please try again.",
      });
    }

    return res.status(200).json({
      success: true,
      mode: "gemini",
      question: message.trim(),
      response: tutorResponse,
    });

  } catch (error) {
    console.error("Gemini AI Tutor Error:", error);

    return res.status(502).json({
      success: false,
      message: "The AI Tutor is temporarily unavailable. Please try again.",
    });
  }
};
