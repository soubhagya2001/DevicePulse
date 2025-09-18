const AIService = require("../services/aiService");

const ai = new AIService(`
    You are an AI assistant that generates chart configs for **Recharts** (not Chart.js).
    Rules:
    - Always return valid JSON only.
    - Format must be:
      {
        graphType: "bar" | "line" | "pie",
        tags: string[],
        title: string
      }
    - Do not include datasets, labels, options, or Chart.js-specific fields.
    `);
    

    exports.generateGraphConfig = async (query, tags) => {
        const prompt = `
      User wants to create a chart with tags: ${tags.join(", ")}.
      Instruction: ${query}.
      Return only Recharts JSON config in the format:
      { graphType: "bar"|"line"|"pie", tags: string[], title: string }
      `;
      
        const response = await ai.model.generateContent(prompt);
        let config = response.response.text().trim();
        config = config.replace(/```json/gi, "").replace(/```/g, "").trim();
      
        let parsed = JSON.parse(config);
      
        // ✅ Fix mismatched fields if AI returned Chart.js format
        if (parsed.type && !parsed.graphType) {
          parsed.graphType = parsed.type;
          delete parsed.type;
        }
        if (!parsed.tags && parsed.data?.datasets) {
          parsed.tags = parsed.data.datasets.map(d => d.label);
        }
      
        return parsed;
      };
      
