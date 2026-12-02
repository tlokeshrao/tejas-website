// Resume content. Edit here; the Resume page renders it.

export interface Job { title: string; company: string; location?: string; period: string; bullets: string[] }
export interface Project { name: string; stack: string; period: string; bullets: string[] }
export interface Degree { degree: string; school: string; period: string; bullets: string[] }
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
      "Cloud-Scale Agentic AI Delivery: built and operated a production agentic AI platform for a public sector customer, adopted by >75% of the agency (16,000+ users). Implemented custom MCP integration, chain-of-thought and context management to optimize model reasoning at scale, backed by test suites wired into CI/CD pipelines.",
      "Systems Design & Operational Excellence: owned architecture and backend design for a medical reviews application spanning five workflow modules, improving efficiency by 40% and reducing backlog by 33%. Led production deployments, root-cause troubleshooting and code reviews for high-availability, multi-tiered services.",
      "Automation & ML R&D: built infrastructure for deep reinforcement learning, using Deep Q-Networks and Group Relative Policy Optimization (GRPO) models to automate behavior prediction and reduce manual review effort.",
      "Cross-Functional Leadership & Enablement: supported the GovConnect platform (SEMOSS ecosystem) and led 13 technical sessions for 500+ attendees, covering agent building, demos and platform onboarding for government stakeholders.",
    ],
  },
  {
    title: "Solutions Engineering Intern", company: "Deloitte", location: "Atlanta, GA", period: "Jun–Aug 2023",
    bullets: [
      "Systems Integration: delivered an integration roadmap connecting independent government applications, improving cross-platform data flow and system reliability.",
      "Generative AI Research: researched large language model applications in the Digital Thread and led learning sessions on model fine-tuning and evaluation for an audience of 50+.",
    ],
  },
  {
    title: "Software Engineering Intern", company: "NCR", location: "Atlanta, GA", period: "May–Aug 2022",
    bullets: [
      "Distributed, Large-Scale Systems: engineered a proof-of-concept migrating legacy Samza systems to Kafka Streams to process real-time telemetry from thousands of distributed POS devices; diagnosed bottlenecks and delivered recommendations for pipeline replacement.",
    ],
  },
];

export const projects: Project[] = [
  {
    name: "Hateful Memes Detection", stack: "Python · PyTorch · Transformers", period: "Aug–Dec 2023",
    bullets: [
      "Engineered an ensemble model using intermediate fusion (HateCLIPper architecture) for multimodal classification, achieving an AUROC of 0.865 and outperforming the original research benchmark.",
      "Benchmarked early-fusion approaches by integrating image captioning with transformers, evaluating performance across GPT-2, DistilBERT and LLMs for hateful meme detection.",
    ],
  },
  {
    name: "BiDirectional Decoding Translator (BiDeT)", stack: "Python · PyTorch · LSTM · NLP", period: "Jan–May 2023",
    bullets: [
      "Architected a bidirectional decoder for sequence-to-sequence tasks, achieving a 21% reduction in test loss on the WMT-14 English-to-German dataset compared to unidirectional baselines.",
      "Designed and trained a dual-LSTM decoder system that uses both left-to-right and right-to-left context to improve fluency and contextual accuracy.",
    ],
  },
];

export const education: Degree[] = [
  {
    degree: "MS Computer Science, Machine Learning", school: "Georgia Institute of Technology", period: "Aug 2023 – May 2024",
    bullets: [
      "GPA: 3.75",
      "Graduate Teaching Assistant: Computing, Society, and Professionalism",
      "Coursework: Deep Reinforcement Learning, Computer Vision, Game AI, Intro to Information Security",
    ],
  },
  {
    degree: "BS Computer Science", school: "Georgia Institute of Technology", period: "Aug 2020 – May 2023",
    bullets: [
      "GPA: 4.0 · Faculty Honors",
      "Coursework: Data Structures and Algorithms, Systems and Networks, Natural Language Processing, Machine Learning, Intro to AI, Design and Algorithms",
    ],
  },
];

export const skills: SkillGroup[] = [
  { label: "Programming", items: ["Java", "Python", "C++", "TypeScript", "JavaScript", "C", "SQL", "Scala", "Kotlin"] },
  { label: "Distributed & Large-Scale Systems", items: ["Kafka Streams", "Distributed Systems", "System Design & Architecture", "ETL Pipelines", "RESTful APIs", "Microservices"] },
  { label: "Cloud & AWS", items: ["AWS (Bedrock, Lambda, EC2, S3)", "Linux", "Networking Fundamentals", "Docker", "CI/CD", "Git"] },
  { label: "ML & Agentic AI", items: ["LLM Orchestration (MCP, CoT)", "Reinforcement Learning (GRPO, DQN)", "PyTorch", "TensorFlow", "Gymnasium", "NLP", "Computer Vision"] },
  { label: "Engineering Practice", items: ["Full SDLC", "Code reviews", "Source control", "Build/test automation", "Node.js", "React"] },
];
