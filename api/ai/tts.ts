import { handleTTS, runVercelPostHandler } from "../_lib/gemini";

export default runVercelPostHandler(handleTTS, "TTS generation failed.");
