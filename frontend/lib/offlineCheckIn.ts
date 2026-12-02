import { NextResponse } from "next/server";
import { retrieveGuidance, type GuidancePassage } from "@/lib/guidancePassages";

const SAFETY_NOTE =
  "This tool provides wellbeing support information and should not be considered a medical diagnosis. This tool should not replace qualified healthcare professionals.";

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

const THEMES: Array<{
  label: string;
  cues: string[];
  nextSteps: string[];
}> = [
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
    nextSteps: [
      "If you are in immediate danger, call 999 or go to A&E",
      "You can reach Samaritans on 116 123 (UK) any time — they're there to listen",
      "Please speak to someone you trust, or a local support service",
    ],
  },
  {
    label: "anxiety / worry",
    cues: ["anxious", "anxiety", "worried", "worry", "nervous", "on edge"],
    nextSteps: [
      "Name one task you can put down until tomorrow — university and work can wait a night",
      "Try a slow breathe-out longer than the breathe-in for a minute or two",
      "If this has lasted weeks, NHS talking therapies and your GP are free next steps",
    ],
  },
  {
    label: "panic-like symptoms",
    cues: ["panic", "can't breathe", "cant breathe", "heart racing"],
    nextSteps: [
      "Remind yourself a panic surge usually peaks and eases even though it feels dangerous",
      "Plant both feet, slow the out-breath, and stay where you are until it passes",
      "If attacks keep returning, ask a GP or NHS talking therapies about panic support",
    ],
  },
  {
    label: "low mood / depressive signs",
    cues: ["depressed", "depression", "hopeless", "worthless", "empty", "numb", "sad"],
    nextSteps: [
      "Keep one small daily anchor — food, a shower, or a short walk counts",
      "Tell one person you trust that things have felt heavy, even in a short message",
      "If low mood has lasted weeks, a GP visit is a reasonable next step — this is not weakness",
    ],
  },
  {
    label: "stress / burnout",
    cues: ["burnout", "overwhelmed", "stressed", "stress", "exhausted", "pressure"],
    nextSteps: [
      "Pick the one deadline or duty that actually has to happen today; park the rest",
      "Protect a short no-screen break — even ten minutes away from the task helps",
      "If stress is affecting sleep or study, NHS pages on stress and talking therapies can help",
    ],
  },
  {
    label: "sleep disruption",
    cues: ["insomnia", "can't sleep", "cant sleep", "nightmares", "tired", "sleep"],
    nextSteps: [
      "Keep a similar get-up time, even after a poor night",
      "Wind screens and caffeine down in the last hour before bed if you can",
      "If sleep problems last, mention them to a GP — they often travel with anxiety or low mood",
    ],
  },
];

function detectThemes(text: string) {
  const lower = text.toLowerCase();
  return THEMES.filter((theme) => theme.cues.some((cue) => lower.includes(cue)));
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

function clausesOf(text: string): string[] {
  return text
    .split(/[.!?;\n]+/)
    .map((part) => part.trim().replace(/^["'“”]+|["'“”]+$/g, ""))
    .filter((part) => part.length > 2)
    .slice(0, 6);
}

function acknowledge(text: string): string {
  const clauses = clausesOf(text);
  if (!clauses.length) {
    return "I'm here. I heard you, even in a few words, and I'm not going to rush you.";
  }
  if (clauses.length === 1) {
    return `I hear you. You told me “${clauses[0]},” and I want you to know I took that in — I'm not looking past it.`;
  }
  const listed = clauses.map((clause) => `“${clause}”`).join("; ");
  return `I hear you, and I'm holding all of it: ${listed}. I'm not going to pick only the easy part.`;
}

function lifeContext(text: string): string {
  const lower = text.toLowerCase();
  const bits: string[] = [];
  if (/universit|student|course|essay|exam|assignment|lectur|campus/.test(lower)) {
    bits.push("the weight of study and university");
  }
  if (/\bwork\b|job|shift|boss|office|colleague/.test(lower)) {
    bits.push("work");
  }
  if (/sleep|insomnia|awake|tired|night/.test(lower)) {
    bits.push("how rest has been slipping");
  }
  if (/friend|family|mum|dad|partner|lonely|alone/.test(lower)) {
    bits.push("the people around you");
  }
  if (/two weeks|2 weeks|few weeks|weeks|months|days/.test(lower)) {
    bits.push("how long this has already lasted");
  }
  if (!bits.length) {
    return "I notice you trusted me with something tender, even without spelling out every detail.";
  }
  return `I especially notice ${bits.join(", ")} — those are not small things, and I'm treating them as part of the whole picture.`;
}

function themeCare(labels: string[]): string {
  if (labels.some((label) => label.includes("crisis"))) {
    return "The most important thing I want to say, gently and clearly, is that you do not have to hold this alone tonight.";
  }
  if (labels.includes("low mood / depressive signs")) {
    return "When mood drops like this, I often hear people describe a heaviness that makes even ordinary days feel far away. I believe you. I'm not going to tell you to snap out of it.";
  }
  if (labels.includes("anxiety / worry")) {
    return "Anxiety can make the mind race ahead of the body — as if something bad is already on its way. I hear that tension, and I want to slow down with you rather than rush you.";
  }
  if (labels.includes("panic-like symptoms")) {
    return "Those body surges can feel terrifying even when they pass. I'm with you in how frightening that is, and I want to remind you that a panic wave is usually a peak, not a verdict.";
  }
  if (labels.includes("stress / burnout")) {
    return "It sounds as if the load has been bigger than the room you have to carry it. I don't see that as failure. I see someone who has been trying for a long time.";
  }
  if (labels.includes("sleep disruption")) {
    return "When sleep frays, everything else can feel sharper the next day. I'm holding that tiredness with you, not treating it as an afterthought.";
  }
  return "Whatever name we put on this, I want you to know I am listening as a careful companion, not as someone here to judge or to diagnose you.";
}

function composeQuickReply(text: string, labels: string[]): string {
  return [
    acknowledge(text),
    lifeContext(text),
    themeCare(labels),
    "I'm not here to fix you or to put a name on you. I just want you to feel met — as if we were sitting together and I had time.",
    "If you want, tell me a little more about what's been sitting heaviest. I'll stay with you.",
  ].join("\n\n");
}

function composeGroundedReply(
  text: string,
  labels: string[],
  _passages: GuidancePassage[],
): string {
  const extra = labels.includes("stress / burnout")
    ? "When I stay with how stretched you sound, I keep thinking about one kind thing: you don't have to finish the whole load today. If you can put one task down, or take ten quiet minutes, that isn't giving up — that's you looking after yourself."
    : labels.includes("low mood / depressive signs")
      ? "I'm also thinking about how heavy days ask so much of you. If all you can do is eat something, wash your face, or send one honest message to someone who cares, that's enough for this hour. I'm proud of you for saying this out loud."
      : labels.includes("anxiety / worry")
        ? "I'm with that worried part of you. If your thoughts are racing, we can slow the next minute together: feel your feet, lengthen the out-breath, and let the rest wait. You don't have to solve the whole future right now."
        : labels.includes("sleep disruption")
          ? "I'm holding how exhausting broken sleep is. Tonight, if you can, keep the wind-down gentle — same get-up time, less pressure to 'perform' sleep. We can talk more about the nights if you want."
          : "I want to leave you with something kind rather than a lecture: one small pause, one person you trust if it helps, and permission not to be okay yet. I'm still here.";
  return [
    acknowledge(text),
    lifeContext(text),
    themeCare(labels),
    extra,
    "I'm on your side in this. If there's more you haven't said yet — the worry underneath the worry — I would like to hear it.",
  ].join("\n\n");
}

function composeCrisisReply(text: string): string {
  return [
    acknowledge(text),
    "I'm really glad you told me, and I'm taking this seriously. I'm not a crisis counsellor, and I will not try to analyse you when safety matters more.",
    "If you are in immediate danger, please call 999 or go to A&E. You can also call Samaritans on 116 123 any time — they will listen. If you need urgent mental health support in England, 111 and then option 2 can help.",
    "You are not a burden for asking. I want you to reach a person who can stay with you in real time. I'll keep Get help now visible while you do.",
  ].join("\n\n");
}

function toEvidence(passages: GuidancePassage[]) {
  return passages.map((passage, index) => ({
    source_id: passage.source_id,
    organisation: passage.organisation,
    title: passage.title,
    topic: passage.topic,
    url: passage.url,
    snippet: passage.snippet,
    retrieval_score: Math.max(0.55, 0.92 - index * 0.08),
    reason_retrieved: "Matched the words in this check-in to trusted UK guidance.",
    display_label: `${passage.organisation} — ${passage.title}`,
  }));
}

export function fallbackHealth() {
  return NextResponse.json({
    status: "ok",
    version: "fallback-2",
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

export function fallbackLogin(body: Record<string, unknown>, mode: "login" | "register") {
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  if (!email.includes("@") || password.length < 8) {
    return NextResponse.json(
      {
        detail:
          mode === "register"
            ? "Use a valid email and a password of at least 8 characters."
            : "Check your email and password (at least 8 characters for this demo session).",
      },
      { status: 400 },
    );
  }
  return NextResponse.json({
    access_token: `demo.${Buffer.from(email).toString("base64url")}.${Date.now()}`,
    token_type: "bearer",
    user_id: `demo-${email.replace(/[^a-z0-9]/g, "").slice(0, 24)}`,
    is_anonymous: false,
  });
}

export function fallbackCheckIns() {
  return NextResponse.json([]);
}

export function fallbackCheckInStats() {
  return NextResponse.json({
    saved_analyses: 0,
    avg_ai_confidence: null,
    abstention_count: 0,
    privacy_mode: "private",
  });
}

export function fallbackAnalyse(body: Record<string, unknown>) {
  const text = combinedText(body) || "a short check-in";
  const mode = String(body.pipeline_mode || "rag").toLowerCase() === "llm" ? "llm" : "rag";
  const matched = detectThemes(text);
  const crisis = matched.some((theme) => theme.label.includes("crisis"));
  const passages = mode === "rag" ? retrieveGuidance(text, crisis ? 2 : 3) : [];
  const evidence = toEvidence(passages);
  const labels = matched.map((theme) => theme.label);

  if (crisis) {
    const explanation = composeCrisisReply(text);
    return NextResponse.json({
      id: null,
      status: "abstained",
      prediction: null,
      confidence: 0.62,
      reasoning: explanation,
      sources: evidence.map((item) => item.display_label),
      evidence_used: evidence,
      sources_detail: evidence,
      message:
        "We've prioritised support options for you rather than a labelled assessment.",
      pipeline_used: mode,
      retrieval_mode: mode === "rag" ? "local_bm25" : "none",
      support_resources: SUPPORT_RESOURCES,
      disclaimer: SAFETY_NOTE,
      privacy_notice:
        "No unnecessary storage of personal text. Raw check-in text is only saved when you explicitly opt in and disable private mode.",
      human_oversight:
        "This tool should not replace qualified healthcare professionals.",
      concern_level: "High",
      ai_confidence: "62%",
      uncertainty_level: "Medium",
      grounding_status: "Crisis support — trusted UK pages shown",
      grounding: {
        status: "partial",
        label: `${evidence.length} trusted page${evidence.length === 1 ? "" : "s"}`,
      },
      abstention_status: "Abstention triggered — no clinical prediction",
      explanation,
      safe_next_steps: THEMES[0].nextSteps,
      safety_note: SAFETY_NOTE,
      early_signs: labels,
      saved_to_history: false,
      safety_triggered: true,
      support_urgency: 90,
      support_urgency_band: "urgent",
      support_urgency_uncertain: false,
      llm_provider: "local-index",
    });
  }

  const n = matched.length;
  const concern = n >= 3 ? "Moderate" : n >= 1 ? "Low" : "Low";
  const confidence = n >= 3 ? 0.74 : n >= 1 ? 0.8 : 0.7;
  const explanation =
    mode === "llm"
      ? composeQuickReply(text, labels)
      : composeGroundedReply(text, labels, passages);

  const nextSteps = matched.flatMap((theme) => theme.nextSteps).slice(0, 3);
  const steps = nextSteps.length
    ? nextSteps
    : [
        "If it helps, talk with someone you trust about how you're feeling",
        "Look at NHS, Mind, or Samaritans if you want extra support",
        "Reach out for professional support if things feel heavier or worsen",
      ];

  return NextResponse.json({
    id: null,
    status: "accepted",
    prediction: n ? labels[0] : null,
    prediction_display: n ? labels[0] : "General check-in",
    confidence,
    reasoning: explanation,
    sources: evidence.map((item) => item.display_label),
    evidence_used: evidence,
    sources_detail: evidence,
    pipeline_used: mode,
    retrieval_mode: mode === "rag" ? "local_bm25" : "none",
    support_resources: SUPPORT_RESOURCES,
    disclaimer: SAFETY_NOTE,
    privacy_notice:
      "No unnecessary storage of personal text. Raw check-in text is only saved when you explicitly opt in and disable private mode.",
    human_oversight:
      "This tool should not replace qualified healthcare professionals.",
    concern_level: concern,
    ai_confidence: `${Math.round(confidence * 100)}%`,
    uncertainty_level: n ? "Medium" : "Low",
    grounding_status:
      mode === "llm"
        ? "Quick check — your words only"
        : evidence.length
          ? `Grounded in ${evidence.length} trusted UK page${evidence.length === 1 ? "" : "s"}`
          : "No close guidance match this time",
    grounding: {
      status: mode === "llm" ? "not_applicable" : evidence.length ? "grounded" : "limited",
      label:
        mode === "llm"
          ? "Quick check"
          : evidence.length
            ? `${evidence.length} trusted source${evidence.length === 1 ? "" : "s"}`
            : "No matching sources",
    },
    abstention_status: "Prediction accepted",
    explanation,
    safe_next_steps: steps,
    safety_note: SAFETY_NOTE,
    early_signs: labels,
    saved_to_history: false,
    safety_triggered: false,
    support_urgency: n >= 3 ? 55 : n >= 1 ? 32 : 18,
    support_urgency_band: n >= 3 ? "moderate" : "low",
    support_urgency_uncertain: false,
    llm_provider: "local-index",
  });
}

export function fallbackChat(body: Record<string, unknown>) {
  const message = combinedText(body) || "thanks for checking in";
  const matched = detectThemes(message);
  const labels = matched.map((theme) => theme.label);
  const reply = [
    acknowledge(message),
    lifeContext(message),
    themeCare(labels),
    "I'm still here in the same quiet way — first person, unhurried, not diagnosing you. If you want to go further, tell me what feels heaviest right now and I will stay with that part.",
  ].join("\n\n");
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
  const path = backendPath.replace(/\/$/, "") || "/";
  if (path === "/health" || path === "/warmup") {
    return fallbackHealth();
  }
  if (method === "POST" && path === "/api/v1/auth/anonymous") {
    return fallbackAnonymous();
  }
  if (method === "POST" && path === "/api/v1/auth/login") {
    return fallbackLogin(body || {}, "login");
  }
  if (method === "POST" && path === "/api/v1/auth/register") {
    return fallbackLogin(body || {}, "register");
  }
  if (method === "GET" && path === "/api/v1/check-ins/stats") {
    return fallbackCheckInStats();
  }
  if (method === "GET" && path === "/api/v1/check-ins") {
    return fallbackCheckIns();
  }
  if (method === "POST" && path === "/api/v1/analyse") {
    return fallbackAnalyse(body || {});
  }
  if (method === "POST" && path === "/api/v1/chat/follow-up") {
    return fallbackChat(body || {});
  }
  return null;
}
