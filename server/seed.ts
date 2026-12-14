export interface SeedCategory {
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
}

export const SEED_CATEGORIES: SeedCategory[] = [
  {
    name: "Action & Survival",
    slug: "action-survival",
    description:
      "High-stakes wasteland drives, zombie crushers, and vehicle upgrade challenges.",
    sortOrder: 1,
  },
  {
    name: "Run & Gun",
    slug: "run-and-gun",
    description:
      "Classic side-scrolling commando combat, heavy artillery, and boss battles.",
    sortOrder: 2,
  },
  {
    name: "Racing & Drift",
    slug: "racing-drift",
    description:
      "High-speed street tracks, nitro boosts, and precision corner drifting.",
    sortOrder: 3,
  },
  {
    name: "Arcade Classics",
    slug: "arcade-classics",
    description:
      "Fast-paced retro space shooters, wave defenders, and skill challenges.",
    sortOrder: 4,
  },
  {
    name: "Puzzle & Strategy",
    slug: "puzzle-strategy",
    description:
      "Tactical grid puzzles, logic challenges, and brain-training browser hits.",
    sortOrder: 5,
  },
];
