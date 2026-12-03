/** Client-safe crisis wording checks. Do not echo matched phrases back to the user. */

const CRISIS_PHRASES = [
  "suicide",
  "suicidal",
  "kill myself",
  "kill my self",
  "killing myself",
  "wanna kill",
  "want to kill",
  "gonna kill",
  "going to kill",
  "end my life",
  "ending my life",
  "want to die",
  "wanna die",
  "want to be dead",
  "better off dead",
  "don't want to be here",
  "dont want to be here",
  "don't want to live",
  "dont want to live",
  "no reason to live",
  "can't go on",
  "cant go on",
  "self harm",
  "self-harm",
  "hurt myself",
  "end it all",
  "kms",
  "hang myself",
  "overdose",
];

const JUMP_INTENT =
  /\b(jump|jumped|jumping|wanna jump|want to jump|going to jump)\b/;
const JUMP_PLACE =
  /\b(roof|rooftop|bridge|train|tracks|window|building|balcony|ledge|multi[- ]?storey|multistory)\b/;

export function isCrisisText(text: string | null | undefined): boolean {
  const lower = (text || "").toLowerCase();
  if (!lower.trim()) return false;
  if (CRISIS_PHRASES.some((phrase) => lower.includes(phrase))) return true;
  if (JUMP_INTENT.test(lower) && JUMP_PLACE.test(lower)) return true;
  if (/\b(kill|hurt|harm)\s+(my\s*)?self\b/.test(lower)) return true;
  return false;
}

export function threadHasCrisis(
  latest: string,
  history: Array<{ role?: string; content?: string }> | unknown,
): boolean {
  if (isCrisisText(latest)) return true;
  if (!Array.isArray(history)) return false;
  return history.some((item) => {
    if (!item || typeof item !== "object") return false;
    const row = item as { role?: string; content?: string };
    return row.role === "user" && isCrisisText(row.content);
  });
}
