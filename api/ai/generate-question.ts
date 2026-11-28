import { handleGenerateQuestion, runVercelPostHandler } from "../_lib/gemini";

export default runVercelPostHandler(
  handleGenerateQuestion,
  "Failed to generate fresh question."
);
