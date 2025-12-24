
import { GoogleGenAI, Type } from "@google/genai";
import { Question, EvaluationResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const geminiService = {
  async generateExamQuestions(subject: string, count: number = 5, difficulty: string = "intermediate"): Promise<Question[]> {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: `Generate a set of ${count} multiple-choice questions for an online exam on the subject: "${subject}". 
      Difficulty: ${difficulty}. 
      Include 4 options for each question. Ensure the response is valid JSON.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              text: { type: Type.STRING },
              options: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              correctAnswer: { type: Type.STRING },
              explanation: { type: Type.STRING },
              points: { type: Type.NUMBER }
            },
            required: ["id", "text", "options", "correctAnswer", "explanation", "points"]
          }
        }
      }
    });

    try {
      const jsonStr = response.text?.trim() || "[]";
      return JSON.parse(jsonStr);
    } catch (e) {
      console.error("Failed to parse exam questions", e);
      throw new Error("Invalid exam data format returned from AI.");
    }
  },

  async evaluateExam(
    questions: Question[], 
    answers: Record<string, string>, 
    subject: string,
    studentName: string
  ): Promise<EvaluationResult> {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: `Evaluate the exam results for ${studentName} on the subject "${subject}". 
      
      Questions and Correct Answers: ${JSON.stringify(questions)}
      Student's Answers: ${JSON.stringify(answers)}
      
      Instructions:
      1. Calculate the final score as a percentage.
      2. Provide highly personalized feedback. Instead of a generic summary, analyze the specific errors made.
      3. Identify exactly which concepts the student struggled with based on their wrong choices.
      4. Speak directly to the student ("Hello ${studentName}, I noticed that you...") and offer encouraging, actionable advice.
      
      Return a JSON object with score, feedback, and correctCount.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.NUMBER },
            feedback: { type: Type.STRING },
            correctCount: { type: Type.NUMBER }
          },
          required: ["score", "feedback", "correctCount"]
        }
      }
    });

    try {
      const jsonStr = response.text?.trim() || "{}";
      return JSON.parse(jsonStr);
    } catch (e) {
      console.error("Failed to parse evaluation", e);
      return {
        score: 0,
        feedback: `Hello ${studentName}, we had a slight issue generating your personalized feedback. However, your score has been recorded.`,
        correctCount: 0
      };
    }
  }
};
