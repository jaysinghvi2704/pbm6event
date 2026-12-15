export const HERO_ILLUSTRATION = '/src/assets/images/hero_baal_mela_1797316347652.jpg';

export const EVENT_ILLUSTRATIONS: Record<string, string> = {
  rangotsav: '/src/assets/images/cat_art_craft_1797316347840.jpg',
  one_minute: '/src/assets/images/cat_stage_talent_1797316346897.jpg',
  fancy_dress: '/src/assets/images/cat_sports_games_1797316347562.jpg',
  smart_baby: '/src/assets/images/cat_knowledge_stem_1797316348836.jpg',
};

const FALLBACK_LIST = [
  '/src/assets/images/cat_stage_talent_1797316346897.jpg',
  '/src/assets/images/cat_art_craft_1797316347840.jpg',
  '/src/assets/images/cat_sports_games_1797316347562.jpg',
  '/src/assets/images/cat_knowledge_stem_1797316348836.jpg',
];

export function getEventIllustration(eventId: string, index = 0): string {
  return EVENT_ILLUSTRATIONS[eventId] || FALLBACK_LIST[index % FALLBACK_LIST.length];
}
