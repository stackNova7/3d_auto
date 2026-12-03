// Every word on the site lives here. Edit this file to change the portfolio.

export const ME = {
  name: 'Deepak Kumar',
  line: 'AI/ML student at BMSIT, Bengaluru. I build full-stack apps and the models behind them.',
  email: 'krd04197@gmail.com',
  github: 'https://github.com/stackNova7',
  linkedin: 'https://www.linkedin.com/in/deepak-kumar-65a192340',
  // Put a PDF in /public and write its path here, e.g. '/resume.pdf', to show a resume button.
  resume: null as string | null,
  // Painted on the back of the auto.
  slogan: ['Still learning.', 'Still shipping.'],
  plate: 'KA 04 DK 2028',
}

export type PlaceId =
  | 'bmsit' | 'foodwise' | 'leaf' | 'uptime' | 'teamflow' | 'spendx' | 'garage' | 'post'

export interface Link { label: string; href: string }
export interface Table { caption: string; head: string[]; rows: string[][]; best?: number }

export interface Place {
  id: PlaceId
  /** What it is, e.g. the project name. */
  name: string
  /** What it looks like in the city. */
  spot: string
  kind: 'project' | 'about' | 'skills' | 'contact'
  /** One line for lists. */
  short: string
  body: string[]
  points?: string[]
  table?: Table
  groups?: { name: string; items: string; where: string }[]
  stack?: string[]
  credit?: string
  links?: Link[]
  color: string
}

// The order here is the order of the tour. It follows the roads, so the auto never has to turn back.
export const PLACES: Place[] = [
  {
    id: 'foodwise',
    name: 'FoodWise',
    spot: 'Darshini canteen',
    kind: 'project',
    short: 'Forecasts how much a college mess should cook',
    body: [
      'A mess manager has to guess how much to cook tomorrow. FoodWise gives a number for every dish with a range around it, and the reasons in plain words.',
      'When cooked food is left over, it finds nearby kitchens, langars and shelters that can take it while the food is still safe.',
    ],
    points: [
      'Picks the best model for each canteen by walk-forward backtest, then shadows it with a challenger before switching.',
      'Kitchen log works offline on a phone, in English and Hindi.',
      'Each canteen’s data stays separate through PostgreSQL row-level security.',
    ],
    stack: ['React', 'TypeScript', 'Tailwind CSS', 'TanStack Query', 'Recharts', 'Leaflet', 'FastAPI', 'PostgreSQL'],
    credit: 'Team project. I work on the frontend.',
    links: [
      { label: 'Open FoodWise', href: 'https://foodwise-iota.vercel.app' },
      { label: 'View code', href: 'https://github.com/stackNova7/FoodWise_4472' },
    ],
    color: '#f5b82e',
  },
  {
    id: 'leaf',
    name: 'Plant leaf disease',
    spot: 'Lalbagh glass house',
    kind: 'project',
    short: 'Tells a healthy leaf from a diseased one',
    body: [
      'A leaf photo goes in, and it comes out as healthy or diseased. Each image becomes 77 colour, texture and shape features, and three classifiers compete on them.',
      'The winner was picked by cross-validation on the training set only. The 4,558 test images had no part in the choice.',
    ],
    table: {
      caption: 'Test set results, all 77 features',
      head: ['Model', 'Accuracy', 'F1'],
      rows: [
        ['SVM (RBF)', '99.45%', '99.68%'],
        ['Random forest', '99.17%', '99.51%'],
        ['KNN', '98.53%', '99.15%'],
      ],
      best: 0,
    },
    points: ['PCA made training faster but lowered accuracy for every model, so the final one skips it.'],
    stack: ['Python', 'scikit-learn', 'PlantVillage dataset'],
    credit: 'Machine Learning case study with Nandan T, guided by Dr. Deepak D J.',
    links: [{ label: 'View code and report', href: 'https://github.com/stackNova7/plant-leaf-disease-classification' }],
    color: '#2e9e62',
  },
  {
    id: 'uptime',
    name: 'Uptime and logs',
    spot: 'Signal tower',
    kind: 'project',
    short: 'Watches websites and opens an incident when one stays down',
    body: [
      'A self-hosted monitor. It checks websites and ports on a schedule, opens an incident when one stays down, and keeps the logs right beside it.',
    ],
    points: [
      'A flap guard waits for three failures in a row, so one blip never pages anyone.',
      'The database is the scheduler. Several can run at once without checking the same site twice.',
      'A test kills a real worker mid-check to prove no result is counted twice.',
      'Dashboard shows p50, p95 and p99 latency live over Server-Sent Events.',
    ],
    stack: ['TypeScript', 'Next.js', 'Fastify', 'BullMQ', 'PostgreSQL', 'TimescaleDB', 'Redis'],
    links: [{ label: 'View code', href: 'https://github.com/stackNova7/UPTIME_AND_LOGMONITORING' }],
    color: '#2b6fc2',
  },
  {
    id: 'spendx',
    name: 'SpendX',
    spot: 'The gullak',
    kind: 'project',
    short: 'Tracks spending and budgets',
    body: ['A personal finance tracker. Log what you spend, set a budget, and see where the month went on one dashboard.'],
    points: ['REST API on Node.js and Express with MongoDB behind it, deployed on Vercel.'],
    stack: ['React', 'Node.js', 'Express', 'MongoDB'],
    links: [
      { label: 'Open SpendX', href: 'https://spendx-xi.vercel.app' },
      { label: 'View code', href: 'https://github.com/stackNova7/SpendX' },
    ],
    color: '#c9622f',
  },
  {
    id: 'teamflow',
    name: 'TeamFlow',
    spot: 'Tech park office',
    kind: 'project',
    short: 'Projects, tasks and teammates in one place',
    body: [
      'Project management for teams: workspaces, projects, tasks, assignments and comments, with roles and email invites.',
    ],
    points: [
      'Sign-in with JWT access and refresh tokens, and bcrypt password hashing.',
      'Architecture, API and database schema are documented in the repository.',
    ],
    stack: ['React', 'Node.js', 'Express', 'MongoDB', 'Firebase'],
    links: [
      { label: 'Open TeamFlow', href: 'https://teamflow-dusky.vercel.app' },
      { label: 'View code', href: 'https://github.com/stackNova7/Teamflow' },
    ],
    color: '#8a4fbf',
  },
  {
    id: 'bmsit',
    name: 'About me',
    spot: 'BMSIT college',
    kind: 'about',
    short: 'Who I am and what I am studying',
    body: [
      'I am in the third year of a B.E. in Artificial Intelligence and Machine Learning at BMS Institute of Technology and Management, Bengaluru, graduating in 2028.',
      'I learn by building: a monitoring system, a food forecasting platform, a leaf disease classifier. Some are course work, some are team projects, and each one says which.',
      'I am looking for a software engineering, full-stack or AI/ML internship.',
    ],
    points: [
      'B.E. Artificial Intelligence and Machine Learning, 2024 to 2028',
      'Programming in C, Infosys Springboard, January 2025',
    ],
    color: '#d23a2e',
  },
  {
    id: 'garage',
    name: 'Skills',
    spot: 'The garage',
    kind: 'skills',
    short: 'What I work with, and where I used it',
    body: ['Each tool is listed with the place in this city where you can check it.'],
    groups: [
      { name: 'Interfaces', items: 'React, Next.js, TypeScript, Tailwind CSS', where: 'FoodWise, TeamFlow, SpendX' },
      { name: 'Servers', items: 'Node.js, Express, Fastify, FastAPI', where: 'Uptime and logs, TeamFlow, SpendX' },
      { name: 'Data', items: 'PostgreSQL, TimescaleDB, MongoDB, MySQL, Redis', where: 'Uptime and logs, TeamFlow' },
      { name: 'Machine learning', items: 'Python, scikit-learn', where: 'Plant leaf disease' },
      { name: 'Everyday tools', items: 'Git, GitHub, Docker, Vercel, VS Code', where: 'All of them' },
    ],
    color: '#1f8a5b',
  },
  {
    id: 'post',
    name: 'Contact',
    spot: 'Post office',
    kind: 'contact',
    short: 'Write to me',
    body: ['An internship, a project, or a question about anything you saw on the way. Email reaches me fastest.'],
    color: '#c22f3f',
  },
]

export const placeById = (id: PlaceId) => PLACES.find((p) => p.id === id)!
export const nextPlace = (id: PlaceId) => PLACES[(PLACES.findIndex((p) => p.id === id) + 1) % PLACES.length]
