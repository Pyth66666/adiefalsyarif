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
  start: `Act as my coding coach for HackDev Build Quest. I am new to coding.
Only touch files inside this folder.

PHASE 1: FIREWALL CHECK (before anything else)
- Ask before running anything. Then run node -v, npm -v and git --version and show me each result.
- If a tool is missing, help me install it and run the check again.
- Ask for my name and email for Git and set them with git config --global.
- Show a short table with OK or FAIL for each check. Then wait until I type "cleared".

PHASE 2: PLAN (only after I type "cleared")
- Interview me one question at a time: who will use this, the one main feature, and what we are NOT building today. I can reply in Malay or English.
- If my idea needs logins, payments, a database or live data, suggest a simpler version that runs fully in the browser.
- Create: docs/brief.md, docs/stack.md, docs/style.md, docs/roadmap.md, docs/savefile.md and missions/01-<short-name>.md.
- Each Mission Card lists: the goal, the limits, and one test I can do myself to prove it works.
- Wait for me to approve Mission Card 01.

HOUSE RULES
- One Mission Card at a time. When one is done, tell me how to open the preview and what to try, then stop.
- Before any terminal command, tell me in one line what it does.
- Never ask for, save or show passwords, API keys or real personal details. Use fake sample data.
- Update docs/savefile.md after every Mission Card.`,

  resume: `Continue my HackDev Build Quest project.
Read docs/savefile.md, docs/brief.md, docs/roadmap.md and the missions folder before doing anything.
Reply in three lines: what is finished, what is half done, and the next Mission Card.
Do not redo finished work. Wait until I type "go".`,

  review: `Red team the Mission Card you just finished. Compare it with docs/brief.md, docs/style.md and docs/roadmap.md.
Do not edit any code. Reply in exactly this format:

RESULT: SECURE, PATCH or REBUILD
WEAK SPOTS: up to three, worst first
NEXT MOVE: the one smallest change that gets the main feature working

Then wait for me.`,

  gitPickup: `git init
git add .
git status`,

  gitSave: `git commit -m "First working version"
git branch -M main`,

  gitRemote: `git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git`,

  gitPush: `git push -u origin main`,

  description: `Built for:
It lets them:
How I tested it:
A bug I hit and how I fixed it:
What I want to add next:`,
};

const WORLDS = [
  { n: 1, name: "ARRIVE", time: "0:00 - 0:30", theme: "field",
    goal: "Your laptop is loaded, your accounts work, and you got past the Firewall." },
  { n: 2, name: "PLAN", time: "0:30 - 1:10", theme: "forest",
    goal: "The coach has your plan in files and you said yes to Mission Card 01." },
  { n: 3, name: "BUILD", time: "1:10 - 2:10", theme: "circuit",
    goal: "Your main feature works, built and tested one mission at a time." },
  { n: 4, name: "SHIP", time: "2:10 - 3:00", theme: "castle",
    goal: "Tested, backed up on GitHub, online or recorded, and posted on HackDev Projects." },
];

const LEVELS = [
  // ───────────── WORLD 1 · ARRIVE ─────────────
  {
    id: "1-1", world: 1, short: "START",
    kicker: "PRESS START",
    title: "Ship your first app with an AI coach.",
    lead: "Three hours, four worlds, one working app. An AI coach writes code with you, but you call the shots and you test every piece. Beat a stage to open the next one.",
    blocks: [
      { type: "rule", title: "CORE RULE · TEST BEFORE TRUST",
        text: "AI writes fast. You decide what to trust. Nothing counts as done until you have tried it with your own hands." },
      { type: "table", title: "HACK · DEVELOP · DEFEND · SHIP",
        head: ["MOVE", "YOU", "RESULT"],
        rows: [
          ["Hack", "Explain your idea to the coach", "A plan in files and your first Mission Card"],
          ["Develop", "Say yes to one Mission Card", "One small piece that works"],
          ["Defend", "Try the main feature yourself", "You know it works, not just hope"],
          ["Ship", "Back it up and put it online", "A project page you can show off"],
        ] },
      { type: "list", title: "WHAT YOU TAKE HOME",
        items: [
          "A project folder with your plan and a save file that remembers where you stopped.",
          "An app whose main feature you tested yourself.",
          "Evidence: a live link, a screen recording or a screenshot.",
          "A spot for your project on HackDev Projects.",
        ] },
      { type: "warn", title: "DEFEND · THINK BEFORE YOU PASTE",
        text: "Make up your sample data. No passwords, keys, IC numbers or other people's details go into any AI tool." },
    ],
    quiz: [
      { q: "The coach says it finished and the page opens. Can you trust it yet?",
        options: ["Yes, the AI said so", "Not until I try the main feature myself", "Yes, there are no red errors"],
        answer: 1,
        explain: "Test before trust. Only your own test counts." },
    ],
    clear: "You know the house rule and the four moves every piece of your app goes through.",
  },
  {
    id: "1-2", world: 1, short: "GEAR UP",
    kicker: "LOAD YOUR GEAR",
    title: "Grab your gear.",
    lead: "Five pickups before any code. Each one tells you what to do, how to know it worked, and a plan B. Tick it only when it is true.",
    quests: [
      { id: "editor", title: "Get a code editor",
        do: "Pick one: VS Code (what this session uses), Cursor or Antigravity. The last two are VS Code with extra AI features. Install it and launch it once.",
        ready: "The editor opens on your laptop.",
        fallback: "You already have one of these? Use it. One editor is enough.",
        links: [["VS Code", LINKS.vscode, "vscode.png"], ["Cursor", LINKS.cursor, "cursor.svg"], ["Antigravity", LINKS.antigravity, "antigravity.png"]],
        tick: "My editor launches, or I am sharing with a friend" },
      { id: "node-git", title: "Get Node.js and Git",
        do: "Node.js lets your app run. Git keeps a history of your work. Windows: run both installers and click through with the defaults. Mac: install Node.js, then open Terminal and run xcode-select --install to get Git.",
        ready: "Both installs finished. The coach confirms they work at the Firewall.",
        fallback: "Blocked by admin rights or slow Wi-Fi? Flag your host. On Windows you can also try winget install OpenJS.NodeJS.LTS and winget install Git.Git in PowerShell.",
        links: [["Node.js LTS", LINKS.node, "nodejs.svg"], ["Git", LINKS.git, "git.svg"]],
        tick: "Node.js and Git are installed, or my host knows" },
      { id: "hackdev", title: "Sign in to HackDev",
        do: "Sign in at hackdev.my using an email you read. This is the account your project gets posted under at the end.",
        ready: "You are signed in and can open your HackDev profile.",
        fallback: "Sign-in not working? Tell your host and carry on. You can post your project later.",
        links: [["Sign in to HackDev", LINKS.hackdevLogin, "hackdev.png"]],
        tick: "I am signed in to HackDev, or my host knows", highlight: true },
      { id: "github", title: "Get a GitHub account",
        do: "Sign up or sign in. GitHub is your backup in the cloud. Choose a username you are proud of: it shows up in your project link.",
        ready: "Your GitHub profile page loads.",
        fallback: "GitHub blocked? Tell your host. A screenshot of your app is still valid evidence.",
        links: [["Sign up for GitHub", LINKS.github, "github.svg"]],
        tick: "GitHub works, or my host knows it is blocked" },
      { id: "vercel", title: "Get a Vercel account",
        do: "Sign up with the GitHub button so both accounts are connected. Vercel is what puts your app on the internet.",
        ready: "You see the Vercel dashboard, logged in with GitHub.",
        fallback: "Cannot sign up? Plan to show a screenshot or a short recording instead. Going online is a bonus, not a must.",
        links: [["Sign up for Vercel", LINKS.vercel, "vercel.svg"]],
        tick: "Vercel works, or I will use screenshot evidence" },
    ],
    clear: "All five ticked, each one true or on its plan B.",
  },
  {
    id: "1-3", world: 1, short: "BASE CAMP",
    kicker: "SET UP YOUR PROJECT",
    title: "Set up base camp.",
    lead: "Make a home for your app and invite the AI coach in. The coach does the terminal checks with you in the next stage, so no typing commands yet.",
    blocks: [
      { type: "quests" },
      { type: "table", title: "HOTKEYS",
        head: ["OPEN", "WINDOWS", "MAC"],
        rows: [
          ["Files", "Ctrl+Shift+E", "Cmd+Shift+E"],
          ["Terminal", "Ctrl+J", "Cmd+J"],
          ["Extensions", "Ctrl+Shift+X", "Cmd+Shift+X"],
          ["Command palette", "Ctrl+Shift+P", "Cmd+Shift+P"],
        ] },
      { type: "warn", title: "DEFEND · RULE ZERO",
        text: "If you cannot say what a command does, do not run it. Ask your host first. And no passwords or keys in the AI chat, ever." },
    ],
    quests: [
      { id: "folder", title: "Create a project folder",
        do: "Make a new empty folder named after your idea, all lowercase with dashes, like kl-food-finder or club-event-list. Put it somewhere easy to find, like Documents.",
        ready: "Your empty project folder exists.",
        fallback: "No idea yet? Call it my-first-app. You can rename it later.",
        tick: "My project folder exists" },
      { id: "open", title: "Open the folder in your editor",
        do: "In the editor, go to File, then Open Folder, and pick your project folder. If it asks whether you trust this folder, say yes. It is yours.",
        ready: "Your folder name shows at the top of the Files panel.",
        fallback: "Only a single file opened? Go to File, then Open Folder, and pick the folder itself.",
        tick: "My folder is open in the editor" },
      { id: "kilo", title: "Add Kilo Code",
        do: "Open Extensions, search for Kilo Code and install it. This is the AI coach that can read and write files in your folder.",
        ready: "The Kilo Code icon appears in the side bar.",
        fallback: "Search shows nothing? Use the Kilo Code button on this quest.",
        links: [["Kilo Code for VS Code", LINKS.kilo, "kilo.svg"]],
        tick: "Kilo Code is in my side bar, or I am sharing with a friend" },
    ],
    clear: "All three ticked, each one true or on its plan B.",
  },
  {
    id: "1-4", world: 1, short: "BOSS", boss: true,
    kicker: "BOSS STAGE · WAKE UP THE COACH",
    title: "The Firewall.",
    lead: "Kilo Code needs an AI model to think with. Once it has one, you paste the start prompt and the coach scans your laptop. Nobody gets past the Firewall until Node, npm and Git all check out.",
    quests: [
      { id: "model", title: "Connect a model",
        do: "Open Kilo Code, sign in to it, and choose a model from the menu at the bottom of the chat. Pick a free one, or whichever your host tells you.",
        ready: "You type a quick hello and it replies without a key or billing error.",
        fallback: "Already pay for an AI coding helper that can open your folder and run commands? That works too. If your host hands out a provider key, add it in Kilo Code settings under Providers.",
        tick: "Kilo Code replies to me" },
      { id: "boot", title: "Paste the start prompt",
        do: "Copy the start prompt below and paste it into the Kilo Code chat. Not a chat website: those cannot see your folder.",
        ready: "The coach asks if it may run node -v, npm -v and git --version.",
        fallback: "Coach says it cannot see files? Turn on file access in Kilo Code and paste again.",
        tick: "The start prompt is in Kilo Code" },
      { id: "gate", title: "Get through the Firewall",
        do: "Allow the three checks. They only print version numbers. Give your real name and email when the coach sets up Git. If something is missing, it helps you install it and checks again.",
        ready: "The coach shows OK for Node, npm, Git and your Git name.",
        fallback: "Still FAIL after installing? Close the terminal, open a new one and ask the coach to check again.",
        tick: "Every check says OK" },
      { id: "cleared", title: "Get the all-clear",
        do: "Put your hand up. Your host looks at the result, then you type cleared to the coach. Read the next stage while you wait.",
        ready: "Your host has seen your Firewall table.",
        fallback: "Doing this on your own? Read the host checklist below and clear yourself.",
        tick: "My host cleared me, or I checked it myself" },
    ],
    blocks: [
      { type: "copy", title: "START PROMPT", label: "COPY START PROMPT", text: PROMPTS.start,
        hint: "Goes into Kilo Code, not a chat website." },
      { type: "warn", title: "DEFEND · A KEY IS A PASSWORD",
        text: "If you use an API key, it lives in Kilo Code settings only. Never in the chat, a screenshot, a slide or any project file. Once a key is pushed to GitHub, treat it as stolen, even if you delete it later." },
      { type: "table", title: "HOST CHECKLIST",
        head: ["CHECK", "LOOKS GOOD", "IF NOT"],
        rows: [
          ["Folder", "Files panel shows the project folder", "Open the folder again"],
          ["Coach access", "The coach can list the folder", "Turn on file access in Kilo Code"],
          ["Node, npm, Git", "Each shows a version number", "Install, new terminal, check again"],
          ["Git name", "Real name and email set", "Ask the coach to set them again"],
          ["Model", "Kilo Code replies", "Sign in again or switch model"],
        ] },
    ],
    clear: "The coach replies, every Firewall check says OK with your Git name set, and someone cleared you.",
  },

  // ───────────── WORLD 2 · PLAN ─────────────
  {
    id: "2-1", world: 2, short: "WORD DOJO",
    kicker: "LEARN THE LINGO",
    title: "Learn the lingo.",
    lead: "Flip these while the coach interviews you. One big idea first: AI tools differ by what they can see. The more they see, the more they can do.",
    blocks: [
      { type: "table", title: "KINDS OF AI HELPER",
        head: ["HELPER", "CAN SEE", "GOOD AT"],
        rows: [
          ["Chatbot in a browser", "Only what you paste in", "Ideas and explanations"],
          ["Autocomplete in the editor", "The file you are typing in", "Finishing a line or two"],
          ["Coding agent (Kilo Code)", "Your whole folder, when you allow it", "Changing many files and running commands"],
        ] },
      { type: "glossary", title: "WORD CARDS",
        items: [
          ["EDITOR", "Your workshop. Files on the left, code in the middle, terminal at the bottom, coach on the side."],
          ["TERMINAL", "Where you type commands for your computer instead of clicking."],
          ["CODING AGENT", "An AI that can open, write and test files in your folder, but only with your yes."],
          ["MODEL", "The AI brain doing the thinking. Different models, different strengths."],
          ["PROVIDER", "The company that runs the model and lets you use it."],
          ["API KEY", "A secret code that bills a provider. Guard it like your bank PIN."],
          ["TOKEN", "A piece of a word. AI usage is measured in tokens."],
          ["PROMPT", "What you tell the AI. Good prompts say the goal, the limits and how to check it."],
          ["CONTEXT", "Everything the AI can see right now. If it is not in context, the AI does not know it."],
          ["SPEC", "Your plan in writing: who it is for, what it does, how it looks, how to test it."],
          ["MISSION CARD", "One bite-sized task: the goal, the limits, and a test you can do yourself."],
          ["LOCALHOST", "Your laptop pretending to be a website. Only you can open it."],
          ["REPO", "Your project plus its full history of saves. GitHub stores a copy online."],
          ["DEPLOY", "Putting your app online so anyone with the link can use it."],
          ["RED TEAM", "Attacking your own work to find weak spots before someone else does."],
        ] },
    ],
    quiz: [
      { q: "Which helper can open every file in your project and run commands when you allow it?",
        options: ["A chatbot in a browser", "Autocomplete in the editor", "A coding agent like Kilo Code"],
        answer: 2, explain: "Coding agents work across your folder, with your permission." },
      { q: "Your app runs at localhost. Can your friend open that link on their phone?",
        options: ["Yes", "No, localhost is only my laptop"],
        answer: 1, explain: "Localhost never leaves your laptop. Deploying gives you a link others can open." },
    ],
    clear: "Your host or the coach can use any of these words and you will follow along.",
  },
  {
    id: "2-2", world: 2, short: "WHY PLAN",
    kicker: "WHY THE COACH ASKS FIRST",
    title: "Plan first, code second.",
    lead: "The coach will ask you questions for a while before it writes any code. That is on purpose. Your answers become the plan, and the plan lives in files.",
    blocks: [
      { type: "table", title: "PROMPT-AND-PRAY VS PLAN-FIRST",
        head: ["PROMPT-AND-PRAY", "PLAN-FIRST"],
        rows: [
          ["\"Make me an app\"", "\"Make a page where my club can see this month's events\""],
          ["AI guesses what you want", "You say exactly what you want"],
          ["Bugs pile up at the end", "Bugs get caught one mission at a time"],
          ["Plan lost in a long chat", "Plan saved in files"],
        ] },
      { type: "rule", title: "CORE RULE · SAVE TO DISK",
        text: "The chat forgets. Your files remember." },
      { type: "note", title: "PRO TIP",
        text: "Answer each question properly, in Malay or English. Be clear about who will use your app. Apps built for \"everyone\" usually end up useful to no one." },
    ],
    quiz: [
      { q: "Which opening keeps YOU in control of what gets built?",
        options: ["\"Make me an app\"", "\"Make a page where my club can see this month's events, sorted by date\""],
        answer: 1, explain: "Clear requests mean you decide the scope, not the AI." },
      { q: "Where should the real plan live?",
        options: ["In the chat history", "In files in my project folder"],
        answer: 1, explain: "Save to disk. Files survive when chats get too long." },
    ],
    clear: "You know why the plan goes into files, and why the coach asks before it builds.",
  },
  {
    id: "2-3", world: 2, short: "MAP ROOM",
    kicker: "YOUR PLAN FILES",
    title: "Read the map before you move.",
    lead: "The coach turns your answers into a handful of plan files plus your first Mission Card. You only approve one card at a time, not the whole plan.",
    blocks: [
      { type: "table", title: "FILES THE COACH WRITES",
        head: ["FILE", "HOLDS"],
        rows: [
          ["docs/brief.md", "Who it is for, the one main feature, what we skip today"],
          ["docs/stack.md", "How it is built and where its data is kept"],
          ["docs/style.md", "Colours, fonts, layout, and how it looks on a phone"],
          ["docs/roadmap.md", "Every mission, in order"],
          ["docs/savefile.md", "What is done, what is next, what you tested"],
          ["missions/01-*.md", "Your first Mission Card"],
        ] },
      { type: "table", title: "TWO BUILD TYPES",
        head: ["TYPE", "EXAMPLE", "HOW YOU TEST IT"],
        rows: [
          ["Info site", "A club page, a menu, an event guide", "Read it and click every button"],
          ["Browser tool", "A to-do list, a budget tracker", "Add, change and delete, then reload and check it stayed"],
        ] },
      { type: "warn", title: "BIG IDEA? SHRINK IT FOR TODAY",
        text: "Logins, payments, databases and live data are for a later session. If your idea needs them, the coach suggests a version that runs in the browser only. Say yes. It is level one, not the final boss." },
      { type: "table", title: "SAY IT LIKE THIS",
        head: ["INSTEAD OF", "TRY"],
        rows: [
          ["\"Make it look nice\"", "\"Dark background, green buttons, big readable text\""],
          ["\"Like Grab\"", "\"Cards in a grid, each with a photo and a price\""],
          ["\"Cool fonts\"", "\"One simple font, bold for titles\""],
          ["\"Mobile friendly\"", "\"One column on phones, buttons as wide as the screen\""],
        ] },
    ],
    quests: [
      { id: "plan-written", title: "Get your plan written",
        do: "Keep answering until the coach has created the docs files and missions/01.",
        ready: "The docs folder and one Mission Card show in your Files panel.",
        fallback: "Coach stalled? Type: Please write the plan files now using my answers.",
        tick: "My plan files and Mission Card 01 exist" },
      { id: "one-sentence", title: "Explain Mission Card 01 in one breath",
        do: "Read the card, then say out loud in one sentence what it will build.",
        ready: "You can say it without looking.",
        fallback: "Too much for one sentence? Ask the coach to split it into smaller cards.",
        tick: "I can explain Mission Card 01 in one sentence" },
      { id: "has-check", title: "Find the test",
        do: "Find the line on the card that says how you will check it worked.",
        ready: "It is a test you can do yourself, like clicking something and seeing a result.",
        fallback: "No test written? Ask the coach to add one before you approve.",
        tick: "Mission Card 01 has a test I can do, and I approved it" },
    ],
    clear: "You know what each plan file holds, and you approved exactly one Mission Card.",
  },

  // ───────────── WORLD 3 · BUILD ─────────────
  {
    id: "3-1", world: 3, short: "MISSIONS",
    kicker: "HOW BUILDING WORKS",
    title: "Small missions, fast wins.",
    lead: "The coach builds one Mission Card and stops. You open the app, try it, and only then say go or fix it.",
    blocks: [
      { type: "table", title: "GOOD MISSION VS BAD MISSION",
        head: ["GOOD", "BAD"],
        rows: [
          ["\"Add a form to create an event\"", "\"Build everything\""],
          ["Has a test you can do", "Done is whatever the AI says"],
          ["Finished in one go", "Keeps going until something breaks"],
        ] },
      { type: "table", title: "THE LOOP, EVERY MISSION",
        head: ["MOVE", "YOU", "THE COACH"],
        rows: [
          ["Hack", "Read the card, type: Start Mission Card 01", "Writes the card and its test"],
          ["Develop", "Watch what files it changes", "Builds that card only"],
          ["Defend", "Open the app and try it", "Fixes the one thing blocking you"],
          ["Ship", "Say go, or fix it", "Updates docs/savefile.md"],
        ] },
      { type: "note", title: "OPENING YOUR APP",
        text: "When a card is done, the coach tells you how to start a preview, often npm run dev, then a localhost link to open in your browser. Click around like a real user would." },
      { type: "warn", title: "ONE MISSION AT A TIME",
        text: "The coach may offer to keep going. You can say no. One tested mission beats three half-built ones." },
    ],
    quiz: [
      { q: "Which one means the mission is actually DONE?",
        options: ["The coach says done", "No red errors in the code", "The page opens", "I tried the main feature and it worked"],
        answer: 3, explain: "Test before trust. Only your own test counts." },
    ],
    quests: [
      { id: "card1-built", title: "Build Mission Card 01",
        do: "Type to the coach: Start Mission Card 01. Wait until it stops and tells you how to preview.",
        ready: "The coach is done and told you what to test.",
        fallback: "Hit an error? Copy the error message (never a key) and ask for the smallest fix.",
        tick: "Mission Card 01 is built and I opened the preview" },
    ],
    clear: "Keep missions small, and when something breaks you know exactly where to look.",
  },
  {
    id: "3-2", world: 3, short: "SAVE POINT",
    kicker: "WHERE YOUR PROGRESS LIVES",
    title: "Your save file.",
    lead: "Long chats make AI forget things. Your files never do. Every time a mission is done, the coach writes it into docs/savefile.md, so any new chat can load your save.",
    blocks: [
      { type: "copy", title: "CONTINUE PROMPT", label: "COPY CONTINUE PROMPT", text: PROMPTS.resume,
        hint: "Paste into a new Kilo Code chat when the old one gets slow or forgetful, or when you come back another day." },
      { type: "rule", title: "CORE RULE · SAVE TO DISK",
        text: "The chat forgets. Your files remember." },
    ],
    quiz: [
      { q: "The chat is huge and the coach keeps forgetting your decisions. Best move?",
        options: ["Keep going in the same chat", "Open a new chat and paste the continue prompt", "Delete everything and start over"],
        answer: 1, explain: "A fresh chat plus the continue prompt loads your save file." },
    ],
    clear: "You can close your laptop today and pick up tomorrow with one prompt.",
  },
  {
    id: "3-3", world: 3, short: "RED TEAM", boss: true,
    kicker: "BOSS STAGE · ATTACK YOUR OWN WORK",
    title: "The Red Team.",
    lead: "Hackers test systems by attacking them. Do the same to your app. After each mission, the red team prompt makes the coach hunt for problems in what it just built, instead of telling you it is perfect.",
    blocks: [
      { type: "copy", title: "RED TEAM PROMPT", label: "COPY RED TEAM PROMPT", text: PROMPTS.review,
        hint: "Paste into Kilo Code right after a mission is built." },
      { type: "table", title: "THREE POSSIBLE RESULTS",
        head: ["RESULT", "YOUR MOVE"],
        rows: [
          ["SECURE", "Note it in docs/savefile.md and start the next mission"],
          ["PATCH", "Ask for the one fix that unblocks the main feature, then test again"],
          ["REBUILD", "Something big is wrong. Stop and talk to your host before building more"],
        ] },
      { type: "note", title: "PRO TIP",
        text: "Got a long list of weak spots? Patch only the one that stops the main feature. Park the rest in your save file for later." },
    ],
    quiz: [
      { q: "The red team says PATCH and lists four weak spots. What do you ask for?",
        options: ["Fix all four at once", "The one fix that unblocks the main feature", "Start the whole app again"],
        answer: 1, explain: "Patch the blocker, test again, save the rest for later." },
      { q: "The red team says REBUILD. Next move?",
        options: ["Start the next mission anyway", "Stop and talk to your host before building more"],
        answer: 1, explain: "REBUILD means something big is off. Get help first." },
    ],
    quests: [
      { id: "mirror-run", title: "Red team your mission",
        do: "Paste the red team prompt into Kilo Code after Mission Card 01 is built.",
        ready: "You got a result: SECURE, PATCH or REBUILD.",
        fallback: "Coach starts editing code? Stop it and type: result only, no code changes.",
        tick: "I ran the red team and acted on the result" },
    ],
    clear: "You know SECURE, PATCH and REBUILD, and you patch only what blocks the main feature.",
  },

  // ───────────── WORLD 4 · SHIP ─────────────
  {
    id: "4-1", world: 4, short: "PLAYTEST",
    kicker: "DEFEND YOUR BUILD",
    title: "Playtest like a real user.",
    lead: "Looking good is not the same as working. Use the main feature from start to finish, check it on a phone-sized screen, and write what you tested in your save file.",
    quests: [
      { id: "main-action", title: "Play through the main feature",
        do: "Do what your user would do, from start to end, without touching any code. Press every button and link once.",
        ready: "The main feature works all the way through.",
        fallback: "Something broke? Back to World 3: one fix, then test again.",
        tick: "I used the main feature start to finish" },
      { id: "refresh", title: "Survive the F5 test",
        do: "If your app saves things: add something, change it, delete something, then press F5 to reload.",
        ready: "Everything you saved is still there after reloading.",
        fallback: "Your app does not save anything? Tick this and move on.",
        tick: "My data survives F5, or my app does not save data" },
      { id: "phone", title: "Check it on a phone screen",
        do: "In Chrome or Edge, press F12, then Ctrl+Shift+M (Cmd+Shift+M on Mac), and choose a phone.",
        ready: "Nothing scrolls sideways, text is easy to read, buttons are easy to tap, and the main feature still works.",
        fallback: "No F12 tools? Squeeze your browser window as thin as it goes.",
        tick: "It works on a phone-sized screen" },
      { id: "proof", title: "Collect your evidence",
        do: "Good: a screenshot of the main feature working. Better: a short screen recording. Best: a live link anyone can open. Write what you tested into docs/savefile.md.",
        ready: "Your save file lists what you tested, on which screen size, and what passed.",
        fallback: "Bursting with new ideas? Add them to a later list in your save file. Today is for finishing.",
        tick: "I have evidence and wrote it in my save file" },
    ],
    blocks: [
      { type: "warn", title: "THE F5 TEST",
        text: "If it disappears when you reload, it was never saved. It was only on screen." },
    ],
    clear: "The main feature works end to end, fits a phone screen, and your save file says what you tested.",
  },
  {
    id: "4-2", world: 4, short: "GITHUB",
    kicker: "BACK UP TO GITHUB",
    title: "Back it up on GitHub.",
    lead: "GitHub keeps your code safe off your laptop, and Vercel reads from it to put your app online. Anything you upload becomes public, so check the list first.",
    blocks: [
      { type: "quests" },
      { type: "warn", title: "DEFEND · KEEP SECRETS OUT OF GIT",
        text: "Git remembers everything, forever. A secret pushed once stays in the history even after you delete it. No .env files, keys or passwords in your commit." },
      { type: "copy", title: "1 · STAGE YOUR FILES", label: "COPY FIRST 3 COMMANDS", text: PROMPTS.gitPickup,
        hint: "Run in your project terminal, then stop and read the list git status shows. See .env, anything named key, or node_modules? Stop and call your host." },
      { type: "copy", title: "2 · SAVE A SNAPSHOT", label: "COPY SNAPSHOT COMMANDS", text: PROMPTS.gitSave },
      { type: "copy", title: "3 · LINK YOUR REPO", label: "COPY LINK COMMAND", text: PROMPTS.gitRemote,
        hint: "Replace the address with your own. GitHub shows it on your new empty repo page." },
      { type: "copy", title: "4 · UPLOAD", label: "COPY UPLOAD COMMAND", text: PROMPTS.gitPush,
        hint: "GitHub asks you to sign in the first time. If Git says origin already exists, run git remote set-url origin with your address and upload again." },
      { type: "table", title: "WHAT EACH COMMAND DOES",
        head: ["COMMAND", "MEANING"],
        rows: [
          ["git init", "Turn on history tracking for this folder"],
          ["git add .", "Get every file ready to save"],
          ["git status", "Show what is about to be saved. Read it!"],
          ["git commit -m \"...\"", "Save a snapshot with a short label"],
          ["git branch -M main", "Call your main timeline main"],
          ["git remote add origin ...", "Point at your repo on GitHub"],
          ["git push -u origin main", "Upload your snapshots to GitHub"],
        ] },
    ],
    quests: [
      { id: "repo", title: "Create an empty repo",
        do: "Make a new GitHub repository with the same name as your folder. Keep README, .gitignore and licence off so it starts empty.",
        ready: "GitHub shows an empty repo page with its address.",
        fallback: "GitHub blocked? Tell your host and keep a screenshot of your app.",
        links: [["New repository", LINKS.githubNew, "github.svg"]],
        tick: "My empty repo is ready" },
      { id: "status-read", title: "Read the list before you save",
        do: "Run the first three commands below and look at every file name in the list.",
        ready: "No .env, keys, passwords or node_modules in the list.",
        fallback: "Spotted a secret? Stop. Call your host before going further.",
        tick: "I read the list and found no secrets" },
      { id: "pushed", title: "Upload it",
        do: "Run the snapshot, link and upload commands below.",
        ready: "Your files show up on your GitHub repo page.",
        fallback: "Upload failed? Copy the error (no passwords) and ask the coach what it means.",
        tick: "My files are on GitHub, or my host knows it is blocked" },
    ],
    clear: "Your files are on GitHub, or your host knows it is blocked and you have a screenshot.",
  },
  {
    id: "4-3", world: 4, short: "GO LIVE",
    kicker: "PUT IT ONLINE",
    title: "Go live.",
    lead: "Vercel takes your GitHub repo and gives it a real web address. Import, deploy, then test the main feature on the live link.",
    quests: [
      { id: "import", title: "Import your repo into Vercel",
        do: "Click Add New, then Project, and pick the repo you just uploaded. Keep the default settings unless the coach gave you different ones.",
        ready: "Vercel shows your deploy running.",
        fallback: "Vercel blocked? Your GitHub link plus a screenshot is your evidence.",
        links: [["Import to Vercel", LINKS.vercelNew, "vercel.svg"]],
        tick: "I imported my repo, or chose other evidence" },
      { id: "deployed", title: "Deploy and test it live",
        do: "Click Deploy and wait. Open your new vercel.app link and use the main feature there.",
        ready: "The live link opens and the main feature works.",
        fallback: "Both GitHub and Vercel blocked? A short screen recording of the main feature is your evidence.",
        tick: "My live link works, or I have a recording" },
    ],
    blocks: [
      { type: "warn", title: "LOCALHOST STAYS ON YOUR LAPTOP",
        text: "Nobody else can open a localhost address. Share the vercel.app link, and open it yourself first." },
    ],
    clear: "Your live link works, or you have a screenshot or recording of the app working.",
  },
  {
    id: "4-4", world: 4, short: "PROJECTS",
    kicker: "POST IT ON HACKDEV",
    title: "Post it on HackDev Projects.",
    lead: "HackDev Projects is where the community shows what it builds. Sign in at hackdev.my and add yours. A screenshot is enough, so everyone can post, live link or not.",
    blocks: [
      { type: "copy", title: "PROJECT BLURB", label: "COPY BLURB TEMPLATE", text: PROMPTS.description,
        hint: "Fill in each line and use it as your project description. It doubles as your pitch for the final stage." },
      { type: "table", title: "WHAT TO FILL IN",
        head: ["FIELD", "WHAT GOES THERE"],
        rows: [
          ["Picture", "One or more screenshots. The first is the cover. A phone photo of your screen is OK"],
          ["Name", "What your project is called"],
          ["Tagline", "One line: who it helps and how"],
          ["Description", "Your filled-in blurb"],
          ["Live link", "Your vercel.app link if you have one. Never localhost"],
          ["Code", "Your GitHub repo link if you have one"],
          ["Built with", "What the coach used, like HTML, CSS and JavaScript, or React"],
        ] },
      { type: "note", title: "HEADS UP",
        text: "New projects may need a quick check before they show up. If yours is not visible yet, that is fine." },
    ],
    quests: [
      { id: "signed-in", title: "Sign in to HackDev",
        do: "Sign in at hackdev.my with your account from World 1.",
        ready: "You can see your profile.",
        fallback: "Sign-in trouble? Keep your screenshot and blurb and post later.",
        links: [["Sign in to HackDev", LINKS.hackdevLogin, "hackdev.png"]],
        tick: "I am signed in to HackDev", highlight: true },
      { id: "submitted", title: "Post your project",
        do: "Open HackDev Projects and add yours with at least one screenshot and your blurb.",
        ready: "Your project is submitted.",
        fallback: "Form acting up? Show your host your screenshot and blurb instead.",
        links: [["HackDev Projects", LINKS.hackdevProjects, "hackdev.png"]],
        tick: "My project is posted on HackDev Projects" },
    ],
    clear: "Your project is posted on HackDev Projects with at least one screenshot.",
  },
  {
    id: "4-5", world: 4, short: "FINAL", boss: true, final: true,
    kicker: "FINAL STAGE · PITCH IT",
    title: "One-minute pitch.",
    lead: "Put your app on screen and pitch it out loud in about a minute. Then pick the highest level you honestly reached today and set your next quest.",
    blocks: [
      { type: "list", title: "YOUR ONE-MINUTE PITCH", ordered: true,
        items: [
          "Who did you build this for?",
          "What does it do, in one sentence?",
          "How did you test it?",
          "What broke, and how did you fix it?",
          "What would you add next?",
        ] },
    ],
    ranks: [
      ["SET UP", "My tools work and the coach ran its Firewall check."],
      ["PLAN", "My plan files exist and I approved Mission Card 01."],
      ["BUILD", "Mission Card 01 is built and I opened the preview."],
      ["DEFEND", "I tested the main feature myself and logged it in my save file."],
      ["SHIP", "My code is on GitHub, and it is live or I have a recording."],
      ["SHOW", "My project is on HackDev Projects and I can pitch it in a minute."],
    ],
    clear: "You picked your level and wrote your next quest.",
  },
];
