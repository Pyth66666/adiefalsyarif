// HackDev Build Quest: all game content lives here.
// Each level is one stage. A stage clears when every quest is ticked
// and every quiz question is answered correctly.

const LINKS = {
  hackdevLogin: "https://hackdev.my/login",
  hackdevProjects: "https://hackdev.my/projects",
  hackdevEvents: "https://hackdev.my/events",
  community: "https://chat.whatsapp.com/DRN6Hbo7oGUJlxyvVXvI5u?s=cl&p=i&mlu=0",
  vscode: "https://code.visualstudio.com/",
  cursor: "https://cursor.com/",
  antigravity: "https://antigravity.google/",
  node: "https://nodejs.org/en/download",
  git: "https://git-scm.com/downloads",
  github: "https://github.com/signup",
  githubNew: "https://github.com/new",
  vercel: "https://vercel.com/signup",
  vercelNew: "https://vercel.com/new",
  kilo: "https://marketplace.visualstudio.com/items?itemName=kilocode.Kilo-Code",
};

const PROMPTS = {
  boot: `You are my build coach for a HackDev Build Quest session. I am a beginner.
Work inside this project folder only.

STAGE 1: SETUP GATE (do this before anything else)
- Ask my permission, then run: node -v, npm -v, git --version. Show me what each one printed.
- If something is missing, walk me through installing it, then check again.
- Ask me for my Git name and email and set them with git config --global.
- Report PASS or FAIL for each check in a short table, then stop and wait until I say "cleared".

STAGE 2: PLAN (only after I say "cleared")
- Ask me one question at a time: who it is for, the one main action, and what is out of scope today. I may answer in Malay or English.
- If my idea needs login, payments, a database or live data, propose a browser-only version instead (a content site, or a tool that saves in the browser).
- Write these files: docs/project-brief.md, docs/architecture.md, docs/design.md, docs/build-blueprint.md, docs/build-status.md and work-cards/01-<short-name>.md.
- Every Work Card says what to build, the rules it must respect, and the check that proves it works.
- Stop and wait for me to approve Work Card 01.

RULES FOR THE WHOLE SESSION
- Build one Work Card at a time. After each card, tell me how to open the preview and exactly what to test, then stop.
- Explain every terminal command in one line before you run it.
- Never ask for, store or print passwords, API keys or real personal data. Use made-up example data.
- Update docs/build-status.md after every card.`,

  resume: `Resume my HackDev Build Quest project.
First read docs/build-status.md, docs/project-brief.md, docs/build-blueprint.md and the work-cards folder.
Then tell me in three lines: what is done, what is in progress, and which Work Card is next.
Do not rebuild anything already marked done. Wait for me to say "continue".`,

  review: `Review the Work Card you just built against docs/project-brief.md, docs/design.md and docs/build-blueprint.md.
Do not change any code yet. Answer in this format:

VERDICT: PASS, NEEDS FIX or REDRAFT
TOP ISSUES: one to three, most important first
SMALLEST FIX: the single change that unblocks the main action

Then wait for me.`,

  gitPickup: `git init
git add .
git status`,

  gitSave: `git commit -m "First working version"
git branch -M main`,

  gitRemote: `git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git`,

  gitPush: `git push -u origin main`,

  description: `Who it is for:
What it does (the one main action):
What I tested, and how:
What broke, and how I fixed it:
What I would build next:`,
};

const WORLDS = [
  { n: 1, name: "ARRIVE", time: "0:00 - 0:30", theme: "field",
    goal: "Tools and accounts ready, and your host has cleared your setup." },
  { n: 2, name: "PLAN", time: "0:30 - 1:10", theme: "forest",
    goal: "The coach has written your plan and you approved a first Work Card." },
  { n: 3, name: "BUILD", time: "1:10 - 2:10", theme: "circuit",
    goal: "Your main action is built, one checked card at a time." },
  { n: 4, name: "SHIP", time: "2:10 - 3:00", theme: "castle",
    goal: "Tested, on GitHub, live or recorded, on HackDev Projects, and explained." },
];

const LEVELS = [
  // ───────────── WORLD 1 · ARRIVE ─────────────
  {
    id: "1-1", world: 1, short: "START",
    kicker: "PRESS START",
    title: "Build and ship your first app with AI.",
    lead: "HackDev Build Quest is a three-hour run for beginners. You plan with an AI coach, build one small piece at a time, test it with your own hands, and finish with your project on HackDev Projects. Clear each stage to unlock the next.",
    blocks: [
      { type: "rule", title: "CORE RULE · DRAFT TO PROOF",
        text: "AI hands you a draft. You turn it into proof. Every stage today closes the gap between something that looks finished and something you actually tested." },
      { type: "table", title: "THE LOOP UNDER EVERY STAGE",
        head: ["BEAT", "YOU DO", "YOU GET"],
        rows: [
          ["Spec", "Say what you want", "A brief, a design and a first Work Card"],
          ["Build", "Approve one Work Card", "One working slice"],
          ["Check", "Use the main action yourself", "Evidence it works"],
          ["Ship", "Save it and show it", "A project card you can explain"],
        ] },
      { type: "list", title: "LOOT YOU LEAVE WITH",
        items: [
          "A project folder holding your brief, design, blueprint and build status.",
          "One working build whose main action you tested yourself.",
          "Proof: a live link, a recording or a screenshot.",
          "Your project listed on HackDev Projects.",
        ] },
      { type: "warn", title: "DEFEND · BEFORE YOU PASTE ANYTHING",
        text: "Use made-up examples. Never paste passwords, keys, other people's data or IC numbers into an AI tool." },
    ],
    quiz: [
      { q: "The coach says \"done!\" and the page loads. Is it proof yet?",
        options: ["Yes, the AI said so", "No, not until I use the main action myself", "Yes, there are no errors"],
        answer: 1,
        explain: "A draft becomes proof only when you have tested it yourself." },
    ],
    clear: "You know the one rule of the run and the four beats every piece goes through.",
  },
  {
    id: "1-2", world: 1, short: "GEAR UP",
    kicker: "INSTALL AND SIGN IN",
    title: "Gear up before any code.",
    lead: "Collect each power-up at your own pace. Every quest says what to do, what ready looks like, and a fallback if it does not work. Tick it when it is true.",
    quests: [
      { id: "editor", title: "Install your editor",
        do: "Install one editor and open it once. VS Code is the class default. Cursor and Antigravity are the same editor with AI built in, and work too.",
        ready: "The editor opens to its welcome screen.",
        fallback: "Already have one of the three? Open it and move on. Do not install a second one today.",
        links: [["VS Code", LINKS.vscode, "vscode.png"], ["Cursor", LINKS.cursor, "cursor.svg"], ["Antigravity", LINKS.antigravity, "antigravity.png"]],
        tick: "My editor opens, or I am paired with a neighbour" },
      { id: "node-git", title: "Install Node.js and Git",
        do: "Node.js runs your project, Git saves versions of it. On Windows, run both installers and keep the defaults. On a Mac, install Node.js, then type xcode-select --install in Terminal for Git.",
        ready: "Both installers finished. The coach checks them at the Setup Gate boss.",
        fallback: "No admin rights or a slow download? Tell your host. On Windows you can also run winget install OpenJS.NodeJS.LTS and winget install Git.Git in PowerShell.",
        links: [["Node.js LTS", LINKS.node, "nodejs.svg"], ["Git", LINKS.git, "git.svg"]],
        tick: "Node.js and Git are installed, or my host knows I cannot" },
      { id: "hackdev", title: "Sign in to HackDev",
        do: "Sign in at hackdev.my with an email you actually check. Your finished project goes on HackDev Projects under this account at the end of the run.",
        ready: "You are signed in at hackdev.my and can see your own profile.",
        fallback: "Cannot sign in? Tell your host and keep playing. You can add your project later.",
        links: [["Sign in to HackDev", LINKS.hackdevLogin, "hackdev.png"]],
        tick: "I am signed in to HackDev, or my host knows I cannot", highlight: true },
      { id: "github", title: "Create a GitHub account",
        do: "Create or sign in to GitHub. It stores your project away from your laptop. Pick a username you are happy to show: it appears in your project address.",
        ready: "You can see your own GitHub profile page.",
        fallback: "Account blocked? Tell your host. A screenshot of your working build still counts as proof.",
        links: [["Sign up for GitHub", LINKS.github, "github.svg"]],
        tick: "GitHub is ready, or my host knows it is blocked" },
      { id: "vercel", title: "Create a Vercel account",
        do: "Sign up for Vercel with Continue with GitHub so the two accounts are linked. Vercel puts your build on a live link.",
        ready: "The Vercel dashboard loads, signed in through GitHub.",
        fallback: "Cannot sign up? Choose a screenshot or a short recording as your proof. Going live is the strongest proof, never a required one.",
        links: [["Sign up for Vercel", LINKS.vercel, "vercel.svg"]],
        tick: "Vercel is ready, or I chose screenshot proof" },
    ],
    clear: "Every quest is ticked, each one true or on its fallback.",
  },
  {
    id: "1-3", world: 1, short: "BASE CAMP",
    kicker: "SET UP YOUR PROJECT",
    title: "Build your base camp.",
    lead: "Your project needs a home folder and an AI coach that can see it. You do not need to check anything in the terminal yourself: the coach does that with you at the boss stage.",
    quests: [
      { id: "folder", title: "Make your project folder",
        do: "Create a new empty folder named after your idea, lowercase with hyphens, like kl-food-finder or club-event-list. Keep it somewhere easy, like Documents.",
        ready: "An empty folder with your project name exists.",
        fallback: "No idea yet? Name it my-first-build. You can rename it later.",
        tick: "I have my project folder" },
      { id: "open", title: "Open the whole folder",
        do: "In your editor choose File, then Open Folder, and pick your folder. Open the folder, not a file. If it asks whether you trust the authors, say yes: it is your folder.",
        ready: "The files panel shows your folder name at the top.",
        fallback: "Only one file showing? You opened a file. Use File, Open Folder again.",
        tick: "My whole folder is open in the editor" },
      { id: "kilo", title: "Install Kilo Code",
        do: "Open the extensions panel (Ctrl+Shift+X, Mac Cmd+Shift+X), search Kilo Code and install it. Kilo Code is the coding agent you play with today.",
        ready: "A Kilo Code icon sits in your editor side bar.",
        fallback: "Not in the search results? Install it from the link on this quest.",
        links: [["Kilo Code for VS Code", LINKS.kilo, "kilo.svg"]],
        tick: "I can see Kilo Code in my side bar, or I am paired with a neighbour" },
    ],
    blocks: [
      { type: "quests" },
      { type: "table", title: "CONTROLS",
        head: ["PART", "SHORTCUT"],
        rows: [
          ["Files panel", "Ctrl+Shift+E (Mac Cmd+Shift+E)"],
          ["Terminal", "Ctrl+J (Mac Cmd+J)"],
          ["Extensions", "Ctrl+Shift+X (Mac Cmd+Shift+X)"],
          ["Command palette", "Ctrl+Shift+P (Mac Cmd+Shift+P)"],
        ] },
      { type: "warn", title: "DEFEND · THE ONE SAFETY RULE",
        text: "Never run a command you cannot explain. Never paste a password, key or private data into an AI tool. Ask your host what a command does first." },
    ],
    clear: "Every quest is ticked, each one true or on its fallback.",
  },
  {
    id: "1-4", world: 1, short: "BOSS", boss: true,
    kicker: "BOSS STAGE · CONNECT THE AI",
    title: "The Setup Gate.",
    lead: "Kilo Code cannot think by itself. It sends your request to a model, and the model needs an account or key behind it. Once it can think, the coach checks your setup before it asks a single question about your idea.",
    quests: [
      { id: "model", title: "Give Kilo Code a model",
        do: "Click the Kilo Code icon and sign in to Kilo Code inside the editor, then pick a model from the list at the bottom of the chat. Use one marked free, or the one your host names.",
        ready: "You ask Kilo Code a short question and it answers without a key or billing error.",
        fallback: "Already pay for a coding helper that can read your folder and run commands? You can use it instead. If your host hands out a provider key, add it under Kilo Settings, Providers.",
        tick: "Kilo Code answers my test question" },
      { id: "boot", title: "Start the coach with the boot prompt",
        do: "Copy the boot prompt below and paste it into the Kilo Code chat, not a chat website: only Kilo Code can see your folder.",
        ready: "The coach asks permission to run node -v, npm -v and git --version.",
        fallback: "Coach cannot read files? Allow file access in Kilo Code and paste the prompt again.",
        tick: "I pasted the boot prompt into Kilo Code" },
      { id: "gate", title: "Pass the Setup Gate",
        do: "Approve the three version checks: they only print version numbers. Give your own Git name and email when it asks. If something is missing, it walks you through installing it and checks again.",
        ready: "The coach shows PASS for Node, npm, Git and your Git identity.",
        fallback: "Still failing after an install? Open a new terminal and ask the coach to check again.",
        tick: "The coach reports PASS on every check" },
      { id: "cleared", title: "Get cleared by your host",
        do: "Raise your hand. Your host looks at your screen, then you type cleared to the coach. While you wait, read the next stage.",
        ready: "Your host has seen your Setup Gate result.",
        fallback: "Playing solo, not at a HackDev session? Check the table yourself and clear your own gate.",
        tick: "My host cleared me, or I checked it myself" },
    ],
    blocks: [
      { type: "copy", title: "BOOT PROMPT", label: "COPY BOOT PROMPT", text: PROMPTS.boot,
        hint: "Paste into Kilo Code, not a chat website." },
      { type: "warn", title: "DEFEND · TREAT A KEY LIKE A PASSWORD",
        text: "If you use an API key, it goes into Kilo Code settings and nowhere else: not the chat, a screenshot, a slide or a project file. A key that reaches a file you push is public, even after you delete it." },
      { type: "table", title: "WHAT YOUR HOST CHECKS",
        head: ["CHECK", "PASS LOOKS LIKE", "IF IT FAILS"],
        rows: [
          ["Folder open", "Files panel shows your folder", "Reopen the whole folder"],
          ["File access", "The coach read your folder", "Allow file access in Kilo Code"],
          ["Node, npm, Git", "Each printed a version number", "Install, open a new terminal, check again"],
          ["Git identity", "Your own name and email are set", "Ask the coach to set them again"],
          ["Model connected", "Kilo Code answered a question", "Sign in again or pick another model"],
        ] },
    ],
    clear: "Kilo Code answers, the Setup Gate shows Node, npm and Git working with your Git name set, and you have been cleared.",
  },

  // ───────────── WORLD 2 · PLAN ─────────────
  {
    id: "2-1", world: 2, short: "WORD DOJO",
    kicker: "WORDS TO KNOW",
    title: "Every word you will hear today.",
    lead: "Read these while the coach asks its first questions. Tap a card to flip it. Three kinds of AI helper look alike but are not: a chat website, an editor extension and a coding agent. Today you play with the third.",
    blocks: [
      { type: "table", title: "THREE HELPERS THAT LOOK ALIKE",
        head: ["HELPER", "WHAT IT SEES", "BEST FOR"],
        rows: [
          ["Chat website", "Only what you paste", "Planning and explaining"],
          ["Editor extension", "The file you have open", "Quick edits in one file"],
          ["Coding agent (Kilo Code)", "Your project files, with permission", "Work across files, and commands"],
        ] },
      { type: "glossary", title: "WORD CARDS",
        items: [
          ["EDITOR", "The program where your files, terminal and AI helper live in one window. VS Code is one."],
          ["TERMINAL", "A text box that runs commands on your machine. Type, press Enter, read what it prints."],
          ["CODING AGENT", "An AI helper that reads your project files, writes to them when you allow it, and runs commands you approve."],
          ["MODEL", "The engine that reads your instruction and writes the answer or the code."],
          ["PROVIDER", "The service that gives you access to a model."],
          ["API KEY", "A password that tells the provider who pays. Never in a chat, screenshot or project file."],
          ["TOKEN", "A small chunk of text the model reads or writes. Usage is counted in tokens."],
          ["PROMPT", "The instruction you give the model. A good one names the result, the limits and how to check it."],
          ["CONTEXT", "Everything the model can see right now: your prompt, the chat, opened files, errors."],
          ["SPEC", "Decisions written down before code exists: who it is for, what it does, how it looks, how to check it."],
          ["WORK CARD", "One small job: what to build, the rules it must respect, and the check that proves it works."],
          ["LOCALHOST", "A web address only your own computer can open. Your preview runs there."],
          ["REPO", "Your project stored with its saved versions. GitHub keeps a copy away from your laptop."],
          ["DEPLOY", "Turning your repo into a live web address anyone can open. Vercel does it from GitHub."],
          ["REVIEW MIRROR", "A prompt that makes the coach check its own work and answer PASS, NEEDS FIX or REDRAFT."],
        ] },
    ],
    quiz: [
      { q: "Which helper can read your whole project folder and run commands you approve?",
        options: ["A chat website", "An editor extension", "A coding agent like Kilo Code"],
        answer: 2, explain: "A coding agent sees your project files and runs commands with your permission." },
      { q: "You can open your preview at a localhost address. Can your friend open that same link on their phone?",
        options: ["Yes", "No, localhost only works on my computer"],
        answer: 1, explain: "Localhost is only your own machine. A deploy gives you a link others can open." },
    ],
    clear: "When the coach or your host uses one of these words, you know what it means.",
  },
  {
    id: "2-2", world: 2, short: "WHY PLAN",
    kicker: "HOW PLANNING WORKS",
    title: "The coach asks before it builds.",
    lead: "You are about to answer a lot of questions before anything shows on screen. That is the method working, not the tool stalling. Your answers become a spec, written into files.",
    blocks: [
      { type: "table", title: "TWO WAYS TO START",
        head: ["PROMPT AND PRAY", "SPEC FIRST"],
        rows: [
          ["\"Build me an app\"", "\"Build a list of my club's events\""],
          ["The AI decides the scope", "You decide the scope"],
          ["Problems show up at the end", "Problems show up one card at a time"],
          ["The chat holds everything", "Files hold everything"],
        ] },
      { type: "rule", title: "CORE RULE · FILES OVER CHAT",
        text: "The chat is not the source of truth. The files are." },
      { type: "note", title: "TIP",
        text: "The coach asks one question at a time. Answer each one properly, in Malay or English. If it guesses who your user is, correct it: a build aimed at nobody in particular is the most common way a run ends with something nobody uses." },
    ],
    quiz: [
      { q: "Which first message gives you control of the scope?",
        options: ["\"Build me an app\"", "\"Build a list of my club's events that members can filter by date\""],
        answer: 1, explain: "A specific request means you decide the scope, not the AI." },
      { q: "Where does the real plan live?",
        options: ["In the chat history", "In files inside my project folder"],
        answer: 1, explain: "Files over chat. A decision written in a file can be checked." },
    ],
    clear: "A decision you wrote down can be checked. One nobody wrote down can only be argued about.",
  },
  {
    id: "2-3", world: 2, short: "MAP ROOM",
    kicker: "YOUR PLAN FILES",
    title: "Your plan lives in files.",
    lead: "The coach saves who it is for, how it fits together, how it looks and the first small job. You approve one Work Card, not the whole plan.",
    blocks: [
      { type: "table", title: "WHAT ENDS UP IN YOUR FOLDER",
        head: ["FILE", "WHAT IT DECIDES"],
        rows: [
          ["docs/project-brief.md", "Who it is for, what they need, the one main action, what is out of scope"],
          ["docs/architecture.md", "The build shape, where data lives, what stays out"],
          ["docs/design.md", "What to borrow, what to avoid, layout, type, mobile"],
          ["docs/build-blueprint.md", "The full plan, ready to build from"],
          ["docs/build-status.md", "Where you are, what is done, what is next"],
          ["work-cards/01-*.md", "The first small job"],
        ] },
      { type: "table", title: "THE COACH PICKS A BUILD SHAPE",
        head: ["SHAPE", "YOU GET", "TESTED BY"],
        rows: [
          ["Content site", "Pages, sections, one main action", "Reading it and clicking the action"],
          ["Browser tool", "Add, edit, delete, saved in the browser", "Refreshing and checking the data survives"],
        ] },
      { type: "warn", title: "CHECKPOINT · NEEDS LOGIN OR PAYMENTS?",
        text: "If your idea needs login, payments, a database or live data, the coach proposes a browser-only version. Accept it today. It is a later level, not a smaller ambition." },
      { type: "table", title: "DESIGN: VAGUE VS SPECIFIC",
        head: ["VAGUE", "SPECIFIC"],
        rows: [
          ["Clean and modern", "Dark ground, one green accent, thin lines"],
          ["Like a big travel site", "Borrow the card grid; do not copy the logo or photos"],
          ["Nice fonts", "One sans for body, a heavier weight for headings"],
          ["Works on mobile", "Single column on a phone, buttons full width"],
        ] },
    ],
    quests: [
      { id: "plan-written", title: "Let the coach write your plan",
        do: "Answer the coach's questions until it has written the docs files and work-cards/01.",
        ready: "You can see the docs folder and one Work Card in your files panel.",
        fallback: "Coach went quiet? Ask it: \"Write the plan files now from what I told you.\"",
        tick: "My plan files and Work Card 01 exist" },
      { id: "one-sentence", title: "Say Work Card 01 in one sentence",
        do: "Before you approve, read the card and say out loud what it builds in one sentence.",
        ready: "You can say it without reading the card.",
        fallback: "Too long to say? Ask the coach to split the card into smaller ones.",
        tick: "I can say what Work Card 01 builds" },
      { id: "has-check", title: "Find the check",
        do: "Find the line in the card that says how you will know it worked.",
        ready: "The card names a check you can do yourself, like clicking a button and seeing a result.",
        fallback: "No check in the card? Ask the coach to add one before you approve.",
        tick: "Work Card 01 says how I will know it worked, and I approved it" },
    ],
    clear: "You know what each plan file decides, and you approved exactly one Work Card.",
  },

  // ───────────── WORLD 3 · BUILD ─────────────
  {
    id: "3-1", world: 3, short: "WORK CARDS",
    kicker: "HOW BUILDING WORKS",
    title: "One card is one small, checkable job.",
    lead: "The coach builds one Work Card, then stops for you. You open the preview, use it, and only then say continue or fix.",
    blocks: [
      { type: "table", title: "A GOOD CARD AND A BAD ONE",
        head: ["GOOD CARD", "BAD CARD"],
        rows: [
          ["Adds one screen or one action", "\"Build the app\""],
          ["Says how to check it", "Leaves done to opinion"],
          ["Fits in one sitting", "Runs until something breaks"],
        ] },
      { type: "table", title: "THE LOOP, ONCE PER CARD",
        head: ["BEAT", "YOU DO", "THE COACH DOES"],
        rows: [
          ["Spec", "Read the card, say Start Work Card 01", "Writes the card with its check"],
          ["Build", "Wait, and read what it changed", "Builds only that card"],
          ["Check", "Open the preview and use it", "Fixes the smallest blocker"],
          ["Ship", "Say continue, or fix", "Updates build-status.md"],
        ] },
      { type: "note", title: "OPENING THE PREVIEW",
        text: "When a card is built the coach tells you how to open the preview, usually npm run dev in the terminal and a localhost address in your browser. Use the thing, do not just look at it." },
      { type: "warn", title: "ONE CARD AT A TIME",
        text: "If the coach offers to keep going, it is fine to say no. One checked card beats three started ones." },
    ],
    quiz: [
      { q: "Which of these means the card is DONE?",
        options: ["The coach says done", "The code has no errors", "The page loads", "I used the main action and it worked"],
        answer: 3, explain: "Only using the main action yourself counts. Everything else is still a draft." },
    ],
    quests: [
      { id: "card1-built", title: "Build Work Card 01",
        do: "Tell the coach: Start Work Card 01. Wait until it stops and tells you how to preview.",
        ready: "The coach finished and told you what to test.",
        fallback: "Stuck on an error? Copy the error text (not any keys) and ask the coach for the smallest fix.",
        tick: "Work Card 01 is built and I opened the preview" },
    ],
    clear: "When something breaks, it broke inside one small card. That is the point of keeping them small.",
  },
  {
    id: "3-2", world: 3, short: "SAVE POINT",
    kicker: "WHERE YOUR PROGRESS LIVES",
    title: "build-status.md is your save file.",
    lead: "Chats get long, context fills up and models forget. Files do not. Every confirmed decision goes into your project, so a fresh chat can load your save and continue exactly where you stopped.",
    blocks: [
      { type: "copy", title: "THE RESUME PROMPT", label: "COPY RESUME PROMPT", text: PROMPTS.resume,
        hint: "Use it in a new Kilo Code chat when the old one gets long, or when you come back tomorrow." },
      { type: "rule", title: "CORE RULE · WHERE THE MEMORY LIVES",
        text: "The chat is not the source of truth. The files are." },
    ],
    quiz: [
      { q: "Your chat is huge and the coach starts forgetting things. What do you do?",
        options: ["Keep pushing in the same chat", "Start a new chat and paste the resume prompt", "Delete the project and start over"],
        answer: 1, explain: "A new chat plus the resume prompt loads your save from build-status.md." },
    ],
    clear: "You can close the laptop, come back tomorrow and put the coach back to work with one prompt.",
  },
  {
    id: "3-3", world: 3, short: "MIRROR", boss: true,
    kicker: "BOSS STAGE · CHECK THE AI'S WORK",
    title: "The Review Mirror.",
    lead: "An AI will say it is done. A review makes it say what is wrong. When a card is built, paste the Review Mirror prompt. It checks the build against your own brief, design and blueprint.",
    blocks: [
      { type: "copy", title: "REVIEW MIRROR PROMPT", label: "COPY REVIEW PROMPT", text: PROMPTS.review,
        hint: "Paste into Kilo Code right after a card is built." },
      { type: "table", title: "THE THREE VERDICTS",
        head: ["VERDICT", "WHAT TO DO"],
        rows: [
          ["PASS", "Record it in build-status.md and move to the next card"],
          ["NEEDS FIX", "Ask for the one fix that blocks the main action, then check again"],
          ["REDRAFT", "Something bigger is off. Read the issues and ask your host before building more"],
        ] },
      { type: "note", title: "TIP",
        text: "If it lists five problems, fix only the one that blocks the main action. The rest go into build-status.md under a later list." },
    ],
    quiz: [
      { q: "The mirror says NEEDS FIX and lists four issues. What do you ask for?",
        options: ["Fix all four at once", "The one fix that blocks the main action", "Rewrite the whole app"],
        answer: 1, explain: "Fix the blocker, check again, and park the rest on a later list." },
      { q: "The mirror says REDRAFT. Next move?",
        options: ["Keep building the next card", "Read the issues and ask your host before building more"],
        answer: 1, explain: "REDRAFT means something bigger is off. Stop and talk to your host." },
    ],
    quests: [
      { id: "mirror-run", title: "Run the mirror on your card",
        do: "Paste the Review Mirror prompt into Kilo Code after Work Card 01 is built.",
        ready: "You got a verdict: PASS, NEEDS FIX or REDRAFT.",
        fallback: "Coach starts changing code instead? Stop it and say: verdict only, no code changes.",
        tick: "I ran the Review Mirror and acted on its verdict" },
    ],
    clear: "You know what PASS, NEEDS FIX and REDRAFT mean, and you fix only what blocks the main action.",
  },

  // ───────────── WORLD 4 · SHIP ─────────────
  {
    id: "4-1", world: 4, short: "PLAYTEST",
    kicker: "TEST IT YOURSELF",
    title: "Playtest it like your user would.",
    lead: "A good-looking page is not evidence that its action works. Use the main action yourself, check it on a phone-sized screen, and write what passed into build-status.md.",
    quests: [
      { id: "main-action", title: "Use the main action",
        do: "Do exactly what your user would do, start to finish, without touching the code. Click every button and link once.",
        ready: "The main action works start to finish.",
        fallback: "Something breaks? Back to World 3: one fix, then test again.",
        tick: "I used the main action start to finish" },
      { id: "refresh", title: "Survive the refresh test",
        do: "If your tool saves data: add, edit, delete, save, then refresh the page.",
        ready: "Your data is still there after the refresh.",
        fallback: "Not a tool that saves data? Tick this and move on.",
        tick: "My data survives a refresh, or my build does not save data" },
      { id: "phone", title: "Check a phone-sized screen",
        do: "In Chrome or Edge press F12, then Ctrl+Shift+M (Mac Cmd+Shift+M) and pick a phone.",
        ready: "No sideways scrolling, readable text, buttons you can tap with a thumb, and the main action still works.",
        fallback: "No DevTools? Drag the browser window narrower than your hand.",
        tick: "It fits a phone screen" },
      { id: "proof", title: "Record your proof",
        do: "Minimum: a screenshot of the main action working. Good: a short screen recording. Strong: a live link someone else can open. Write what you tested into build-status.md.",
        ready: "build-status.md says what you tested, at which width, and what passed.",
        fallback: "New feature ideas popping up? They go on the later list. This stage closes what you promised.",
        tick: "I have proof and wrote it into build-status.md" },
    ],
    blocks: [
      { type: "warn", title: "THE REFRESH TEST",
        text: "Data that vanishes on refresh was never saved. It was only displayed." },
    ],
    clear: "The main action works start to finish, it fits a phone screen, and build-status.md says what you tested.",
  },
  {
    id: "4-2", world: 4, short: "GITHUB",
    kicker: "SAVE TO GITHUB",
    title: "Push your project to GitHub.",
    lead: "GitHub keeps a copy of your repo away from your laptop, and Vercel publishes from it. Read the file list before you send it: everything on it becomes public.",
    blocks: [
      { type: "quests" },
      { type: "warn", title: "DEFEND · NEVER PUSH A SECRET",
        text: "Anything you push stays in the history, even after you delete the file. Make sure no .env file, key or password is on the list before you commit." },
      { type: "copy", title: "1 · PICK UP YOUR FILES", label: "COPY THE FIRST THREE LINES", text: PROMPTS.gitPickup,
        hint: "Run these in your project terminal, then stop and read what git status lists. If you see .env, anything with key in its name, or node_modules, stop and call your host." },
      { type: "copy", title: "2 · SAVE A VERSION", label: "COPY THE SAVE LINES", text: PROMPTS.gitSave },
      { type: "copy", title: "3 · POINT AT YOUR REPO", label: "COPY THE REMOTE LINE", text: PROMPTS.gitRemote,
        hint: "Swap in your own repo address. GitHub shows it on your empty repository page." },
      { type: "copy", title: "4 · UPLOAD IT", label: "COPY THE PUSH LINE", text: PROMPTS.gitPush,
        hint: "The first time, GitHub asks you to sign in. If Git says remote origin already exists, run git remote set-url origin with your address, then push again." },
      { type: "table", title: "WHAT EACH LINE DOES",
        head: ["COMMAND", "WHAT IT DOES"],
        rows: [
          ["git init", "Starts saving versions of this folder"],
          ["git add .", "Picks up every file in the folder"],
          ["git status", "Lists what is about to be saved. Read it"],
          ["git commit -m \"...\"", "Saves a version with a short note"],
          ["git branch -M main", "Names the main line of your work"],
          ["git remote add origin ...", "Tells Git where your GitHub repo is"],
          ["git push -u origin main", "Uploads it"],
        ] },
    ],
    quests: [
      { id: "repo", title: "Create an empty repository",
        do: "Create a new repository with the same name as your folder. Leave README, .gitignore and licence switched off so it stays empty.",
        ready: "GitHub shows an empty repository page with its address.",
        fallback: "GitHub blocked? Tell your host and keep a screenshot of your working build.",
        links: [["New repository", LINKS.githubNew, "github.svg"]],
        tick: "My empty repository exists" },
      { id: "status-read", title: "Read the git status list",
        do: "Run the first three lines below and read every file name before going further.",
        ready: "No .env, keys, passwords or node_modules on the list.",
        fallback: "See a secret? Stop and call your host before committing.",
        tick: "I read the list and it has no secrets" },
      { id: "pushed", title: "Push it",
        do: "Run the save, remote and push lines below.",
        ready: "Your files show on your GitHub repository page.",
        fallback: "Push failed? Copy the error (no passwords) and ask the coach what it means.",
        tick: "My files are on GitHub, or my host knows it is blocked" },
    ],
    clear: "Your files show on GitHub, or your host knows it is blocked and you have a screenshot.",
  },
  {
    id: "4-3", world: 4, short: "GO LIVE",
    kicker: "PUBLISH",
    title: "One import and it is live.",
    lead: "Vercel turns your GitHub repo into a web address anyone can open. Import the repo, press Deploy, then use the main action on the live link, not on localhost.",
    quests: [
      { id: "import", title: "Import your repo on Vercel",
        do: "Add New, then Project. Import the repo you just pushed. Leave the settings as they are, or use the ones the coach gave you (like build command npm run build, output dist).",
        ready: "Vercel shows the deploy running.",
        fallback: "Vercel blocked? Use your GitHub link plus a screenshot as proof.",
        links: [["Import to Vercel", LINKS.vercelNew, "vercel.svg"]],
        tick: "I imported my repo, or I chose another proof" },
      { id: "deployed", title: "Deploy and test the live link",
        do: "Press Deploy and wait. Open the vercel.app link and use the main action there.",
        ready: "The live link opens and the main action works on it.",
        fallback: "GitHub and Vercel both blocked? A short screen recording of the main action is your proof.",
        tick: "My live link works, or I have a recording" },
    ],
    blocks: [
      { type: "warn", title: "LOCALHOST IS NOT A LIVE LINK",
        text: "Your localhost address only opens on your own laptop. Share the vercel.app link, and test it before you share it." },
    ],
    clear: "Your live link works, or you have a screenshot or recording of it working in your preview.",
  },
  {
    id: "4-4", world: 4, short: "SHOWCASE",
    kicker: "SHARE ON HACKDEV PROJECTS",
    title: "Your build, on HackDev Projects.",
    lead: "HackDev Projects lists what the community builds. Sign in at hackdev.my and add your project. One screenshot is enough, so everyone in the room can get there, live link or not.",
    blocks: [
      { type: "copy", title: "YOUR DESCRIPTION", label: "COPY DESCRIPTION TEMPLATE", text: PROMPTS.description,
        hint: "Fill in each line and paste it as your project description. These are also your five answers for the final stage." },
      { type: "table", title: "WHAT TO PUT WHERE",
        head: ["FIELD", "WHAT TO PUT"],
        rows: [
          ["Screenshot", "At least one. The first is the cover. A photo of your screen is fine"],
          ["Title", "Your project's name"],
          ["Summary", "One line: who it is for and what it does"],
          ["Description", "Your five answers from the template"],
          ["Live link", "Your vercel.app link, if you have one. Never localhost"],
          ["Source", "Your GitHub link, if you have one"],
          ["Tech", "What the coach used, like HTML, CSS, JavaScript or React"],
        ] },
      { type: "note", title: "HEADS UP",
        text: "Projects may be reviewed before they appear, so yours might not show straight away. That is normal." },
    ],
    quests: [
      { id: "signed-in", title: "Sign in to HackDev",
        do: "Sign in at hackdev.my with the account from World 1.",
        ready: "You see your profile, signed in.",
        fallback: "Cannot sign in? Save your screenshot and description, and add it later.",
        links: [["Sign in to HackDev", LINKS.hackdevLogin, "hackdev.png"]],
        tick: "I am signed in to HackDev", highlight: true },
      { id: "submitted", title: "Add your project",
        do: "Open HackDev Projects and add yours with at least one screenshot and your five-line description.",
        ready: "Your project is submitted.",
        fallback: "Form not working? Show your host your screenshot and description instead.",
        links: [["HackDev Projects", LINKS.hackdevProjects, "hackdev.png"]],
        tick: "My project is submitted to HackDev Projects" },
    ],
    clear: "Your project is submitted on HackDev Projects with at least one screenshot.",
  },
  {
    id: "4-5", world: 4, short: "FINAL", boss: true, final: true,
    kicker: "FINAL STAGE · EXPLAIN YOUR BUILD",
    title: "Who it helps, what you tested, what is next.",
    lead: "Answer five questions out loud in about a minute, with your build on screen. Then pick how far you got today and write one next step.",
    blocks: [
      { type: "list", title: "SAY THESE OUT LOUD, IN ABOUT A MINUTE", ordered: true,
        items: [
          "Who is this for?",
          "What is the one thing it does?",
          "What did you test, and how?",
          "What broke, and what did you fix?",
          "What would you build next?",
        ] },
    ],
    ranks: [
      ["SET UP", "My tools are ready and the coach started its Setup Gate."],
      ["PLAN", "The coach wrote my brief and design, and I approved a first Work Card."],
      ["BUILD", "A Work Card is built and I opened it in the preview."],
      ["CHECK", "I used the main action myself and recorded it in build-status.md."],
      ["SHIP", "My project is on GitHub, and live on Vercel or recorded."],
      ["SHOW", "My project is on HackDev Projects and I can explain it in a minute."],
    ],
    clear: "You picked how far you got and wrote one next step.",
  },
];
