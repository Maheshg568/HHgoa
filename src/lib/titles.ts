// Fun "builder title" generator for the Builder ID card.

const ADJECTIVES = [
  "Midnight",
  "Coffee-Powered",
  "Terminal",
  "Beachside",
  "Insomniac",
  "Vibes-Only",
  "Solo",
  "Weekend",
  "Pixel",
  "Async",
  "Full-Stack",
  "Open-Source",
  "Ramen-Fueled",
  "Caffeinated",
  "Serverless",
  "Bootstrapped",
  "Late-Night",
  "Hyper",
  "Quantum",
  "Tab-Hoarder",
  "Rubber-Duck",
  "Yak-Shaving",
  "0x",
  "Diamond-Hands",
  "Ctrl-Z",
  "Sunset",
  "Gradient",
  "Headless",
  "Edge-First",
  "Type-Safe",
];

const NOUNS = [
  "Shipper",
  "Architect",
  "Tinkerer",
  "Hacker",
  "Wizard",
  "Mechanic",
  "Operator",
  "Maestro",
  "Conjurer",
  "Smith",
  "Surfer",
  "Alchemist",
  "Wrangler",
  "Whisperer",
  "Demigod",
  "Goblin",
  "Cartographer",
  "Tactician",
  "Gardener",
  "Polymath",
  "Renaissance",
  "Glue",
  "Sorcerer",
  "Pilot",
];

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function randomTitle(prev?: string): string {
  let title = `${pick(ADJECTIVES)} ${pick(NOUNS)}`;
  let guard = 0;
  while (title === prev && guard < 8) {
    title = `${pick(ADJECTIVES)} ${pick(NOUNS)}`;
    guard += 1;
  }
  return title;
}

export const ROLE_OPTIONS = [
  "Builder",
  "Designer",
  "Founder",
  "Hacker",
  "Investor",
  "PM",
  "Researcher",
  "Student",
];

export const STACK_SUGGESTIONS = [
  "TypeScript",
  "React",
  "Rust",
  "Python",
  "Swift",
  "AI / ML",
  "Solidity",
  "Figma",
  "Go",
  "tRPC",
];
