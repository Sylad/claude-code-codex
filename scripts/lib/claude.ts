import Anthropic from "@anthropic-ai/sdk";

let client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!client) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error("ANTHROPIC_API_KEY env var missing");
    client = new Anthropic({ apiKey });
  }
  return client;
}

const MODEL = "claude-haiku-4-5-20251001";
// L102 : les résumés sont publiés sur /learning, où le site parle au lecteur. Le site tutoie (L18) :
// le prompt demande le tutoiement, jamais le vouvoiement ni une tournure impersonnelle pour l'éviter.
export const SYSTEM =
  "Tu es un curateur de contenu pour un codex Claude Code. Tu écris des résumés concis et factuels en FR pour des devs qui utilisent Claude Code au quotidien. Le site tutoie son lecteur : quand tu t'adresses à lui, c'est toujours par « tu » (ton, ta, tes, impératif en « tu »), jamais par « vous ».";

export const PROMPT_TEMPLATE = (
  title: string,
  source: string,
  content: string,
) => `Tu rédiges un résumé court (1 phrase, 140 caractères max, en FR) d'un post pour un codex Claude Code.

Source : ${source}
Titre : ${title}
Contenu :
${content.slice(0, 2000)}

Critères :
- 1 phrase, max 140 caractères
- Centrer sur la valeur pour un dev qui utilise Claude Code, l'API Anthropic, MCP, ou les agents
- Si le contenu n'est pas lié à Claude / agents IA / Claude Code / LLM tooling, retourne exactement "[off-topic]"
- Pas de blabla "ce post explique…", aller direct au point
- Pas de markdown, pas de guillemets externes
- Tutoiement : si le résumé s'adresse au lecteur, il le tutoie (« tes données », « ton code », « Utilise… », « Note-le »), jamais « vous », « votre », « vos » ni un verbe en -ez (« Utilisez », « N'hésitez pas »). Si l'article vouvoie, reformule au tutoiement.

Résumé :`;

export async function summarize(
  title: string,
  source: string,
  content: string,
): Promise<string> {
  const message = await getClient().messages.create({
    model: MODEL,
    max_tokens: 200,
    system: SYSTEM,
    messages: [{ role: "user", content: PROMPT_TEMPLATE(title, source, content) }],
  });

  const text = message.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();

  return text.replace(/^["']|["']$/g, "").trim();
}
