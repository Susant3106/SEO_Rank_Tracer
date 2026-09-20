import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
});

const seoAnalysisSchema = {
    type: Type.OBJECT,
    properties: {
        overallScore: { type: Type.INTEGER },
        categories: {
            type: Type.OBJECT,
            properties: {
                seo: { type: Type.INTEGER },
                performance: { type: Type.INTEGER },
                accessibility: { type: Type.INTEGER },
                bestPractices: { type: Type.INTEGER },
            },
            required: ["seo", "performance", "accessibility", "bestPractices"],
        },
        keywords: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    word: { type: Type.STRING },
                    count: { type: Type.INTEGER },
                    density: { type: Type.NUMBER },
                },
                required: ["word", "count", "density"],
            },
        },
        issues: {
            type: Type.ARRAY,
            items: {
                type: Type.OBJECT,
                properties: {
                    severity: {
                        type: Type.STRING,
                        enum: ["critical", "warning", "info"],
                    },
                    category: { type: Type.STRING },
                    message: { type: Type.STRING },
                    recommendation: { type: Type.STRING },
                },
                required: [
                    "severity",
                    "category",
                    "message",
                    "recommendation",
                ],
            },
        },
    },
    required: ["overallScore", "categories", "keywords", "issues"],
};

export async function analyzeSeoData(scrapedData) {
    try {
        const prompt = `You are a professional Senior SEO Auditor.

        Analyze the following website and return ONLY valid JSON matching the provided schema.
        
        Score websites like professional SEO tools (Ahrefs, Semrush, Lighthouse, Screaming Frog).
        
        ==========================
        SCORING RULES
        ==========================
        
        SEO (0-100)
        +15 Title exists
        +10 Title length between 50-60 characters
        +15 Meta description exists
        +10 Meta description between 140-160 characters
        +10 Exactly one H1
        +10 Canonical tag exists
        +5 Viewport meta exists
        +5 Charset exists
        +10 Open Graph tags exist
        +5 Twitter Card exists
        +5 Internal links >10
        
        Deduct:
        -1 for every image missing alt text (maximum -15)
        -10 if no title
        -10 if no description
        -10 if multiple H1 tags
        
        Performance (0-100)
        
        Load time:
        <1500ms = 100
        1500-2500ms = 95
        2500-3500ms = 85
        3500-5000ms = 70
        >5000ms = 50
        
        Page size:
        <2MB no deduction
        2-5MB deduct 10
        >5MB deduct 20
        
        Accessibility (0-100)
        
        Start from 100
        
        Deduct:
        -1 for every image without alt (max 20)
        -10 if no viewport
        -10 if no H1
        -5 if heading hierarchy is poor
        
        Best Practices (0-100)
        
        HTTPS = good
        Canonical = good
        Open Graph = good
        Charset = good
        
        Do NOT heavily penalize:
        - Empty robots meta tag
        - Decorative images
        
        Overall Score
        
        Calculate using
        
        SEO × 40%
        Performance × 25%
        Accessibility × 20%
        Best Practices × 15%
        
        Professional websites like:
        
        GitHub
        Google
        Stripe
        Cloudflare
        Vercel
        
        should normally score above 90 unless there are significant SEO issues.
        
        ==========================
        
        Website URL:
        ${scrapedData.url}
        
        Load Time:
        ${scrapedData.loadTime} ms
        
        Status Code:
        ${scrapedData.statusCode}
        
        Page Size:
        ${Math.round(scrapedData.pageSize / 1024)} KB
        
        Word Count:
        ${scrapedData.wordCount}
        
        META DATA
        
        Title:
        ${scrapedData.metaData.title}
        
        Description:
        ${scrapedData.metaData.description}
        
        Canonical:
        ${scrapedData.metaData.canonical}
        
        Robots:
        ${scrapedData.metaData.robots}
        
        OG Title:
        ${scrapedData.metaData.ogTitle}
        
        OG Description:
        ${scrapedData.metaData.ogDescription}
        
        OG Image:
        ${scrapedData.metaData.ogImage}
        
        Twitter Card:
        ${scrapedData.metaData.twitterCard}
        
        Viewport:
        ${scrapedData.metaData.viewport}
        
        Charset:
        ${scrapedData.metaData.charset}
        
        HEADINGS
        
        H1:
        ${scrapedData.headings.h1}
        
        H1 Text:
        ${JSON.stringify(scrapedData.headings.h1Texts)}
        
        H2:
        ${scrapedData.headings.h2}
        
        H3:
        ${scrapedData.headings.h3}
        
        H4:
        ${scrapedData.headings.h4}
        
        H5:
        ${scrapedData.headings.h5}
        
        H6:
        ${scrapedData.headings.h6}
        
        LINKS
        
        Internal:
        ${scrapedData.links.internal}
        
        External:
        ${scrapedData.links.external}
        
        Total:
        ${scrapedData.links.total}
        
        IMAGES
        
        Total:
        ${scrapedData.images.total}
        
        Missing Alt:
        ${scrapedData.images.missingAlt}
        
        With Alt:
        ${scrapedData.images.withAlt}
        
        CONTENT
        
        ${scrapedData.bodyText.substring(0,3000)}
        
        Return ONLY valid JSON matching the response schema.
        `;
        console.log("========== CALLING GEMINI ==========");

        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: seoAnalysisSchema,
            },
        });

        console.log("========== GEMINI RESPONSE ==========");
        console.log(response);

        const text =
            response.text ||
            response.candidates?.[0]?.content?.parts?.[0]?.text;

        console.log("========== RAW TEXT ==========");
        console.log(text);

        const analysis = JSON.parse(text);

        return {
            success: true,
            data: analysis,
        };
    } catch (error) {
        console.error("\n========== GEMINI ERROR ==========");
        console.error(error);
        console.error("==================================\n");

        return {
            success: false,
            error: error.message,
        };
    }
}