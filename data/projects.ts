export interface Project {
  id: string; index: string; title: string; tagline: string; category: string; year: string;
  description: string; problem: string; solution: string; technologies: string[];
  image: string; gallery: string[]; github: string; demo: string; accent: "build" | "create";
  /** "paper" for research: shown with a RESEARCH tag; demo is the paper itself, github its code. */
  kind?: "paper";
}

// Public summaries based on Adief's October 2026 profile context, October 2026 master CV,
// and local project repositories. Concepts and prototypes are labelled as such.
// Published CMS projects take precedence over these local entries.
export const projects: Project[] = [
  {
    "id": "u-lift",
    "index": "01",
    "title": "U-Lift",
    "tagline": "3rd runner-up at AI NXT 2026: a small box that checks a lift on every ride and proves each repair.",
    "category": "AI / IOT · HACKATHON",
    "year": "2026",
    "description": "U-Lift won 3rd runner-up at the AI NXT 2026 hackathon (Challenge 04, Team 16). Lifts in Malaysian flats are serviced monthly but nobody sees them wear out in between, and residents get stuck on high floors when they fail. U-Lift is a small box on each lift car that only listens: it senses motion, height and sound 50 times a second and never connects to the lift's controller or safety circuit. A cloud AI learns each lift's normal ride, spots drift, names the likely part and grades every lift A to D, with alerts to the technician's phone and a lobby screen for the building. If a car stops between floors with the doors shut, the box raises an entrapment alert itself. After a repair, the next rides are checked, so the building pays only for a fix that worked. Our prototype runs on a Raspberry Pi 5 kiosk, built with Tencent CodeBuddy and designed for U Mobile's 5G. It is a hackathon prototype, not an official U Mobile product; app screens use simulated data.",
    "problem": "Lifts are checked monthly and are blind in between, so faults show up as breakdowns and repairs come with no proof they worked.",
    "solution": "Listen to every ride with a non-intrusive sensor box, learn each lift's normal, predict the failing part, and verify each repair against the rides that follow.",
    "technologies": [
      "Raspberry Pi 5",
      "Motion, height and sound sensing",
      "Cloud AI",
      "5G",
      "Tencent CodeBuddy"
    ],
    "image": "/live/ulift.webp",
    "gallery": [],
    "github": "https://github.com/Pyth66666/ulift-pitch-animation",
    "demo": "https://pyth66666.github.io/ulift-pitch-animation/",
    "accent": "build"
  },
  {
    "id": "myssp-physics-agents",
    "index": "02",
    "title": "AI Agents for Physics Discovery",
    "tagline": "MYSSP 2026 research paper: can an AI find a physics law it has never seen by running its own experiments?",
    "category": "AI EVALUATION / MYSSP 2026",
    "year": "2026",
    "description": "A research paper written for MYSSP 2026 with Ananya Prasad and Tang Yi Zhe, mentored by Fan Xiaoyan. We gave AI agents a Python lab with five physics laws redesigned so they could not be remembered from training, and asked them to find each law by running experiments. Answers were checked with SymPy. We tested 9 commercial and 4 open-source models across four lab designs, 50 runs per model. The top models found 98 to 100% of the laws in a clean lab and 90 to 100% with 3% sensor noise; the smallest open-source models found none. Notes the agent wrote to itself did not help a small model, while a two-agent CrewAI setup raised deepseek-v4-flash from 25 to 38 out of 50.",
    "problem": "Benchmarks of AI 'discovery' often test laws the model already memorised, so a correct answer may be recall rather than reasoning.",
    "solution": "Use counterfactual laws in a sandboxed lab, let the agent design its own experiments, grade the final formula symbolically, and compare models, noise levels and agent set-ups.",
    "technologies": [
      "Python",
      "SymPy",
      "LLM agents",
      "CrewAI",
      "Experiment design"
    ],
    "image": "/live/research.webp",
    "gallery": [],
    "github": "https://github.com/Pyth66666/MYSSP-PROJECT-A-3",
    "demo": "/research/myssp-2026-physics-discovery.pdf",
    "accent": "build",
    "kind": "paper"
  },
  {
    "id": "logs-checker",
    "index": "03",
    "title": "Logs Checker",
    "tagline": "A forensics tool that finds attacks in millions of log lines, free to use in your browser.",
    "category": "CYBERSECURITY / DIGITAL FORENSICS",
    "year": "2026",
    "description": "Logs Checker scans very large log sets (IIS, nginx/Apache, Linux, Windows event logs and plain text) for malicious activity and writes a forensic report: a summary, a timeline, source IPs, the rules that fired and searchable findings. Detection rules cover recon, web attacks, web shells, reverse shells, credential theft, persistence, lateral movement and brute force. A Link map draws attacker IPs, attack types, MITRE ATT&CK techniques and targets as an investigation board, and Compare checks its findings against an original report. The browser edition at logs.adiefalsyarif.my is open to everyone: logs are read from your own disk and never uploaded. I built it for real incident-response work.",
    "problem": "Investigators have to find the real attack inside millions of log lines without sending evidence to outside services.",
    "solution": "Run rule-based detection locally, group hits into findings, and help explain the case with a link map and report comparison.",
    "technologies": [
      "Node.js",
      "Detection rules",
      "MITRE ATT&CK",
      "AbuseIPDB / VirusTotal",
      "Optional AI review"
    ],
    "image": "/live/logs.webp",
    "gallery": [],
    "github": "",
    "demo": "https://logs.adiefalsyarif.my",
    "accent": "build"
  },
  {
    "id": "laluan-kl",
    "index": "04",
    "title": "Laluan KL",
    "tagline": "A free Klang Valley route planner: train, bus and walking, with where to change and what it costs.",
    "category": "TRANSPORT / WEB APP",
    "year": "2026",
    "description": "Laluan KL plans trips across the Klang Valley by train, bus and on foot, showing each leg, where to change, the time and the fare. Pick Fastest, Cheapest or Fewest changes, use student, senior or OKU fares, and open the Makan tab for food near the stations. It is built from the official data.gov.my GTFS feeds with corrected interchanges and an OpenStreetMap street map. Fares are estimates and times use average speeds, not live timetables. Open to everyone at jalan.adiefalsyarif.my.",
    "problem": "Getting around the Klang Valley means jumping between apps to work out lines, transfers and fares.",
    "solution": "Combine the official rail and bus data into one planner that shows the whole trip, the changes and the cost in one place.",
    "technologies": [
      "GTFS (data.gov.my)",
      "Route search",
      "OpenStreetMap",
      "Static web app"
    ],
    "image": "/live/jalan.webp",
    "gallery": [],
    "github": "",
    "demo": "https://jalan.adiefalsyarif.my",
    "accent": "build"
  },
  {
    "id": "anatomy-360",
    "index": "05",
    "title": "Anatomy 360",
    "tagline": "A free full-body 3D anatomy atlas in the browser, now with veterinary models.",
    "category": "EDUCATION / 3D WEB",
    "year": "2026",
    "description": "Anatomy 360 builds on Dr. Murat Altun’s open-source anatomy simulator, which turns the Z-Anatomy dataset into a browser viewer with 2,914 clickable structures. I added English localization, a female body, improvements to the structure browser and viewer interactions, and a separate veterinary atlas with dog, horse and cow models. It is open source for students.",
    "problem": "Detailed anatomy models usually need heavy desktop software, which keeps them out of students’ hands.",
    "solution": "Extend an open-source browser atlas so more students can explore human and animal anatomy for free.",
    "technologies": [
      "Three.js",
      "JavaScript",
      "3D models",
      "Localization"
    ],
    "image": "/live/anatomy.webp",
    "gallery": [],
    "github": "https://github.com/Pyth66666/Anatomy",
    "demo": "https://anatomy.adiefalsyarif.my",
    "accent": "build"
  },
  {
    "id": "utility-hub",
    "index": "06",
    "title": "Utility Hub",
    "tagline": "Everyday tools for PDFs, photos, business cards and text that run in your browser. Nothing is uploaded.",
    "category": "TOOLS / PRIVACY-FIRST WEB",
    "year": "2026",
    "description": "Utility Hub is a free toolbox for everyday jobs: merge, split and rotate PDFs, resize, convert and compress images (with EXIF stripping), make business cards, split grids and handle text and data formats. Everything runs on your own device: no uploads, no accounts, no ads, no tracking, and it works offline.",
    "problem": "Most free online tools ask you to upload private files to someone else’s server.",
    "solution": "Do the same everyday jobs entirely in the browser, with nothing leaving the device.",
    "technologies": [
      "JavaScript",
      "Web Workers",
      "PDF tools",
      "Offline-first"
    ],
    "image": "/live/tools.webp",
    "gallery": [],
    "github": "",
    "demo": "https://tools.adiefalsyarif.my",
    "accent": "build"
  },
  {
    "id": "kl-3d",
    "index": "07",
    "title": "Kuala Lumpur 3D",
    "tagline": "Fly or walk a 1:1-scale 3D Kuala Lumpur city centre, right in your browser.",
    "category": "3D WEB / MAPS",
    "year": "2026",
    "description": "A playable 3D map of central Kuala Lumpur built from OpenStreetMap data. Fly or walk the real streets at eye height, switch between day and night, teleport to twelve landmarks and export the city for Blender. Stacked flyovers, ramps and tunnels come from the map’s bridge and layer tags, and the ground follows real terrain data. It runs on phones too.",
    "problem": "Exploring a real city in 3D usually needs heavy GIS software or a game engine.",
    "solution": "Convert open map data into a compact scene that streams into the browser.",
    "technologies": [
      "Three.js",
      "OpenStreetMap",
      "Python",
      "Node.js"
    ],
    "image": "/live/kl3d.webp",
    "gallery": [],
    "github": "https://github.com/Pyth66666/malaysia-kuala-lumpur",
    "demo": "https://pyth66666.github.io/malaysia-kuala-lumpur/",
    "accent": "build"
  },
  {
    "id": "hikayat-melaka",
    "index": "08",
    "title": "Hikayat Melaka",
    "tagline": "A night walk through 15th-century Melaka, drawn in hybrid ASCII 3D. A game-jam game.",
    "category": "GAME / GAME JAM",
    "year": "2026",
    "description": "A game-jam game set in a Malay kampung in 15th-century Melaka at night. Walk the village, talk to people, enter a house and fight with silat, all rendered through a hybrid ASCII filter on a 3D scene. Playable in the browser with keyboard controls.",
    "problem": "Malaysian history rarely shows up in games people can just open and play.",
    "solution": "Turn a historical setting into a short, atmospheric browser game.",
    "technologies": [
      "Three.js",
      "ASCII renderer",
      "JavaScript"
    ],
    "image": "/live/hikayat.webp",
    "gallery": [],
    "github": "https://github.com/Pyth66666/hikayat-melaka",
    "demo": "https://pyth66666.github.io/hikayat-melaka/",
    "accent": "create"
  },
  {
    "id": "apexelerate",
    "index": "09",
    "title": "Apexelerate",
    "tagline": "A guided path from idea to working code, with an AI tutor that explains what you built.",
    "category": "AI / LEARNING TOOLS",
    "year": "2026",
    "description": "Apexelerate walks a builder from a rough idea to a clear brief, then to a prompt for an external coding agent. After the build, it imports the GitHub repository and acts as a tutor: it explains the architecture, answers questions about the code, runs quizzes and helps debug, in English or Bahasa Melayu. A pitch studio coaches slide-by-slide for hackathon and startup pitches. It is a working MVP, not a production-hardened product.",
    "problem": "New builders can get an AI agent to write code but often can’t explain, debug or pitch what they shipped.",
    "solution": "Pair a structured brief and prompt builder with a source-grounded tutor and pitch coach.",
    "technologies": [
      "Node.js",
      "Postgres / SQLite",
      "Gemini API",
      "GitHub App",
      "Vercel"
    ],
    "image": "/live/apexelerate.webp",
    "gallery": [],
    "github": "https://github.com/Pyth66666/next",
    "demo": "https://apexelerate.vercel.app",
    "accent": "build"
  },
  {
    "id": "oralviu",
    "index": "10",
    "title": "OralViu",
    "tagline": "A remote dental-monitoring concept with a working app demo.",
    "category": "HEALTH TECH / DORMATHON",
    "year": "2026",
    "description": "At Dormathon in October 2026, our team presented an app demo for remote dental monitoring. I worked on research, UI/UX, pitching and team coordination. The proposed image-capture hardware was not integrated into the demo.",
    "problem": "Explore how patients could share dental images for remote review.",
    "solution": "Design and demonstrate the app flow while keeping the hardware concept separate.",
    "technologies": [
      "UI/UX",
      "App prototype"
    ],
    "image": "",
    "gallery": [],
    "github": "",
    "demo": "",
    "accent": "build"
  },
  {
    "id": "lumio",
    "index": "11",
    "title": "LUMIO — Your Electricity Checker",
    "tagline": "An ImagineHack demo for analysing building electricity bills.",
    "category": "ENERGY / IMAGINEHACK",
    "year": "2026",
    "description": "At ImagineHack at Taylor’s University in June 2026, I worked on the frontend demo and research for LUMIO. The tool analysed electricity-bill CSVs and suggested ways large buildings could reduce costs. The demo used sample data.",
    "problem": "Large buildings need clearer ways to read energy costs and spot opportunities to save.",
    "solution": "Build a frontend demo around bill analysis and practical recommendations.",
    "technologies": [
      "Frontend",
      "CSV analysis"
    ],
    "image": "",
    "gallery": [],
    "github": "",
    "demo": "",
    "accent": "build"
  },
  {
    "id": "ai-cv-analysis",
    "index": "12",
    "title": "AI CV Analysis Prototype",
    "tagline": "A team-built recruitment research and CV-analysis demo.",
    "category": "AI / ALIBABA HACKATHON",
    "year": "2026",
    "description": "At the Alibaba Hackathon in July 2026, I helped research recruitment problems and shape a team prototype that uploads and analyses CVs with AI.",
    "problem": "Explore how recruiters could review CV information more efficiently.",
    "solution": "Help shape the problem and prototype flow with the team.",
    "technologies": [
      "AI",
      "Prototype"
    ],
    "image": "",
    "gallery": [],
    "github": "",
    "demo": "",
    "accent": "build"
  },
  {
    "id": "hydrospark",
    "index": "13",
    "title": "HYDROSPARK",
    "tagline": "Best Technical Concept at the UM–Cradle National Deep Tech Challenge.",
    "category": "DEEP TECH / HACKATHON",
    "year": "2026",
    "description": "HYDROSPARK proposed a hydropower solution using large water pipes. At the May 2026 National Deep Tech Challenge, I contributed research, business planning and the pitch. The team received Best Technical Concept. It was a simulation and proof of concept, not a deployed generator.",
    "problem": "Explore energy generation from existing large water-pipe infrastructure.",
    "solution": "Develop and pitch a simulated hydropower concept using university IP.",
    "technologies": [],
    "image": "",
    "gallery": [],
    "github": "",
    "demo": "",
    "accent": "build"
  },
  {
    "id": "putrahack",
    "index": "14",
    "title": "Farm-to-Retail Traceability",
    "tagline": "A PutraHack finalist concept for transparent agricultural pricing.",
    "category": "BLOCKCHAIN / HACKATHON",
    "year": "2026",
    "description": "Our team reached the PutraHack final at UPM in March 2026 with a blockchain-based farm-to-retail tracking concept. We produced a web/app prototype focused on price transparency. I worked on research, the business model and pitching.",
    "problem": "Make the path and price of agricultural products easier to trace from farm to retail.",
    "solution": "Prototype a transparent tracking experience and pitch its business value.",
    "technologies": [
      "Blockchain",
      "Prototype"
    ],
    "image": "",
    "gallery": [],
    "github": "",
    "demo": "",
    "accent": "build"
  },
  {
    "id": "cyclist-wardrobe",
    "index": "15",
    "title": "Cyclist Wardrobe",
    "tagline": "An independent frontend redesign prototype for a specialist cycling retailer.",
    "category": "REACT / FRONTEND PROTOTYPE",
    "year": "2026",
    "description": "A frontend-only exploration of a cycling shop experience, with product discovery, comparison, cart, and checkout screens. The catalogue uses real product names and imagery; stock, prices, accounts, and payments are mock data. The prototype is intended for design review.",
    "problem": "Explore clearer browsing and product detail flows for specialist cycling gear.",
    "solution": "Create an interactive React prototype that can be reviewed before any real commerce integration.",
    "technologies": [
      "React",
      "TypeScript",
      "Tailwind CSS"
    ],
    "image": "",
    "gallery": [],
    "github": "",
    "demo": "",
    "accent": "build"
  },
  {
    "id": "sepang-radar",
    "index": "16",
    "title": "F1 Sepang Radar",
    "tagline": "A motorsport community interface for tracking sightings, drivers, events, and discussion.",
    "category": "WEB / MAPS / COMMUNITY",
    "year": "2026",
    "description": "A web app prototype with a tracker map, driver pages, activity feed, event pages, chat, and sighting reports. The project is still under development.",
    "problem": "Bring scattered motorsport community updates into one place.",
    "solution": "Explore map-based tracking and community features in a React application.",
    "technologies": [
      "React",
      "TypeScript",
      "MapLibre"
    ],
    "image": "",
    "gallery": [],
    "github": "",
    "demo": "",
    "accent": "build"
  },
  {
    "id": "knowledge-capture",
    "index": "17",
    "title": "Knowledge Capture",
    "tagline": "A local-first system for saving and finding useful written knowledge.",
    "category": "PYTHON / LOCAL TOOLS",
    "year": "2026",
    "description": "A personal project for capturing links and files, extracting written content, organising it, detecting duplicates and searching it later. The local workflow is still in development.",
    "problem": "Useful sources are easy to lose across tabs, files, and notes.",
    "solution": "Build a searchable local archive that keeps source references and detailed summaries.",
    "technologies": [
      "Python",
      "SQLite",
      "FastAPI"
    ],
    "image": "",
    "gallery": [],
    "github": "",
    "demo": "",
    "accent": "build"
  },
  {
    "id": "rooted",
    "index": "18",
    "title": "ROOTED.MY Exploration",
    "tagline": "Exploring AI-assisted analysis of shampoo ingredients.",
    "category": "AI / PRODUCT CONCEPT",
    "year": "2026",
    "description": "An early product exploration around making shampoo ingredient information easier to understand through AI-assisted analysis.",
    "problem": "Ingredient labels can be hard to interpret.",
    "solution": "Explore a clearer way to analyse and explain ingredients.",
    "technologies": [],
    "image": "",
    "gallery": [],
    "github": "",
    "demo": "",
    "accent": "build"
  },
  {
    "id": "pocket-orbit",
    "index": "19",
    "title": "Pocket Orbit",
    "tagline": "A playable little browser game inside this portfolio.",
    "category": "WEB / INTERACTIVE",
    "year": "2026",
    "description": "A side project in the portfolio: pilot a ship through an asteroid field, collect signals, and try to stay in orbit. It supports keyboard and touch controls.",
    "problem": "Make the portfolio a place to play with an interaction, not just read about one.",
    "solution": "Build a compact browser arcade with a direct play loop.",
    "technologies": [
      "React",
      "TypeScript",
      "Canvas"
    ],
    "image": "",
    "gallery": [],
    "github": "",
    "demo": "/play",
    "accent": "build"
  },
  {
    "id": "netbeans-bridge",
    "index": "20",
    "title": "NetBeans Bridge",
    "tagline": "A private bridge for working with local Java coursework.",
    "category": "JAVA / DEVELOPER TOOLS",
    "year": "2026",
    "description": "A local tool project connecting an assistant to approved NetBeans coursework folders. Its scope includes reading and editing source, building and running projects, and inspecting compiler output. I use it as a private workflow tool.",
    "problem": "Moving code and build errors between an IDE and an assistant interrupts the learning workflow.",
    "solution": "Expose a small set of scoped local project tools.",
    "technologies": [
      "Java",
      "NetBeans",
      "MCP"
    ],
    "image": "",
    "gallery": [],
    "github": "",
    "demo": "",
    "accent": "build"
  }
];
