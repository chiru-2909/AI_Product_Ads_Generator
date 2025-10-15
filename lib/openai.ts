// import { GoogleGenAI } from "@google/genai";
//  export const gemini = new GoogleGenAI({
//     apiKey:process.env.GEMINI_KEY
// });
import OpenAI from "openai";

export const clientOpenAi = new OpenAI({
    apiKey: process.env.OPENAI_KEY,
    baseURL: "https://generativelanguage.googleapis.com/v1beta/"
});

