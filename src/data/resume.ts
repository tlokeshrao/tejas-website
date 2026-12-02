// Resume content. Edit here; the Resume page renders it.

export interface Job { title: string; company: string; location?: string; period: string; bullets: string[] }
export interface Project { name: string; stack: string; period: string; bullets: string[] }
export interface Degree { degree: string; school: string; period: string; extra: string }
export interface SkillGroup { label: string; items: string[] }

export const profile = {
  name: "Tejas Lokeshrao",
  location: "Arlington, VA",
  email: "tejaslkr23@gmail.com",
  github: "https://github.com/tlokeshrao",
  // TODO(Tejas): paste your LinkedIn profile URL here. The header icon appears once this is set.
  linkedin: "",
};

export const jobs: Job[] = [
  {
    // TODO(Tejas): bullets are a placeholder. Replace with real ones.
    title: "Software Development Engineer", company: "AWS", location: "Arlington, VA", period: "Nov 2026 – Present",
    bullets: ["Supporting Kiro. More details coming soon."],
  },
  {
    title: "Software Engineer, Applied AI", company: "Deloitte", location: "Arlington, VA", period: "Aug 2024 – Oct 2026",
    bullets: [
      "Developed an agentic AI platform adopted by >75% of a public sector agency (14,000+ users); implemented custom MCP, CoT, extended thinking, and context management.",
      "Led backend dev on a medical reviews app with 5 workflow modules — 40% efficiency gain, 33% backlog reduction.",
      "Engineered RL infrastructure with Gymnasium environments, DQN, and GRPO models for behavior prediction.",
      "Spearheaded 9 technical sessions for 250+ attendees on agent building and platform onboarding.",
    ],
  },
  {
    title: "Solutions Engineering Intern", company: "Deloitte", location: "Atlanta, GA", period: "Jun–Aug 2023",
    bullets: [
      "Delivered a government application integration roadmap for cross-platform data flow.",
      "Led LLM fine-tuning and evaluation sessions for 50+ engineers.",
    ],
  },
  {
    title: "Software Engineering Intern", company: "NCR", location: "Atlanta, GA", period: "May–Aug 2022",
    bullets: [
      "Engineered a PoC migrating Samza to Kafka Streams for real-time POS telemetry.",
      "Identified stream processing bottlenecks and provided pipeline replacement recommendations.",
    ],
  },
];

export const projects: Project[] = [
  {
    name: "Hateful Memes Detection", stack: "Python · PyTorch · Transformers", period: "Aug–Dec 2023",
    bullets: [
      "Ensemble model (HateCLIPper intermediate fusion) for multimodal classification — AUROC 0.865, beating the research benchmark.",
      "Benchmarked early-fusion with image captioning across GPT-2, DistilBERT, and LLMs.",
    ],
  },
  {
    name: "BiDirectional Decoding Translator (BiDeT)", stack: "Python · PyTorch · LSTM · NLP", period: "Jan–May 2023",
    bullets: [
      "Bidirectional decoder for seq2seq — 21% test loss reduction on WMT-14 EN→DE vs. unidirectional baselines.",
      "Dual-LSTM system using left-to-right and right-to-left context for improved fluency.",
    ],
  },
];

export const education: Degree[] = [
  { degree: "MS Computer Science — Machine Learning", school: "Georgia Institute of Technology", period: "Aug 2023 – May 2024", extra: "TA: Computing, Society & Professionalism · Deep RL · Computer Vision · Game AI" },
  { degree: "BS Computer Science", school: "Georgia Institute of Technology", period: "Aug 2020 – May 2023", extra: "Faculty Honors · DSA · Systems & Networks · NLP · ML · Intro to AI" },
];

export const skills: SkillGroup[] = [
  { label: "Languages", items: ["Python", "C/C++", "TypeScript", "JavaScript", "Java", "SQL", "Scala"] },
  { label: "ML / AI", items: ["MCP", "CoT", "GRPO", "DQN", "PyTorch", "TensorFlow", "NLP", "Computer Vision"] },
  { label: "Systems", items: ["Kafka Streams", "Distributed Systems", "RESTful APIs", "Microservices", "ETL"] },
  { label: "Cloud & Tools", items: ["AWS Bedrock", "Lambda", "EC2", "S3", "Docker", "CI/CD", "React", "Git"] },
];
