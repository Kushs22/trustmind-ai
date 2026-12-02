export type GuidancePassage = {
  source_id: string;
  organisation: string;
  title: string;
  topic: string;
  url: string;
  snippet: string;
  cues: string[];
};

/** Short extracts from the dissertation approved UK sources, used when Render is paused. */
export const GUIDANCE_PASSAGES: GuidancePassage[] = [
  {
    source_id: "NHS_ANX_001",
    organisation: "NHS",
    title: "Anxiety, fear and panic",
    topic: "anxiety",
    url: "https://www.nhs.uk/mental-health/feelings-symptoms-behaviours/feelings-and-symptoms/anxiety-fear-panic/",
    snippet:
      "Most people feel anxious or scared sometimes, but if it's affecting your life there are things you can try that may help. Anxiety can affect how you feel physically and mentally — including a faster heartbeat, trouble sleeping, and a mind that will not switch off.",
    cues: [
      "anxious",
      "anxiety",
      "worried",
      "worry",
      "nervous",
      "on edge",
      "panic",
      "university",
      "exam",
      "deadline",
    ],
  },
  {
    source_id: "NHS_ANX_COND_001",
    organisation: "NHS",
    title: "How to cope with anxiety",
    topic: "anxiety",
    url: "https://www.nhs.uk/mental-health/feelings-symptoms-behaviours/feelings-and-symptoms/anxiety-fear-panic/",
    snippet:
      "It can help to talk about how you feel, try breathing exercises, and keep a routine for sleep, meals, and movement. If anxiety is stopping you studying, working, or resting, support is available through your GP and NHS talking therapies.",
    cues: ["anxious", "anxiety", "sleep", "studying", "university", "work", "breathe"],
  },
  {
    source_id: "NHS_DEP_001",
    organisation: "NHS",
    title: "Overview — depression in adults",
    topic: "depression",
    url: "https://www.nhs.uk/mental-health/conditions/depression-in-adults/overview/",
    snippet:
      "Depression is more than feeling unhappy for a few days. When you're depressed you can feel persistently sad for weeks or months, lose interest in things you used to enjoy, and sleep badly. It is a real illness — not something you snap out of — and most people can recover with the right support.",
    cues: [
      "depressed",
      "depression",
      "hopeless",
      "worthless",
      "empty",
      "numb",
      "sad",
      "low mood",
      "weeks",
    ],
  },
  {
    source_id: "NHS_DEP_002",
    organisation: "NHS",
    title: "Symptoms — depression in adults",
    topic: "depression",
    url: "https://www.nhs.uk/mental-health/conditions/depression-in-adults/symptoms/",
    snippet:
      "Symptoms can include lasting low mood, feeling tearful, being more tired than usual, sleeping too much or too little, and finding everyday tasks harder. Many people with depression also notice anxiety. A GP can help you work out what support fits.",
    cues: ["depressed", "tired", "sleep", "tearful", "sad", "appetite", "interest"],
  },
  {
    source_id: "NHS_STRESS_001",
    organisation: "NHS",
    title: "Stress",
    topic: "stress",
    url: "https://www.nhs.uk/mental-health/feelings-symptoms-behaviours/feelings-and-symptoms/stress/",
    snippet:
      "Most people feel stressed sometimes. If stress is affecting your life — headaches, poor sleep, irritability, or feeling overwhelmed by work or study — there are things you can try, and support is available if you're finding it hard to cope.",
    cues: [
      "stress",
      "stressed",
      "overwhelmed",
      "pressure",
      "burnout",
      "exhausted",
      "deadline",
      "work",
      "university",
    ],
  },
  {
    source_id: "NHS_PANIC_001",
    organisation: "NHS",
    title: "Panic disorder",
    topic: "panic",
    url: "https://www.nhs.uk/mental-health/conditions/panic-disorder/",
    snippet:
      "A panic attack is a rush of intense fear that can make your heart race and leave you feeling you cannot breathe. Attacks are frightening but not dangerous, and they usually pass. Breathing slowly and knowing it will ease can help in the moment.",
    cues: ["panic", "can't breathe", "cant breathe", "heart racing", "chest", "dizzy"],
  },
  {
    source_id: "NHS_URGENT_001",
    organisation: "NHS",
    title: "Where to get urgent help for mental health",
    topic: "crisis",
    url: "https://www.nhs.uk/nhs-services/mental-health-services/where-to-get-urgent-help-for-mental-health/",
    snippet:
      "If you need urgent help for your mental health, you can contact NHS 111 and choose option 2, go to A&E, or call 999 if you or someone else is in immediate danger. You do not have to wait for a crisis to get worse before you ask for help.",
    cues: ["suicide", "suicidal", "kill myself", "want to die", "end my life", "crisis", "urgent"],
  },
  {
    source_id: "SAM_THOUGHTS_001",
    organisation: "Samaritans",
    title: "If you're having suicidal thoughts",
    topic: "crisis",
    url: "https://www.samaritans.org/how-we-can-help/if-youre-having-suicidal-thoughts/",
    snippet:
      "If you are struggling to cope, you can contact Samaritans any time on 116 123. You do not have to be suicidal to call — they will listen without judgement. You are not a burden for asking for help.",
    cues: ["suicide", "suicidal", "kill myself", "want to die", "self harm", "self-harm", "alone"],
  },
  {
    source_id: "MHF_ANX_001",
    organisation: "Mental Health Foundation",
    title: "Anxiety",
    topic: "anxiety",
    url: "https://www.mentalhealth.org.uk/explore-mental-health/a-z-topics/anxiety",
    snippet:
      "Anxiety is what we feel when we are worried, tense, or afraid — particularly about things that are about to happen or that we think could happen in the future. A bit of anxiety can be useful; it becomes a problem when it is there most of the time and stops you living as you want to.",
    cues: ["anxious", "anxiety", "worried", "future", "tense"],
  },
  {
    source_id: "NHS_ENG_TALK_001",
    organisation: "NHS",
    title: "NHS talking therapies",
    topic: "support",
    url: "https://www.nhs.uk/mental-health/talking-therapies-medicine-treatments/talking-therapies-and-counselling/",
    snippet:
      "NHS talking therapies are free. You can often refer yourself without seeing a GP first. They can help with anxiety, low mood, and stress, including when study or work has been feeling unmanageable.",
    cues: ["therapy", "help", "support", "anxious", "depressed", "stressed", "gp"],
  },
  {
    source_id: "YM_LONE_001",
    organisation: "Mind",
    title: "Loneliness",
    topic: "loneliness",
    url: "https://www.mind.org.uk/information-support/tips-for-everyday-living/loneliness/",
    snippet:
      "Feeling lonely is not the same as being alone. You can feel lonely in a busy course, a house share, or at work. Connecting with one person you trust, or a local group, can be a first step — you do not have to fix everything at once.",
    cues: ["lonely", "loneliness", "isolated", "alone", "no friends"],
  },
  {
    source_id: "NHS_SCOT_SLEEP",
    organisation: "NHS",
    title: "Sleep and mental health",
    topic: "sleep",
    url: "https://www.nhs.uk/every-mind-matters/mental-health-issues/sleep/",
    snippet:
      "Sleep and mental health affect each other. Worry can keep you awake, and poor sleep can make low mood and anxiety feel heavier the next day. A regular wind-down, less caffeine late on, and getting up at a similar time can help — see a GP if sleep problems last.",
    cues: ["sleep", "insomnia", "can't sleep", "cant sleep", "nightmares", "tired", "awake"],
  },
];

function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s']/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2);
}

export function retrieveGuidance(text: string, limit = 3): GuidancePassage[] {
  const words = new Set(tokens(text));
  const scored = GUIDANCE_PASSAGES.map((passage) => {
    let score = 0;
    for (const cue of passage.cues) {
      if (text.toLowerCase().includes(cue)) score += cue.includes(" ") ? 3 : 2;
    }
    for (const word of tokens(passage.snippet + " " + passage.title)) {
      if (words.has(word)) score += 0.15;
    }
    return { passage, score };
  })
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((row) => row.passage);
}
