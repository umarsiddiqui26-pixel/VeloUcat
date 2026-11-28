import { handleChat, runVercelPostHandler } from "../_lib/gemini";

export default runVercelPostHandler(handleChat, "AI Tutor request failed.");
