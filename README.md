# Halden Roasters: AI support chatbot demo

A small demo coffee shop (shop page and help page) with an AI support assistant in a chat bubble. Built by Syncoria as a portfolio demo. The store, orders and emails are sample data, and checkout is disabled.

## What the assistant does
- Answers only from the help-center articles and cites them (`[KB-03]`)
- Looks up orders only after the email matches the order number
- Hands off to a human with a ticket (summary, priority, reason) when the customer asks for a person, is frustrated, reports a damaged item, or the bot doesn't know
- "How it works" button in the chat shows each step: search results, tool calls, decision, engine

## Project structure
```
public/                 static site (served by Vercel)
  index.html            shop page
  help.html             FAQ + order tracking
  widget/chat-widget.js drop-in chat widget (one <script> tag on any site)
api/chat.js             serverless endpoint: picks the engine, runs tools
lib/bot.js              knowledge base, orders, search, tools, built-in engine
dev-server.mjs          local preview: npm run dev → http://localhost:3000
n8n/                    n8n workflow (AI Agent + Airtable tools) and SETUP.md
```

## Engines (set in Vercel → Settings → Environment Variables)
| Variable | Engine |
|---|---|
| none | Built-in search + rules engine. Works with no key and costs nothing. |
| `OPENAI_API_KEY` (+ `OPENAI_MODEL`) | OpenAI with function calling |
| `ANTHROPIC_API_KEY` (+ `ANTHROPIC_MODEL`) | Claude with tool use |
| `N8N_WEBHOOK_URL` | Forwards the conversation to the n8n workflow in `/n8n` (current demo setup, see `n8n/SETUP.md`) |
| `N8N_WEBHOOK_SECRET` | Optional shared secret sent as `x-webhook-secret` |
| `CHAT_ENGINE` | Force one: `builtin`, `openai`, `anthropic`, `n8n` |
| `TICKET_WEBHOOK_URL` | Optional: every handoff ticket is POSTed here (n8n, Make, Zapier, Slack, Airtable, helpdesk) |

If the AI engine fails, the API falls back to the built-in engine, so the demo never shows an error.

## Add the widget to any website
```html
<script src="https://YOUR-DEPLOYMENT.vercel.app/widget/chat-widget.js"
        data-api="https://YOUR-DEPLOYMENT.vercel.app/api/chat"
        data-brand="Your Shop" data-color="#c8102e" defer></script>
```
CORS is open by default. Set `ALLOWED_ORIGIN` to the client's domain to restrict it.

## Deploy
Push to GitHub, import the repo in Vercel (no build settings needed), and every push redeploys automatically.
