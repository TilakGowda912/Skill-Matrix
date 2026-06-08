const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

// We will default to a mock response if no API key is provided for the demo
const getAiRecommendations = async (analysisData) => {
  if (!process.env.GEMINI_API_KEY) {
    console.log("No GEMINI_API_KEY found. Returning mock recommendations.");
    
    let teamReports = '';
    if (analysisData.teamStats && analysisData.teamStats.length > 0) {
      teamReports = `
### 👥 Team-by-Team Capabilities Report
${analysisData.teamStats.map(ts => {
  const cleanWeakness = ts.weaknesses.length > 0 ? ts.weaknesses[0].split(' (')[0] : '';
  return `
#### **${ts.teamName}** (${ts.memberCount} members)
* **Assigned Project:** ${ts.projectName ? `**${ts.projectName}**` : '*None Assigned*'}
* **Project-Aligned Strengths:**
  ${ts.strengths.length > 0 ? ts.strengths.map(s => `- ${s}`).join('\n  ') : '- *No project-aligned strengths identified yet*'}
* **Upskilling Gaps:**
  ${ts.weaknesses.length > 0 ? ts.weaknesses.map(w => `- ${w}`).join('\n  ') : '- *No upskilling gaps relative to project requirements*'}
* **Upskilling Strategy:** ${
  ts.weaknesses.length > 0 
    ? `Host targeted upskilling cohorts for **${cleanWeakness}** to close project proficiency gaps.` 
    : 'Maintain excellence and cross-train team members on bleeding-edge tech trends.'
}
`;
}).join('\n')}
`;
    }

    return `### Strategic Workforce Insights & Capability Report
    
Based on organizational talent assessment:

**Strengths:** The global workforce is strong in ${analysisData.strengths.slice(0, 2).map(s => s.skill).join(', ')}.
**Weaknesses:** We need to focus globally on improving ${analysisData.weaknesses.slice(0, 2).map(w => w.skill).join(', ')}.
**Dependencies:** High dependency risk around ${analysisData.dependencies.slice(0, 2).map(d => d.skill).join(', ')} (only one expert logged).
${teamReports}
**Action Plan:**
1. Cross-train junior members on **${analysisData.dependencies[0]?.skill || 'critical skills'}** to mitigate single-point dependency risks.
2. Launch targeted training cohorts for **${analysisData.weaknesses[0]?.skill || 'weak skills'}** to elevate organizational capability baseline.
`;
  }

  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-pro' });

    const prompt = `
    You are an expert HR and Workforce Planning Consultant. 
    Analyze the following team capabilities and skills data and provide actionable training recommendations, upskilling paths, and team capability summaries.
    
    Data Summary:
    Global Strengths: ${JSON.stringify(analysisData.strengths)}
    Global Weaknesses: ${JSON.stringify(analysisData.weaknesses)}
    Global Single-Point Dependencies: ${JSON.stringify(analysisData.dependencies)}
    
    Team-by-Team Capability Analysis:
    ${JSON.stringify(analysisData.teamStats)}

    Please provide a concise, structured markdown report with:
    1. A brief summary of global capabilities.
    2. Specific upskilling paths to address global weaknesses and single-point dependencies.
    3. A detailed **Team-by-Team Capabilities Report** outlining specific strengths, weaknesses, and custom action plans for each team in the organization.
    `;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error("Error generating AI content:", error);
    return "Error generating recommendations. Please try again later.";
  }
};

module.exports = { getAiRecommendations };
