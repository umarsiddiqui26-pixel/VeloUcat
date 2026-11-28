import { handleTranscribe, runVercelPostHandler } from "../_lib/gemini";

export default runVercelPostHandler(
  handleTranscribe,
  "Audio transcription failed."
);
