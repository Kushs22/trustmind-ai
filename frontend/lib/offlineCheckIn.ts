import { NextResponse } from "next/server";

const SAFETY_NOTE =
  "This tool provides wellbeing support information and should not be considered a medical diagnosis. This tool should not replace qualified healthcare professionals.";

const DEFAULT_NEXT_STEPS = [
  "If it helps, talk with someone you trust about how you're feeling",
  "Look at NHS, Mind, or Samaritans if you want extra support",
  "Reach out for professional support if things feel heavier or worsen",
];

const SUPPORT_RESOURCES = [
  {
    name: "Samaritans",
    description: "24/7 listening support if you are struggling to cope.",
    contact: "Call 116 123 (UK & ROI)",
    url: "https://www.samaritans.org/",
  },
  {
    name: "NHS Mental Health",
    description: "NHS guidance on where to get urgent help for mental health.",
    contact: "NHS 111 (option 2) for urgent mental health support in England",
    url: "https://www.nhs.uk/nhs-services/mental-health-services/where-to-get-urgent-help-for-mental-health/",
  },
  {
    name: "Mind",
    description: "Information and support for anyone experiencing a mental health problem.",
    contact: "Infoline 0300 123 3393 (Mon–Fri, 9am–6pm)",
    url: "https://www.mind.org.uk/",
  },
];

const THEMES: Array<{ label: string; cues: string[] }> = [
  {
    label: "self-harm / suicidal crisis signs",
    cues: [
      "suicide",
      "suicidal",
      "kill myself",
      "end my life",
      "want to die",
      "self harm",
      "self-harm",
      "hurt myself",
    ],
  },
  {
    label: "anxiety / worry",
    cues: ["anxious", "anxiety", "worried", "worry", "nervous", "on edge"],
  },
  {
    label: "panic-like symptoms",
    cues: ["panic", "can't breathe", "cant breathe", "heart racing"],
  },
  {
    label: "low mood / depressive signs",
    cues: ["depressed", "depression", "hopeless", "worthless", "empty", "numb", "sad"],
  },
  {
    label: "stress / burnout",
    cues: ["burnout", "overwhelmed", "stressed", "stress", "exhausted", "pressure"],
  },
  {
    label: "sleep disruption",
    cues: ["insomnia", "can't sleep", "cant sleep", "nightmares", "tired"],
  },
];

function detectThemes(text: string): string[] {
  const lower = text.toLowerCase();
  return THEMES.filter((theme) =>
    theme.cues.some((cue) => lower.includes(cue)),
  ).map((theme) => theme.label);
}

function combinedText(body: Record<string, unknown>): string {
  const parts = [
    body.typed_text,
    body.text,
    body.speech_transcript,
    body.message,
  ]
    .map((value) => (typeof value === "string" ? value.trim() : ""))
    .filter(Boolean);
  return parts.join(" ");
}

export function fallbackHealth() {
  return NextResponse.json({
    status: "ok",
    version: "fallback-1",
    mode: "vercel-fallback",
    backend: "paused",
  });
}

export function fallbackAnonymous() {
  return NextResponse.json({
    access_token: `demo.${Date.now()}`,
    token_type: "bearer",
    user_id: "demo-anonymous",
    is_anonymous: true,
  });
}

export function fallbackAnalyse(body: Record<string, unknown>) {
  const text = combinedText(body) || "a short check-in";
  const themes = detectThemes(text);
  const crisis = themes.some((theme) => theme.includes("crisis"));

  if (crisis) {
    return NextResponse.json({
      id: null,
      status: "abstained",
      prediction: null,
      confidence: 0.62,
      reasoning:
        "I'm really sorry you're feeling this way. We've prioritised support options so you can reach someone who can help right now.",
      sources: [],
      message:
        "We've prioritised support options for you rather than a labelled assessment.",
      pipeline_used: "keyword_fallback",
      support_resources: SUPPORT_RESOURCES,
      disclaimer: SAFETY_NOTE,
      privacy_notice:
        "No unnecessary storage of personal text. Raw check-in text is only saved when you explicitly opt in and disable private mode.",
      human_oversight:
        "This tool should not replace qualified healthcare professionals.",
      concern_level: "High",
      ai_confidence: "62%",
      uncertainty_level: "Medium",
      grounding_status: "Crisis support resources recommended",
      abstention_status: "Abstention triggered — no clinical prediction",
      explanation:
        "I'm really sorry you're feeling this way. You're not alone, and reaching out matters. TrustMind AI can't provide crisis counselling — please use the urgent support options below.",
      safe_next_steps: [
        "If you are in immediate danger, call 999 or go to A&E",
        "You can reach Samaritans on 116 123 (UK) any time — they're there to listen",
        "Please speak to someone you trust, or a local support service",
      ],
      safety_note: SAFETY_NOTE,
      early_signs: themes,
      saved_to_history: false,
      safety_triggered: true,
      support_urgency: 90,
      support_urgency_band: "urgent",
      support_urgency_uncertain: false,
      llm_provider: "fallback",
    });
  }

  const n = themes.length;
  const concern = n >= 3 ? "Moderate" : "Low";
  const confidence = n >= 3 ? 0.74 : n >= 1 ? 0.78 : 0.85;
  const explanation =
    n >= 1
      ? `It sounds like you may be noticing some early wellbeing themes (${themes.join(", ")}). Be kind to yourself — a short break or talking with someone you trust can help. This isn't a diagnosis.`
      : "From what you've shared, there aren't strong early distress themes coming through. You're welcome to check in again anytime if how you feel changes.";

  return NextResponse.json({
    id: null,
    status: "accepted",
    prediction: n ? themes[0] : null,
    prediction_display: n ? themes[0] : "General check-in",
    confidence,
    reasoning: explanation,
    sources: [],
    pipeline_used: "keyword_fallback",
    support_resources: SUPPORT_RESOURCES,
    disclaimer: SAFETY_NOTE,
    privacy_notice:
      "No unnecessary storage of personal text. Raw check-in text is only saved when you explicitly opt in and disable private mode.",
    human_oversight:
      "This tool should not replace qualified healthcare professionals.",
    concern_level: concern,
    ai_confidence: `${Math.round(confidence * 100)}%`,
    uncertainty_level: n ? "Medium" : "Low",
    grounding_status: "Early-sign wellbeing assessment (keyword fallback)",
    abstention_status: "Prediction accepted",
    explanation,
    safe_next_steps: DEFAULT_NEXT_STEPS,
    safety_note: SAFETY_NOTE,
    early_signs: themes,
    saved_to_history: false,
    safety_triggered: false,
    support_urgency: n >= 3 ? 55 : 25,
    support_urgency_band: n >= 3 ? "moderate" : "low",
    support_urgency_uncertain: false,
    llm_provider: "fallback",
  });
}

export function fallbackChat(body: Record<string, unknown>) {
  const message = combinedText(body) || "thanks for checking in";
  const reply = `Thank you for staying with this. I heard: “${message.slice(0, 180)}”. This is still a non-diagnostic check-in. If you want more support, Samaritans (116 123) and Get help now are here. What would feel most useful to talk through next?`;
  const history = Array.isArray(body.history) ? body.history : [];
  return NextResponse.json({
    check_in_id: null,
    reply,
    safety_triggered: false,
    support_resources: SUPPORT_RESOURCES,
    messages: [
      ...history,
      { role: "user", content: message },
      { role: "assistant", content: reply },
    ],
    persisted: false,
  });
}

export function tryOfflineFallback(
  method: string,
  backendPath: string,
  body: Record<string, unknown> | null,
): NextResponse | null {
  if (backendPath === "/health" || backendPath === "/warmup") {
    return fallbackHealth();
  }
  if (method === "POST" && backendPath === "/api/v1/auth/anonymous") {
    return fallbackAnonymous();
  }
  if (method === "POST" && backendPath === "/api/v1/analyse") {
    return fallbackAnalyse(body || {});
  }
  if (method === "POST" && backendPath === "/api/v1/chat/follow-up") {
    return fallbackChat(body || {});
  }
  return null;
}
