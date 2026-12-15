// Shared types for the site content and metadata.

export type Lang = 'en' | 'ar';
export type T = { en: string; ar: string };

export interface DemoMeta {
  slug: string;
  /** Fictional domain shown in the browser frame, e.g. "darsmile.jo" */
  domain: string;
  name: T;
  /** e.g. "Dental clinic" */
  type: T;
  /** One-line brand promise, shown under the name on the case study */
  tagline: T;
  /** The client's problem, 1–2 sentences */
  brief: T;
  /** What the site does about it, 1–2 sentences */
  solution: T;
  /** 4–6 short feature lines ("Step-by-step online booking") */
  features: { en: string[]; ar: string[] };
  /** Names of the pages/views inside the demo */
  pages: { en: string[]; ar: string[] };
  /** Hash-route ids for those pages, same order (e.g. ['', 'menu', 'story', 'visit']). */
  views?: string[];
  /** 4–5 brand colours, first = primary */
  palette: { name: T; hex: string }[];
  /** Typefaces used, with role ("Headings", "Body", "Arabic") */
  fonts: { role: T; family: string }[];
  /** Google Fonts css2 URL with every family/weight the demo uses (Latin + Arabic) */
  fontsUrl: string;
  /** Page background colour, used for theme-color + the frame */
  themeColor: string;
}
