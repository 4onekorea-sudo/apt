import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function analyzeComplaint(description: string) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: `다음 아파트 민원 내용을 분석해서 카테고리(수리, 층간소음, 주차, 보안, 기타 중 하나)와 우선순위(높음, 보통, 낮음 중 하나)를 결정해줘.
      내용: ${description}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            category: { type: Type.STRING },
            priority: { type: Type.STRING },
            summary: { type: Type.STRING, description: "민원 요약 (한 문장)" }
          },
          required: ["category", "priority", "summary"]
        }
      }
    });
    return JSON.parse(response.text || "{}");
  } catch (error) {
    console.error("Gemini analysis error:", error);
    return null;
  }
}

export async function suggestResponse(complaint: any) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: `아파트 관리사무소 직원으로서 다음 민원에 대한 친절하고 전문적인 답변 초안을 작성해줘. 
      민원 제목: ${complaint.title}
      민원 내용: ${complaint.description}
      입주민 성함: ${complaint.resident_name}`,
      config: {
        systemInstruction: "당신은 아파트 관리사무소의 친절한 상담원입니다. 정중하고 신뢰감 있는 한국어로 답변하세요."
      }
    });
    return response.text;
  } catch (error) {
    console.error("Gemini suggestion error:", error);
    return "답변 초안을 생성하는 중 오류가 발생했습니다.";
  }
}
