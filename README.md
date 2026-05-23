# ai-humanizer-mcp

AI text humanizer MCP server. Transform AI-generated content into natural, human-sounding writing that bypasses AI detectors — natively inside Claude, Cursor, Windsurf, or any MCP-compatible AI client.

**Live on MCPize:** [mcpize.com/mcp/ai-humanizer-mcp](https://mcpize.com/mcp/ai-humanizer-mcp)

---

## Tools

| Tool | Description |
|------|-------------|
| `humanize_text` | Rewrite AI-generated content to sound natural, varied, and human-authored |
| `adjust_writing_style` | Adapt text to match a specific writing style, voice, or persona |
| `remove_ai_patterns` | Identify and remove common AI writing patterns (hedging, repetition, overly formal phrasing) |
| `add_personality` | Inject authentic voice, humor, and perspective into flat or generic content |

---

## Usage

Use via MCPize gateway (no local setup required):

```json
{
  "mcpServers": {
    "ai-humanizer": {
      "url": "https://ai-humanizer-mcp.mcpize.run/mcp",
      "headers": {
        "Authorization": "Bearer YOUR_MCPIZE_API_KEY"
      }
    }
  }
}
```

Or run locally:

```bash
git clone https://github.com/tylerscomic-lab/ai-humanizer-mcp
cd ai-humanizer-mcp
npm install
GROQ_API_KEY=your_key node server.js
```

---

## Examples

```
humanize_text(
  text: "In today's rapidly evolving digital landscape, leveraging cutting-edge AI solutions is paramount for businesses seeking to optimize their operational efficiency...",
  target_style: "casual professional",
  preserve_meaning: true
)

adjust_writing_style(
  text: "Our product has many features that help users.",
  target_style: "Paul Graham essays",
  voice_attributes: "direct, contrarian, founder-focused"
)
```

---

## Pricing

Available on [MCPize marketplace](https://mcpize.com/mcp/ai-humanizer-mcp):
- **Free:** 20 requests/day
- **Pro:** $9.99/month — unlimited requests

---

## More MCP Servers

Browse the full suite: [mcpize.com](https://mcpize.com) | GitHub org: [github.com/tylerscomic-lab](https://github.com/tylerscomic-lab)
