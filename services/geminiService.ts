
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: import.meta.env.VITE_GEMINI_API_KEY });

export const getTechnicalAnalysis = async (prompt: string) => {
  const result = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: prompt,
    config: {
      systemInstruction: "Tu es un expert en architecture logicielle (CTO) et en marketing d'affiliation. Ton rôle est de challenger l'utilisateur sur son projet de Super-App solidaire. Sois précis, technique (parle de S2S postbacks, ATT sur iOS, cookies tiers, deep linking) et constructif. Réponds en Markdown.",
    },
  });
  return result.text;
};

export const getSmartRecommendations = async (userContext: any) => {
  const result = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: `Contexte: ${JSON.stringify(userContext)}. Propose 3 idées innovantes pour booster l'engagement des adhérents via le moteur de recherche solidaire.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            impact: { type: Type.STRING }
          },
          required: ["title", "description", "impact"]
        }
      }
    }
  });
  return JSON.parse(result.text);
};
