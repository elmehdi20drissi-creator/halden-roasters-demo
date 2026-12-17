# Halden Roasters: AI support chatbot demo (n8n)

A small demo coffee shop (shop page + help page) with an AI support assistant in a chat bubble.
Built by Syncoria as a portfolio demo. The store, orders and emails are sample data, and checkout is disabled.

## How it works
```
Website (Vercel)                 n8n                                   Airtable
chat bubble ──► /api/chat ──►  Chat Webhook ─► AI Agent ─► tools ──►  Help Articles / Orders / Tickets
help page   ──► /api/chat ──►  FAQ Webhook  ─► Get Articles ──────►  Help Articles
```
- **Website**: only shows the chat and the pages. No AI key and no business data in the code.
- **n8n**: the AI Agent (model, prompt, memory) and its 3 tools: `get_help_articles`, `lookup_order`, `create_ticket`.
- **Airtable**: the single source of data. Edit a help article and both the bot and the help page change immediately.

## What the assistant does
- Answers only from the help articles and cites them (`[KB-03]`)
- Shows an order only when the order number and the email match
- Hands off to a human by creating a ticket in Airtable (summary, priority, reason) when the customer asks for a person, is frustrated, reports a damaged item, or the bot doesn't know
- The "How it works" button in the chat shows each step the agent took

## Project structure
```
public/                 static site
  index.html            shop page
  help.html             FAQ (live from Airtable) + order tracking
  widget/chat-widget.js drop-in chat widget (one <script> tag on any site)
api/chat.js             thin proxy from the website to the n8n webhooks
n8n/                    workflow to import + SETUP.md
dev-server.mjs          local preview: N8N_WEBHOOK_URL=... npm run dev
```

## Vercel environment variables
| Variable | |
|---|---|
| `N8N_WEBHOOK_URL` | Production URL of the **Chat Webhook** node (required) |
| `N8N_FAQ_URL` | Production URL of the **FAQ Webhook** node (help page) |
| `N8N_WEBHOOK_SECRET` | Optional, sent as `x-webhook-secret` so only this site can call n8n |
| `ALLOWED_ORIGIN` | Optional, locks the API to one domain when the widget is embedded elsewhere |

If n8n doesn't answer, the chat shows a polite "unavailable, email us" message.

## Add the widget to any website
```html
<script src="https://YOUR-DEPLOYMENT.vercel.app/widget/chat-widget.js"
        data-api="https://YOUR-DEPLOYMENT.vercel.app/api/chat"
        data-brand="Your Shop" data-color="#c8102e" defer></script>
```

## Deploy
Push to GitHub, import the repo in Vercel (no build settings), set the variables above. Every push redeploys.
