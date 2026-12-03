import { NextResponse } from "next/server";
import { isCrisisText, threadHasCrisis } from "@/lib/crisisDetect";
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
      "kill my self",
      "wanna kill",
      "want to kill",
      "gonna kill",
      "going to kill",
      "end my life",
      "want to die",
      "wanna die",
      "better off dead",
      "don't want to be here",
      "dont want to be here",
      "don't want to live",
      "no reason to live",
      "self harm",
      "self-harm",
      "hurt myself",
      "end it all",
      "jump off",
      "jump of",
      "off the roof",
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

function noticeContext(text: string): string[] {
  const lower = text.toLowerCase();
  const bits: string[] = [];
  if (/universit|student|course|essay|exam|assignment|lectur|campus/.test(lower)) {
    bits.push("uni and study have been a lot");
  }
  if (/\bwork\b|job|shift|boss|office|colleague/.test(lower)) {
    bits.push("work has been sitting on you");
  }
  if (/sleep|insomnia|awake|tired|night/.test(lower)) {
    bits.push("sleep hasn't been kind");
  }
  if (/friend|family|mum|mom|dad|partner|lonely|alone/.test(lower)) {
    bits.push("it's been lonely around other people too");
  }
  if (/two weeks|2 weeks|few weeks|weeks|months/.test(lower)) {
    bits.push("this has been going on for a while");
  }
  return bits;
}

function composeCrisisReply(): string {
  return [
    "I'm really glad you told me. You don't have to hold this on your own.",
    "If you're in danger right now, call 999 or go to A&E. Samaritans is 116 123, any time — a person will stay on the line. In England, call 111 and choose option 2 for urgent mental health support.",
    "I'm still here with you. Tap Get help now if that's easier than typing. You matter.",
  ].join("\n\n");
}

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function shouldOfferSuggestions(text: string, labels: string[]): boolean {
  if (isCrisisText(text)) return false;
  if (!labels.length) return false;
  const lower = text.toLowerCase();
  if (/what should i do|what do i do|any advice|can you help me/.test(lower)) {
    return true;
  }
  if (wordCount(text) < 12) return false;
  if (
    /thanks|thank you|that's helpful|thats helpful|i'm okay|im okay|feeling better/.test(
      lower,
    )
  ) {
    return false;
  }
  return true;
}

function spokenSuggestions(text: string, labels: string[]): string {
  const lower = text.toLowerCase();
  const lasting = /week|month|days|always|every day|everyday/.test(lower);
  const ideas: string[] = [];
  if (labels.includes("low mood / depressive signs")) {
    ideas.push(
      "try one small thing — food, a shower, or a short message to someone who cares. That's enough for this hour",
    );
  }
  if (labels.includes("anxiety / worry") || labels.includes("panic-like symptoms")) {
    ideas.push(
      "when it spikes, try slowing the out-breath for a minute and putting both feet on the floor — you don't have to solve the whole future right now",
    );
  }
  if (labels.includes("stress / burnout")) {
    ideas.push(
      "you could put one task down until tomorrow, or take ten quiet minutes away from the thing that's driving this",
    );
  }
  if (labels.includes("sleep disruption")) {
    ideas.push(
      "a similar get-up time and a gentler last hour before bed can take a little pressure off, even after a rough night",
    );
  }
  const picked = ideas.slice(0, 2);
  if (!picked.length) return "";
  const gp =
    lasting && labels.includes("low mood / depressive signs")
      ? " And if this has been weeks rather than a bad day, talking to a GP is a reasonable, kind step — not a weakness."
      : "";
  if (picked.length === 1) {
    return `If it would help, ${picked[0]}.${gp} Only if it feels doable — I'm not giving you homework.`;
  }
  return `If it would help, ${picked[0]}. Or ${picked[1]}.${gp} Only if it feels doable — I'm not giving you homework.`;
}

function composeHumanReply(
  text: string,
  labels: string[],
  opts: { grounded?: boolean; followUp?: boolean } = {},
): string {
  const lower = text.toLowerCase();
  const context = noticeContext(text);
  const followUp = Boolean(opts.followUp);
  const mixedBody =
    /\b(horny|turned on|aroused|sexual)\b/.test(lower) &&
    (labels.includes("low mood / depressive signs") ||
      /\b(sad|down|empty|numb|low|depress)\b/.test(lower));

  const parts: string[] = [];

  if (mixedBody) {
    parts.push(
      "That's a confusing mix — feeling low and turned on at the same time doesn't mean you're broken.",
    );
    parts.push(
      "The sad part still counts. I'm not going to make a joke of it or tidy it into one neat box. Stay with whichever side feels louder.",
    );
  } else if (
    labels.includes("low mood / depressive signs") ||
    /\b(sad|down|empty|numb|hopeless|worthless)\b/.test(lower)
  ) {
    parts.push(
      followUp
        ? "Yeah. That heavy feeling is real — you don't have to dress it up or shrink it down for me."
        : "I'm sorry it's sitting on you like this. Feeling this sad isn't you being dramatic.",
    );
    if (context[0]) {
      parts.push(`And ${context[0]} — that would weigh on anyone.`);
    }
  } else if (labels.includes("anxiety / worry") || /anxi|worr|nervous|on edge/.test(lower)) {
    parts.push(
      "That tight, racing worry is exhausting. You don't have to have it all figured out for me to take you seriously.",
    );
  } else if (
    labels.includes("panic-like symptoms") ||
    /panic|can't breathe|cant breathe/.test(lower)
  ) {
    parts.push(
      "Those body waves can feel huge. They usually peak and ease — you're not doing this wrong.",
    );
  } else if (labels.includes("stress / burnout") || /stress|overwhelm|burnout/.test(lower)) {
    parts.push(
      "It sounds like you've been running on empty. That's not you failing — that's too much on your plate for too long.",
    );
  } else if (labels.includes("sleep disruption") || /\b(insomnia|can't sleep|cant sleep)\b/.test(lower)) {
    parts.push(
      "Being this tired makes everything louder. Rest isn't a luxury when you feel like this.",
    );
  } else if (followUp) {
    parts.push("I'm with you. Keep going if you want — I'll stay with whatever this is.");
  } else {
    parts.push("I'm here with you. You don't have to tidy this up for me.");
  }

  const offer = shouldOfferSuggestions(text, labels)
    ? spokenSuggestions(text, labels)
    : "";
  if (offer) parts.push(offer);

  if (!followUp && parts.length < 3) {
    parts.push("Say more if you want to.");
  }

  return parts.join("\n\n");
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
    version: "fallback-3",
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
  const crisis = isCrisisText(text);
  const passages = mode === "rag" && !crisis ? retrieveGuidance(text, 3) : [];
  const evidence = toEvidence(passages);
  const labels = matched.map((theme) => theme.label);

  if (crisis) {
    const explanation = composeCrisisReply();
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
  const explanation = composeHumanReply(text, labels, {
    grounded: mode === "rag",
    followUp: false,
  });

  const steps: string[] = [];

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
  const history = Array.isArray(body.history) ? body.history : [];
  const crisis = threadHasCrisis(message, history);
  const labels = detectThemes(message).map((theme) => theme.label);
  const reply = crisis
    ? composeCrisisReply()
    : composeHumanReply(message, labels, { grounded: false, followUp: true });
  return NextResponse.json({
    check_in_id: null,
    reply,
    safety_triggered: crisis,
    support_resources: crisis ? SUPPORT_RESOURCES : [],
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
