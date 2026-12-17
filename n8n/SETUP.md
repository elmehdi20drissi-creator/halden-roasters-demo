# n8n setup (about 10 minutes)

The demo data lives in the Airtable base **Halden Roasters Support Bot (demo)**:
- **Orders**: 5 sample orders the bot can look up (only when order number + email match)
- **Help Articles**: the knowledge base. Edit an answer and the bot uses it on the next message
- **Tickets**: every handoff to a human lands here with a summary

## 1. Import the workflow
n8n → **Workflows → Import from file** → `n8n/halden-support-workflow.json`

## 2. Add credentials
- **Airtable**: create a personal access token at airtable.com/create/tokens with scopes
  `data.records:read`, `data.records:write`, `schema.bases:read` and access to the base above.
  Select it in the 4 Airtable nodes (`get_help_articles`, `lookup_order`, `create_ticket`, `Get Articles`).
- **OpenAI**: add your API key in the *OpenAI Chat Model* node.
  To use Claude, Mistral or Gemini instead, replace only that node.

## 3. Test inside n8n
Open the webhook node, click **Listen for test event**, then from a terminal:
```
curl -X POST "<TEST URL>" -H "content-type: application/json" \
  -d '{"chatInput":"Where is HR-2051? lea.martin@example.com","sessionId":"test1"}'
```
You should get `{"output":"...","steps":[...]}`.

## 4. Connect the website
1. Activate the workflow.
2. Copy the **Production URL** of **Chat Webhook** → Vercel → Settings → Environment Variables → `N8N_WEBHOOK_URL`.
3. Copy the **Production URL** of **FAQ Webhook** → `N8N_FAQ_URL` (the help page lists the articles from Airtable).
4. Redeploy (Deployments → ⋯ → Redeploy).
   If n8n is down, the chat shows a polite "unavailable, email us" message.

## Optional: lock the webhook
Set `N8N_WEBHOOK_SECRET` in Vercel; the site sends it as the `x-webhook-secret` header.
In the webhook node choose **Authentication → Header Auth** with name `x-webhook-secret` and the same value.

## Questions to try
- Where is my order HR-2051? My email is lea.martin@example.com
- Can I return order HR-2047? tom.becker@example.com
- Where is HR-2039? (then: james.ward@example.com) → customs, creates a ticket
- My grinder arrived broken → creates a high-priority ticket
- Do you sell green unroasted beans? → says it doesn't know, offers a person
