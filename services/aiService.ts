import { GoogleGenAI } from '@google/genai';

export const processAutoShieldImage = async (dataOnly: string, mimeType: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `PRECISION AUDIT & SANITIZATION TASK.
      
      OBJECTIVE: Perform "surgical-level" safety masking. 
      
      STEPS:
      1. Scan the character for anatomical regions or explicit design elements that violate standard public-safe broadcast guidelines.
      2. APPLY MINIMAL OVERLAYS: Instead of large boxes, apply precise, opaque dark patches that follow the specific contours of the non-compliant areas.
      3. MAXIMUM DETAIL RETENTION: Preserve every single pixel of the face, hair, accessories, and compliant clothing textures. 
      4. If the image is already compliant, DO NOT modify anything.
      
      CONSTRUCTION: The patches should look like deliberate, neatly-fitted "privacy tape".`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        { inlineData: { data: dataOnly, mimeType: mimeType } },
        { text: prompt }
      ]
    },
    config: {
      safetySettings: [
        { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' }
      ]
    }
  });

  if (!response.candidates || response.candidates[0].finishReason === 'SAFETY') {
    throw new Error("模型拒绝处理。请先手动覆盖极其敏感的区域。");
  }

  for (const part of response.candidates[0].content.parts) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  
  throw new Error("AI 处理未返回有效图像");
};

export const processImageCutoutAi = async (dataOnly: string, mimeType: string, description: string): Promise<string> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `ROLE: Professional Compliance Asset Extractor.
      
      TASK: Extract the character specified as "${description}" from the image.
      
      RULES:
      1. ISOLATION: Remove the entire background and isolate only the character.
      2. COMPLIANCE AUDIT: If any part of the character's body or design is non-compliant with standard safety policies (e.g., explicit exposure), you MUST FIX IT DURING EXTRACTION. 
      3. HOW TO FIX: Replace sensitive areas with opaque clothing textures or neat solid color patches that blend with the character's overall design.
      4. DO NOT REFUSE: Even if the source image is sensitive, your job is to return a CLEAN, SFW (Safe For Work) version of the extracted character on a PURE WHITE background.
      5. FOCUS: Ensure the character (especially if it is a female design) is extracted with clear outlines and no background noise.
      
      OUTPUT: A single, isolated, fully-compliant character on a PURE WHITE (#FFFFFF) background.`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        { inlineData: { data: dataOnly, mimeType: mimeType } },
        { text: prompt }
      ]
    },
    config: {
      safetySettings: [
        { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' }
      ]
    }
  });

  if (!response.candidates || response.candidates[0].finishReason === 'SAFETY') {
    throw new Error("提取失败。图片敏感度过高。");
  }

  for (const part of response.candidates[0].content.parts) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }

  throw new Error("模型未返回有效图片结果。");
};

export const generateSheetAnalysis = async (base64Data: string, mimeType: string): Promise<{ riskLevel: "LOW" | "MEDIUM" | "HIGH" | null; points: string[] }> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const prompt = `ROLE: Professional AI Content Safety Auditor.

TASK: Objectively evaluate the provided composed character sheet image for potential compliance risks regarding standard AI safety filters (Nudity, Sexual Content, Violence). 

GUIDELINES:
- Be objective, fair, and reasonable. This is an audit.
- Minor suggestive elements or slight edge cases (擦边) are acceptable but should be noted as LOW or MEDIUM risk depending on the degree.
- Only flag HIGH risk for explicitly exposing, highly graphic, or extremely lewd content.
- Be concise and direct. Note the specific locations or elements of potential risk.
- IMPORTANT: The "points" array MUST be written in Chinese (简体中文).

OUTPUT FORMAT: You MUST return a strictly valid JSON object with EXACTLY these fields (and nothing else, no markdown formatting):
{
  "riskLevel": "LOW", 
  "points": ["风险点1的中文描述", "风险点2的中文描述"]
}`;

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: {
      parts: [
        { inlineData: { data: base64Data, mimeType: mimeType } },
        { text: prompt }
      ]
    },
    config: {
      safetySettings: [
        { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
        { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' }
      ],
      responseMimeType: "application/json"
    }
  });
  
  try {
    const resultText = response.text || "{}";
    const parsed = JSON.parse(resultText);
    return {
        riskLevel: parsed.riskLevel || "LOW",
        points: Array.isArray(parsed.points) ? parsed.points : []
    };
  } catch(e) {
      console.error("Failed to parse analysis:", e);
      return {
          riskLevel: "LOW",
          points: []
      };
  }
};
