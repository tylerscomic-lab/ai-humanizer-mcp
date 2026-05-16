import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';
import Groq from 'groq-sdk';
import http from 'http';

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const MODEL = 'llama-3.3-70b-versatile';

async function ask(prompt, temperature = 0.8) {
  const res = await groq.chat.completions.create({
    model: MODEL,
    messages: [{ role: 'user', content: prompt }],
    temperature,
    max_tokens: 2000,
  });
  return res.choices[0].message.content;
}

const server = new McpServer({ name: 'ai-humanizer', version: '1.0.0' });

const ToneSchema = z.enum(['casual', 'professional', 'friendly', 'direct', 'storytelling']).optional().default('casual');

server.registerTool('humanize_text', {
  description: 'Rewrite AI-generated text to sound natural and human. Removes robotic patterns, filler phrases, and AI tells.',
  inputSchema: z.object({
    text: z.string().describe('The AI-generated text to humanize'),
    tone: ToneSchema.describe('Desired tone: casual, professional, friendly, direct, storytelling'),
    context: z.enum(['social_post', 'email', 'blog', 'ad_copy', 'cold_outreach', 'product_description']).optional().default('social_post').describe('Where this text will be used'),
    preserve_length: z.boolean().optional().default(false).describe('Keep roughly the same length (default: trim unnecessary fluff)'),
  }),
}, async ({ text, tone, context, preserve_length }) => {
  const result = await ask(`You are an expert copywriter who makes AI text sound authentically human.

Rewrite this text for ${context} in a ${tone} tone:
---
${text}
---

Rules:
- Remove ALL AI tells: "delve", "tapestry", "it's worth noting", "in today's world", "leverage", "game-changer", "revolutionize", "I cannot stress enough", "at the end of the day", "in conclusion", "I hope this helps"
- Remove filler openers: "Certainly!", "Great question!", "Absolutely!", "Of course!"
- Vary sentence length naturally — short punchy sentences mixed with longer ones
- Use contractions (it's, you're, don't, can't) unless context is formal
- Specific over vague — replace "many people" with an actual number or specific group if possible
- Start sentences with "I", "You", "We" or action verbs, not "The fact that" or "It is"
- ${preserve_length ? 'Keep roughly the same length.' : 'Cut unnecessary words. Shorter is more human.'}
- For social posts: casual, punchy, one idea per sentence
- For email: conversational but purposeful
- For blog: natural flow, like you're explaining to a smart friend

Output ONLY the rewritten text, no explanation, no "Here is the rewritten version:".`);
  return { content: [{ type: 'text', text: result }] };
});

server.registerTool('detect_ai_patterns', {
  description: 'Scan text for AI-generated patterns and phrases. Returns a list of specific issues found and a human-ness score.',
  inputSchema: z.object({
    text: z.string().describe('Text to analyze'),
  }),
}, async ({ text }) => {
  const result = await ask(`You are an AI detection expert. Analyze this text for AI-generated patterns:

---
${text}
---

Return:
1. HUMAN-NESS SCORE: X/10 (10 = totally human, 1 = obviously AI)
2. AI TELLS FOUND: List each specific phrase or pattern that screams AI, with the exact quote and why it's a tell
3. STRUCTURAL ISSUES: Sentence structure problems (too uniform, too formal, passive voice overuse, etc.)
4. QUICK FIXES: The 3 most impactful changes to make it sound human

Be specific. Quote the actual text. Don't be vague.`, 0.3);
  return { content: [{ type: 'text', text: result }] };
});

server.registerTool('humanize_batch', {
  description: 'Humanize multiple short texts at once — great for social media posts, email subject lines, or ad variations.',
  inputSchema: z.object({
    texts: z.array(z.string()).min(1).max(10).describe('Array of texts to humanize (max 10)'),
    tone: ToneSchema,
    context: z.enum(['social_post', 'email_subject', 'ad_copy', 'headline', 'cta']).optional().default('social_post'),
  }),
}, async ({ texts, tone, context }) => {
  const result = await ask(`You are a copywriter humanizing AI-generated ${context} text. Rewrite each numbered item to sound natural and human in a ${tone} tone.

Remove all AI tells, filler phrases, and robotic patterns. Be concise and punchy.

${texts.map((t, i) => `${i + 1}. ${t}`).join('\n')}

Output each rewritten version numbered the same way. Only output the rewrites, no explanations.`);
  return { content: [{ type: 'text', text: result }] };
});

server.registerTool('rewrite_for_platform', {
  description: 'Rewrite content specifically optimized for a platform: Twitter/X, LinkedIn, Reddit, cold email, or Product Hunt.',
  inputSchema: z.object({
    text: z.string().describe('Source content to adapt'),
    platform: z.enum(['twitter', 'linkedin', 'reddit', 'cold_email', 'product_hunt', 'hacker_news']),
    author_voice: z.string().optional().describe('Describe the author voice, e.g. "blunt ex-engineer", "enthusiastic indie founder", "dry humor developer"'),
  }),
}, async ({ text, platform, author_voice }) => {
  const platformGuides = {
    twitter: 'Short, punchy, no hashtags unless trending, hook in first 5 words, thread if needed',
    linkedin: 'Short paragraphs, one sentence per line, personal story angle, subtle CTA',
    reddit: 'Casual, transparent about being a founder, value-first, no marketing speak',
    cold_email: 'Under 100 words, one clear ask, personalized opener, no "I hope this email finds you well"',
    product_hunt: 'Direct, benefit-focused, first-person, mention the problem solved clearly',
    hacker_news: 'Technical, humble, "Show HN:" format, no hype, invite critique',
  };

  const result = await ask(`You are a platform-native copywriter. Rewrite this content for ${platform}.

Platform rules: ${platformGuides[platform]}
${author_voice ? `Author voice: ${author_voice}` : ''}

Source content:
---
${text}
---

Rewrite it to feel completely native to ${platform}. Output ONLY the rewritten content.`);
  return { content: [{ type: 'text', text: result }] };
});

const PORT = process.env.PORT || 8080;
const httpServer = http.createServer(async (req, res) => {
  if (req.url === '/health') { res.writeHead(200); res.end('ok'); return; }
  if (req.url === '/' || req.url?.startsWith('/mcp')) {
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    res.on('close', () => transport.close());
    await server.connect(transport);
    await transport.handleRequest(req, res);
    return;
  }
  res.writeHead(404); res.end();
});
httpServer.listen(PORT, () => console.log(`AI Humanizer MCP running on port ${PORT}`));
