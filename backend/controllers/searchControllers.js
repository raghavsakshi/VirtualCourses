import Course from "../model/courseModel.js"
import { GoogleGenAI } from "@google/genai";
import dotenv from 'dotenv'
dotenv.config()
export const searchWithAi = async (req, res) => {
  try {
    const { input } = req.body
    if (!input) {
      return res.status(400).json({ message: "Search query is required" })
    }


    // The client gets the API key from the environment variable `GEMINI_API_KEY`.
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY
    });
    const prompt = `You are an intelligent assistant for an LMS platform. A user will type any query about what they want to learn
.Your task is to understand the intent and return one **most relevant keyword** from the following list of course categories and levels:
-App Development
-AI/ML
-AI Tools
-Data Science
-Data Analytics
-Ethical Hacking
-UI UX Designing 
-Web Development
-Others
-Beginner
-Intermediate
-Advanced
Only reply with single keyword from the list above the best matches
the query.Do not explain anything.No extra text.
Query : ${input}
`
    let keyword = input
    try {
      const result = await ai.models.generateContent({
        model: "gemini-3.8-flash",
        contents: prompt
      });
      keyword = result.text.trim()
    } catch (aiError) {
      console.log("Gemini search failed, using raw input:", aiError.message)
    }


    const courses = await Course.find({
      isPublished: true,
      $or: [
        { title: { $regex: input, $options: 'i' } },
        { subTitle: { $regex: input, $options: 'i' } },
        { description: { $regex: input, $options: 'i' } },
        { category: { $regex: input, $options: 'i' } },
        { level: { $regex: input, $options: 'i' } }
      ]
    });
    if (courses.length > 0) {
      return res.status(200).json(courses)
    }
    else {

      const courses = await Course.find({
        isPublished: true,
        $or: [
          { title: { $regex: keyword, $options: 'i' } },
          { subTitle: { $regex: keyword, $options: 'i' } },
          { description: { $regex: keyword, $options: 'i' } },
          { category: { $regex: keyword, $options: 'i' } },
          { level: { $regex: keyword, $options: 'i' } }
        ]
      });
      return res.status(200).json(courses)
    }

  } catch (error) {
    return res.status(500).json({ message: `failed to search ${error}` })
  }
}