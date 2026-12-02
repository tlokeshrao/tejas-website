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
  linkedin: "https://www.linkedin.com/in/tejaslokeshrao/",
};

export const jobs: Job[] = [
  {
    // TODO(Tejas): bullets are a placeholder. Replace with real ones.
    title: "Software Development Engineer", company: "AWS", location: "Arlington, VA", period: "Nov 2026 – Present",
    bullets: ["Supporting Kiro. More details coming soon."],
  },
  {
    title: "Software Engineer II", company: "Deloitte", location: "Arlington, VA", period: "Aug 2024 – Oct 2026",
    bullets: [
      "Agentic AI Playground: developed and maintained the primary agentic platform, adopted by >75% of a public sector agency (14,000+ users). Built custom and remote MCP integration, workspaces, chain-of-thought and context management, and negotiated feature scope, timelines and feasibility directly with the client.",
      "Medical Reviews Platform: led backend development and deployed five workflow modules, improving efficiency by ~40% and cutting review backlog by 33%. Oversaw production deployments and backend code reviews, and was the primary liaison for feature delivery and issue resolution.",
      "Machine Learning R&D: built user-tracking infrastructure for deep reinforcement learning, implemented custom Gymnasium environments with Deep Q-Networks, and trained GRPO models for behavior prediction and text generation.",
      "GovConnect and technical education: supported the GovConnect platform and led 9 technical sessions for 250+ cumulative attendees, covering custom agent building, application demos and platform onboarding for external directors.",
    ],
  },
  {
    title: "Graduate Teaching Assistant", company: "Georgia Institute of Technology", location: "Atlanta, GA", period: "Aug 2023 – May 2024",
    bullets: [
      "Facilitated discussions on complex concepts to deepen understanding of the course material.",
      "Graded assignments and exams and gave detailed, timely feedback.",
    ],
  },
  {
    title: "Solutions Engineer Intern", company: "Deloitte", location: "Atlanta, GA", period: "Jun–Aug 2023",
    bullets: [
      "Systems integration: delivered an integration roadmap for independent government applications to enable cross-platform data flow.",
      "Generative AI research: researched generative AI applications in the Digital Thread and led learning sessions for 50+ attendees.",
    ],
  },
  {
    title: "Undergraduate Teaching Assistant", company: "Georgia Institute of Technology", location: "Atlanta, GA", period: "Jan–May 2023",
    bullets: [
      "Facilitated discussions on complex concepts to deepen understanding of the course material.",
      "Graded assignments and exams and gave detailed, timely feedback.",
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
  { degree: "MS Computer Science — Machine Learning", school: "Georgia Institute of Technology", period: "May 2023 – May 2024", extra: "TA: Computing, Society & Professionalism · Deep RL · Computer Vision · Game AI" },
  { degree: "BS Computer Science", school: "Georgia Institute of Technology", period: "Aug 2020 – May 2023", extra: "Faculty Honors · DSA · Systems & Networks · NLP · ML · Intro to AI" },
];

export const skills: SkillGroup[] = [
  { label: "Languages", items: ["Python", "C/C++", "TypeScript", "JavaScript", "Java", "SQL", "Scala"] },
  { label: "ML / AI", items: ["MCP", "CoT", "GRPO", "DQN", "PyTorch", "TensorFlow", "NLP", "Computer Vision"] },
  { label: "Systems", items: ["Kafka Streams", "Distributed Systems", "RESTful APIs", "Microservices", "ETL"] },
  { label: "Cloud & Tools", items: ["AWS Bedrock", "Lambda", "EC2", "S3", "Docker", "CI/CD", "React", "Git"] },
];
