// @ts-nocheck
import { GoogleGenAI, Type } from "@google/genai";

interface Env {
    API_KEY: string;
}

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function retryWithBackoff<T>(fn: () => Promise<T>, retries = 3, delay = 1000, jitter = 200): Promise<T> {
    let lastError: Error | undefined;
    for (let i = 0; i < retries; i++) {
        try {
            return await fn();
        } catch (error: any) {
            lastError = error;
            if (error.toString().includes('429') || error.toString().includes('RESOURCE_EXHAUSTED')) {
                if (i < retries - 1) {
                    const backoffDelay = delay * Math.pow(2, i) + Math.random() * jitter;
                    await sleep(backoffDelay);
                }
            } else {
                throw error;
            }
        }
    }
    throw lastError;
}

export const onRequestPost: any = async (context: any) => {
    const { request, env } = context;

    if (!env.API_KEY) {
        return new Response(JSON.stringify({ error: "API_KEY not configured on server" }), { status: 500, headers: { 'Content-Type': 'application/json' } });
    }

    const ai = new GoogleGenAI({ apiKey: env.API_KEY });

    try {
        const body = await request.json();
        const { action, payload } = body;

        if (action === "summarize") {
            const { title, content } = payload;
            const prompt = `
        請針對以下科技新聞文章，提供一段簡潔、中立的繁體中文摘要。
        請專注於關鍵資訊和發布的內容。

        標題: "${title}"
        
        文章內容: "${content}"

        摘要:
      `;
            const response = await retryWithBackoff(() => ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt,
            }));
            return new Response(JSON.stringify({ result: response.text?.trim() }), { headers: { 'Content-Type': 'application/json' } });
        }

        if (action === "translate") {
            const { title, description } = payload;
            const prompt = `Translate the following title and description to Traditional Chinese.
      Title: "${title}"
      Description: "${description}"
      `;
            const response = await retryWithBackoff(() => ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt,
                config: {
                    responseMimeType: "application/json",
                    responseSchema: {
                        type: Type.OBJECT,
                        properties: {
                            translatedTitle: { type: Type.STRING },
                            translatedDescription: { type: Type.STRING }
                        },
                        required: ['translatedTitle', 'translatedDescription']
                    },
                },
            }));
            return new Response(JSON.stringify({ result: JSON.parse(response.text?.trim() || '{}') }), { headers: { 'Content-Type': 'application/json' } });
        }

        if (action === "comprehensive") {
            const { rawFeeds } = payload;
            const feedContent = Object.entries(rawFeeds)
                .map(([sourceName, xml]) => `--- START ${sourceName} RSS --- \n${xml}\n--- END ${sourceName} RSS ---`)
                .join('\n\n');
            const prompt = `
          你是一位專業的科技新聞編輯。請分析以下來自多個來源的 RSS feed 內容（XML 格式）。
          你的任務是：
          1. 找出被兩個或更多新聞來源共同報導的關鍵新聞事件或主題。
          2. 針對每一個共同報導的事件，撰寫一段約 50-100 字的繁體中文摘要。摘要需中立、客觀地整合各方資訊。
          3. 彙整最多 5 個這樣的事件。如果沒有任何被重複報導的事件，則返回空陣列。
          4. 為每個事件摘要附上所有相關的原始文章連結與標題。

          請嚴格只根據我提供的 RSS 內容進行分析，不要添加外部資訊。

          RSS Feeds 內容:
          ${feedContent}
      `;
            const response = await retryWithBackoff(() => ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt,
                config: {
                    responseMimeType: "application/json",
                    responseSchema: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                summary: { type: Type.STRING },
                                links: {
                                    type: Type.ARRAY,
                                    items: {
                                        type: Type.OBJECT,
                                        properties: {
                                            title: { type: Type.STRING },
                                            url: { type: Type.STRING }
                                        },
                                        required: ['title', 'url']
                                    }
                                }
                            },
                            required: ['summary', 'links']
                        },
                    },
                },
            }));
            return new Response(JSON.stringify({ result: JSON.parse(response.text?.trim() || '[]') }), { headers: { 'Content-Type': 'application/json' } });
        }

        if (action === "zodiac_compatibility") {
            const prompt = `請以知性、感性且深入的語氣，分析「雙魚座女(MBTI是建築師)」與「處女男(MBTI是守衛者)」之間的感情合適度。
            請從以下幾個面向進行 500 字左右的詳細探討：
            1. 兩人性格上的互補與衝突點（結合星座與MBTI特質分析）
            2. 在愛情中如何互相吸引與相互支持
            3. 建議的相處之道與如何克服價值觀或性格上的磨合期
            請使用繁體中文，並加上適當的表情符號讓文字更有溫度。`;

            const response = await retryWithBackoff(() => ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt,
            }));
            return new Response(JSON.stringify({ result: response.text?.trim() }), { headers: { 'Content-Type': 'application/json' } });
        }

        return new Response(JSON.stringify({ error: "Invalid action" }), { status: 400, headers: { 'Content-Type': 'application/json' } });

    } catch (error: any) {
        console.error("Error processing request:", error);
        return new Response(JSON.stringify({ error: error.message || "Internal Server Error" }), { status: 500, headers: { 'Content-Type': 'application/json' } });
    }
};
