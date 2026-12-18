export const HERO_ILLUSTRATION =
  '/src/assets/images/hero_carnival_celebration_1797440638780.jpg';

export const EVENT_ILLUSTRATIONS: Record<string, string> = {
  rangotsav: '/src/assets/images/event_rangotsav_painting_1797440640093.jpg',
  fancy_dress: '/src/assets/images/event_fancy_dress_1797440638633.jpg',
  one_minute: '/src/assets/images/event_one_minute_stage_1797440640096.jpg',
  smart_baby: '/src/assets/images/event_smart_baby_booth_1797440638938.jpg',
};

const FALLBACK_LIST = [
  '/src/assets/images/event_rangotsav_painting_1797440640093.jpg',
  '/src/assets/images/event_fancy_dress_1797440638633.jpg',
  '/src/assets/images/event_one_minute_stage_1797440640096.jpg',
  '/src/assets/images/event_smart_baby_booth_1797440638938.jpg',
];

export interface EventCardTheme {
  accentBar: string;
  cardSurface: string;
  cardBorder: string;
  imageBg: string;
  eyebrowText: string;
  actionButton: string;
  resultSurface: string;
  resultBorder: string;
  modalAccentBg: string;
  modalSubtext: string;
}

const EVENT_THEMES: Record<string, EventCardTheme> = {
  rangotsav: {
    accentBar: 'from-rose-500 via-amber-400 to-orange-400',
    cardSurface: 'bg-gradient-to-b from-white to-rose-50/45',
    cardBorder: 'border-rose-200/80 hover:border-rose-300',
    imageBg: 'bg-amber-50/60',
    eyebrowText: 'text-rose-700',
    actionButton:
      'border-rose-200 bg-rose-50/90 text-rose-900 hover:bg-rose-600 hover:text-white hover:border-rose-600',
    resultSurface: 'bg-gradient-to-br from-white via-[#FFFDF9] to-rose-50/55',
    resultBorder: 'border-rose-200',
    modalAccentBg: 'bg-gradient-to-r from-rose-50/80 via-amber-50/70 to-white',
    modalSubtext: 'text-rose-700',
  },
  fancy_dress: {
    accentBar: 'from-purple-500 via-fuchsia-400 to-amber-400',
    cardSurface: 'bg-gradient-to-b from-white to-purple-50/45',
    cardBorder: 'border-purple-200/80 hover:border-purple-300',
    imageBg: 'bg-purple-50/60',
    eyebrowText: 'text-purple-700',
    actionButton:
      'border-purple-200 bg-purple-50/90 text-purple-900 hover:bg-purple-600 hover:text-white hover:border-purple-600',
    resultSurface: 'bg-gradient-to-br from-white via-[#FDFBFF] to-purple-50/55',
    resultBorder: 'border-purple-200',
    modalAccentBg: 'bg-gradient-to-r from-purple-50/80 via-amber-50/60 to-white',
    modalSubtext: 'text-purple-700',
  },
  one_minute: {
    accentBar: 'from-sky-500 via-teal-400 to-cyan-400',
    cardSurface: 'bg-gradient-to-b from-white to-sky-50/45',
    cardBorder: 'border-sky-200/80 hover:border-sky-300',
    imageBg: 'bg-sky-50/60',
    eyebrowText: 'text-sky-700',
    actionButton:
      'border-sky-200 bg-sky-50/90 text-sky-900 hover:bg-sky-600 hover:text-white hover:border-sky-600',
    resultSurface: 'bg-gradient-to-br from-white via-[#F9FDFF] to-sky-50/55',
    resultBorder: 'border-sky-200',
    modalAccentBg: 'bg-gradient-to-r from-sky-50/80 via-teal-50/70 to-white',
    modalSubtext: 'text-sky-700',
  },
  smart_baby: {
    accentBar: 'from-emerald-500 via-teal-400 to-amber-400',
    cardSurface: 'bg-gradient-to-b from-white to-emerald-50/45',
    cardBorder: 'border-emerald-200/80 hover:border-emerald-300',
    imageBg: 'bg-emerald-50/60',
    eyebrowText: 'text-emerald-700',
    actionButton:
      'border-emerald-200 bg-emerald-50/90 text-emerald-900 hover:bg-emerald-600 hover:text-white hover:border-emerald-600',
    resultSurface: 'bg-gradient-to-br from-white via-[#F9FEFB] to-emerald-50/55',
    resultBorder: 'border-emerald-200',
    modalAccentBg: 'bg-gradient-to-r from-emerald-50/80 via-amber-50/60 to-white',
    modalSubtext: 'text-emerald-700',
  },
};

const THEME_FALLBACKS = [
  EVENT_THEMES.rangotsav,
  EVENT_THEMES.fancy_dress,
  EVENT_THEMES.one_minute,
  EVENT_THEMES.smart_baby,
];

export function getEventIllustration(eventId: string, index = 0): string {
  return EVENT_ILLUSTRATIONS[eventId] || FALLBACK_LIST[index % FALLBACK_LIST.length];
}

export function getEventTheme(eventId: string, index = 0): EventCardTheme {
  return EVENT_THEMES[eventId] || THEME_FALLBACKS[index % THEME_FALLBACKS.length];
}
