import type { PaintingTheme, PortalEvent } from '../types/portal';
import type { AppLanguage } from './translations';

interface EventLocaleEntry {
  name: string;
  headline: string;
  subtitle: string;
  tagline?: string;
  description?: string;
  venue: string;
}

const EVENT_CONTENT_EN: Record<string, Partial<EventLocaleEntry>> = {
  rangotsav: {
    name: 'Rangotsav – Drawing & Painting Competition',
    headline: 'Rangotsav – Drawing & Painting Competition',
    subtitle: 'Drawing & Painting Competition',
    tagline:
      'Let little hands paint big dreams and welcome the New Year with colours, creativity and imagination!',
  },
  fancy_dress: {
    name: 'Little Stars, Unique Avatars!',
    headline: 'Fancy Dress Competition',
    subtitle: 'Fancy Dress Competition',
    tagline: 'Little Stars, Unique Avatars!',
  },
};

const STANDARD_VENUE_ADDRESS =
  'Shri Devendra Dham, Opposite Celebration Mall, Udaipur';

const EVENT_CONTENT_HI: Record<string, EventLocaleEntry> = {
  rangotsav: {
    name: 'रंगोत्सव – बचपन के रंग, नए साल के संग!',
    headline: 'रंगोत्सव – बचपन के रंग, नए साल के संग!',
    subtitle: 'ड्राइंग एवं पेंटिंग प्रतियोगिता',
    tagline:
      'आइए, नन्हे हाथों से बड़े सपने सजाएँ और रंगों, रचनात्मकता व कल्पना के संग नए साल का स्वागत करें!',
    venue: STANDARD_VENUE_ADDRESS,
  },
  fancy_dress: {
    name: 'नन्हे सितारे, अनोखे अवतार!',
    headline: 'फैंसी ड्रेस प्रतियोगिता',
    subtitle: 'फैंसी ड्रेस प्रतियोगिता',
    tagline: 'नन्हे सितारे, अनोखे अवतार!',
    description:
      'अपने पसंदीदा पात्र, व्यक्तित्व या किसी भी रचनात्मक थीम के रूप में सजें!\n\nप्रतिभागी अपनी चुनी हुई वेशभूषा के अनुसार बोल सकते हैं, अपना परिचय दे सकते हैं या एक छोटा सा अभिनय प्रस्तुत कर सकते हैं।',
    venue: STANDARD_VENUE_ADDRESS,
  },
  one_minute: {
    name: 'वन मिनट परफॉर्मेंस प्रतियोगिता',
    headline: 'वन मिनट परफॉर्मेंस प्रतियोगिता',
    subtitle:
      'सभी नन्हे सितारों का स्वागत है! केवल एक मिनट में अपनी प्रतिभा, आत्मविश्वास और रचनात्मकता दिखाने के लिए तैयार हो जाइए!',
    tagline: 'चमकने का मंच, प्रभाव छोड़ने का एक मिनट!',
    venue: STANDARD_VENUE_ADDRESS,
  },
  smart_baby: {
    name: 'स्मार्ट बेबी फोटो बूथ',
    headline: 'स्मार्ट बेबी फोटो बूथ',
    subtitle: 'नन्हे सितारे, बड़ी मुस्कान!',
    tagline: 'हमारी नन्हीं खुशियों का एक प्यारा उत्सव!',
    description:
      'अपने नन्हे-मुन्ने को उनके सबसे प्यारे और मनमोहक रूप में सजाएँ!\n\n1. बच्चे को माँ के साथ मंच पर आमंत्रित किया जाएगा।\n2. कैमरे के सामने मुस्कुराते और पोज़ देते हुए बच्चे की एक प्यारी तस्वीर खींची जाएगी।\n3. यदि बच्चा अभी चल या स्वतंत्र रूप से खड़ा नहीं हो सकता है, तो माँ बच्चे को आराम से गोद में लेकर उस सुंदर तस्वीर के लिए मुस्कुराने में मदद कर सकती हैं।\n4. इस पल को और अधिक आनंदमय बनाने के लिए पृष्ठभूमि में मधुर संगीत बजेगा।\n\nमहत्वपूर्ण सूचना:\nयह एक फोटो-आधारित प्रतियोगिता है। इसमें किसी संवाद, माइक्रोफ़ोन या मंच प्रस्तुति की आवश्यकता नहीं है। बस आइए, मुस्कुराइए और एक खूबसूरत पल को कैमरे में कैद कीजिए!',
    venue: STANDARD_VENUE_ADDRESS,
  },
};

const CATEGORY_NAME_HI: Record<string, string> = {
  'Junior Category (8–10 Years)': 'जूनियर वर्ग (8–10 वर्ष)',
  'Senior Category (11–14 Years)': 'सीनियर वर्ग (11–14 वर्ष)',
  '3 to 5 Years': '3 से 5 वर्ष',
  '5 to 8 Years': '5 से 8 वर्ष',
  '4 Months to 3 Years': '4 माह से 3 वर्ष',
};

const PERFORMANCE_CATEGORY_HI: Record<string, string> = {
  'Mono Acting': 'मोनो एक्टिंग',
  'Dialogue Delivery': 'संवाद प्रस्तुति',
  Dancing: 'नृत्य',
  Singing: 'गायन',
  'Poem Recitation': 'कविता पाठ',
  'Other creative performances': 'अन्य रचनात्मक प्रस्तुतियाँ',
  Other: 'अन्य',
};

const PAINTING_THEME_HI: Record<string, string> = {
  'Nation & Patriotism': 'राष्ट्र एवं देशभक्ति',
  'Environment & Nature': 'पर्यावरण एवं प्रकृति',
  'Religion, Peace & Values': 'धर्म, शांति एवं संस्कार',
  'Social Awareness': 'सामाजिक जागरूकता',
  'Creative Imagination': 'रचनात्मक कल्पना',
  'Indian Culture & Heritage': 'भारतीय संस्कृति एवं विरासत',
};

const PAINTING_TOPIC_HI: Record<string, string> = {
  'Mera Bharat Mahan': 'मेरा भारत महान',
  'Unity in Diversity': 'अनेकता में एकता',
  'Viksit Bharat': 'विकसित भारत',
  'Clean & Green India': 'स्वच्छ एवं हरित भारत',
  'India of My Dreams': 'मेरे सपनों का भारत',
  'Save Earth, Save Future': 'पृथ्वी बचाएँ, भविष्य बचाएँ',
  'Save Water': 'जल बचाएँ',
  'Go Green': 'हरियाली अपनाएँ',
  'Say No to Plastic': 'प्लास्टिक को ना कहें',
  'Tree Plantation': 'वृक्षारोपण',
  'Global Warming': 'ग्लोबल वार्मिंग',
  'Ahimsa Parmo Dharma': 'अहिंसा परमो धर्मः',
  'Live and Let Live': 'जियो और जीने दो',
  'Peace & Harmony': 'शांति एवं सद्भाव',
  'Compassion for All Living Beings': 'सभी जीवों के प्रति करुणा',
  'Importance of Forgiveness': 'क्षमा का महत्व',
  'Message of Lord Mahavir': 'भगवान महावीर का संदेश',
  'Beti Bachao, Beti Padhao': 'बेटी बचाओ, बेटी पढ़ाओ',
  'Importance of Education': 'शिक्षा का महत्व',
  'Say No to Drugs': 'नशे को ना कहें',
  'Digital India': 'डिजिटल इंडिया',
  'Road Safety': 'सड़क सुरक्षा',
  'Stop Child Labour': 'बाल श्रम रोकें',
  'My Dream World': 'मेरी सपनों की दुनिया',
  'World of Tomorrow': 'कल की दुनिया',
  'Life in 2050': '2050 का जीवन',
  'My Favourite Festival': 'मेरा प्रिय त्योहार',
  'A Day Without Mobile': 'मोबाइल के बिना एक दिन',
  'My Dream City': 'मेरे सपनों का शहर',
  'Incredible India': 'अतुल्य भारत',
  'Our Festivals': 'हमारे त्योहार',
  'Indian Monuments': 'भारतीय स्मारक',
  'Traditional Indian Art': 'पारंपरिक भारतीय कला',
  'Rajasthan Ki Sanskriti': 'राजस्थान की संस्कृति',
};

const RULE_HI: Record<string, string> = {
  'Drawing Sheet: A3-size drawing sheets (29.7 × 42 cm) will be provided to all participants at the venue.':
    'ड्राइंग शीट: सभी प्रतिभागियों को स्थल पर A3 आकार (29.7 × 42 सेमी) की ड्राइंग शीट प्रदान की जाएगी।',
  'Colours: Participants must bring their own colouring materials (crayons, pencil colours, water colours, etc.).':
    'रंग सामग्री: प्रतिभागियों को अपने रंग (क्रेयॉन, पेंसिल कलर, वॉटर कलर आदि) स्वयं साथ लाने होंगे।',
  'Participation Prize: Every participant will receive a participation prize.':
    'सहभागिता पुरस्कार: प्रत्येक प्रतिभागी को सहभागिता पुरस्कार प्रदान किया जाएगा।',
  'Age Proof: Participants must bring a photocopy of a document clearly mentioning their date of birth.':
    'आयु प्रमाण: प्रतिभागियों को अपनी जन्म तिथि स्पष्ट रूप से दर्शाने वाले दस्तावेज़ की फोटोकॉपी साथ लानी होगी।',
  'Punctuality: Participants must report at 1:15 PM sharp.':
    'समय की पाबंदी: प्रतिभागियों को ठीक दोपहर 1:15 बजे रिपोर्ट करना अनिवार्य है।',
  'Final Decision: In case of any dispute, the decision of the Organising Team shall be final and binding.':
    'अंतिम निर्णय: किसी भी विवाद की स्थिति में आयोजन टीम का निर्णय अंतिम एवं सर्वमान्य होगा।',
  'Pre-registration is compulsory.': 'पूर्व-पंजीकरण अनिवार्य है।',
  'Limited seats are available. Registrations will be accepted on a First Come, First Served basis.':
    'सीमित सीटें उपलब्ध हैं। पंजीकरण पहले आओ, पहले पाओ के आधार पर स्वीकार किए जाएंगे।',
  'No on-the-spot registration will be allowed.':
    'मौके पर कोई पंजीकरण स्वीकार नहीं किया जाएगा।',
  'Registration is absolutely FREE.': 'पंजीकरण बिल्कुल निःशुल्क है।',
  'Registration is absolutely FREE!': 'पंजीकरण बिल्कुल निःशुल्क है!',
  'Every participant will receive a participation prize.':
    'प्रत्येक प्रतिभागी को सहभागिता पुरस्कार मिलेगा।',
  'A unique Registration Code will be provided after successful registration.':
    'सफल पंजीकरण के बाद एक विशिष्ट पंजीकरण कोड प्रदान किया जाएगा।',
  'Participants must carry their Registration Pass with them on the day of the event.':
    'प्रतिभागियों को कार्यक्रम के दिन अपना पंजीकरण पास साथ लाना अनिवार्य है।',
};

const QUESTION_LABEL_HI: Record<string, string> = {
  'Select your painting theme': 'अपनी चित्रकला का विषय (थीम) चुनें',
  'Select your painting topic': 'अपनी चित्रकला का शीर्षक चुनें',
  'I understand that the A3 drawing sheet will be provided and I must bring my own colouring materials.':
    'मैं समझता/समझती हूँ कि A3 ड्राइंग शीट वहाँ उपलब्ध कराई जाएगी और मुझे अपनी रंग सामग्री स्वयं लानी होगी।',
  'What character, personality or theme will the participant represent?':
    'प्रतिभागी किस पात्र, व्यक्तित्व या थीम के रूप में प्रस्तुति देंगे?',
  'Will the participant speak or perform a small act?':
    'क्या प्रतिभागी बोलेंगे या कोई छोटा अभिनय प्रस्तुत करेंगे?',
  'Briefly describe the presentation': 'प्रस्तुति का संक्षिप्त विवरण लिखें',
  'Any special requirements?': 'कोई विशेष आवश्यकता?',
  'What type of performance will the participant present?':
    'प्रतिभागी किस प्रकार की प्रस्तुति देंगे?',
  'Name or title of the performance': 'प्रस्तुति का नाम या शीर्षक',
  'Does the performance require music?': 'क्या प्रस्तुति के लिए संगीत की आवश्यकता है?',
  'What outfit or theme will the baby wear?': 'बच्चा कौन सी वेशभूषा या थीम पहनेगा?',
  "Mother's name": 'माता का नाम',
  'Will the mother accompany the baby on stage?':
    'क्या माता बच्चे के साथ मंच पर जाएँगी?',
  'Any special requirements for the baby?': 'बच्चे के लिए कोई विशेष आवश्यकता?',
  'I give permission for my child to participate in the competition and have their photograph taken by the event organisers.':
    'मैं अपने बच्चे को इस प्रतियोगिता में भाग लेने तथा आयोजकों द्वारा उनकी तस्वीर लेने की अनुमति देता/देती हूँ।',
};

const QUESTION_OPTION_HI: Record<string, string> = {
  Yes: 'हाँ',
  No: 'नहीं',
  ...PERFORMANCE_CATEGORY_HI,
  ...PAINTING_THEME_HI,
  ...PAINTING_TOPIC_HI,
};

function hasDevanagari(text: string | undefined | null): boolean {
  return Boolean(text && /[\u0900-\u097F]/.test(text));
}

export function getLocalizedEventName(event: PortalEvent, lang: AppLanguage): string {
  if (lang === 'en') {
    const enFallback = EVENT_CONTENT_EN[event.id];
    const cleanName = hasDevanagari(event.name) && enFallback?.name ? enFallback.name : event.name;
    const cleanSubtitle =
      hasDevanagari(event.subtitle) && enFallback?.subtitle
        ? enFallback.subtitle
        : event.subtitle;
    if (event.id === 'fancy_dress') {
      const base = cleanName || 'Little Stars, Unique Avatars!';
      const sub = cleanSubtitle || 'Fancy Dress Competition';
      return base.toLowerCase().includes('fancy dress')
        ? base
        : `${base} (${sub})`;
    }
    return cleanName;
  }
  return EVENT_CONTENT_HI[event.id]?.name || event.name;
}

export function getLocalizedEventHeadline(
  event: PortalEvent,
  lang: AppLanguage
): string {
  if (lang === 'hi') {
    return EVENT_CONTENT_HI[event.id]?.headline || event.name;
  }
  const enFallback = EVENT_CONTENT_EN[event.id];
  if (event.id === 'fancy_dress') {
    const cleanSub =
      hasDevanagari(event.subtitle) && enFallback?.subtitle
        ? enFallback.subtitle
        : event.subtitle || enFallback?.headline || 'Fancy Dress Competition';
    return cleanSub;
  }
  return hasDevanagari(event.name) && enFallback?.headline
    ? enFallback.headline
    : event.name;
}

export function getLocalizedEventSubLines(
  event: PortalEvent,
  lang: AppLanguage
): string[] {
  if (lang === 'hi') {
    const hi = EVENT_CONTENT_HI[event.id];
    if (!hi) {
      return [event.subtitle, event.tagline].filter((v): v is string =>
        Boolean(v && v.trim())
      );
    }
    if (event.id === 'fancy_dress') {
      return [hi.name, `${hi.subtitle} · ${hi.tagline}`];
    }
    if (event.id === 'rangotsav' || event.id === 'smart_baby') {
      return [hi.subtitle, hi.tagline].filter((v): v is string => Boolean(v && v.trim()));
    }
    if (event.id === 'one_minute') {
      return [hi.tagline || hi.subtitle].filter((v): v is string => Boolean(v && v.trim()));
    }
    return [hi.subtitle, hi.tagline].filter((v): v is string => Boolean(v && v.trim()));
  }

  const enFallback = EVENT_CONTENT_EN[event.id];
  const cleanName = hasDevanagari(event.name) && enFallback?.name ? enFallback.name : event.name;
  const cleanSub =
    hasDevanagari(event.subtitle) && enFallback?.subtitle
      ? enFallback.subtitle
      : event.subtitle;
  const cleanTag =
    hasDevanagari(event.tagline) && enFallback?.tagline
      ? enFallback.tagline
      : event.tagline;

  if (event.id === 'fancy_dress') {
    const first = cleanName === 'Fancy Dress Competition' ? cleanTag || cleanName : cleanName;
    const second =
      cleanTag && cleanTag !== first
        ? `${cleanSub} · ${cleanTag}`
        : cleanSub;
    return [first, second].filter((v): v is string => Boolean(v && v.trim()));
  }
  if (event.id === 'rangotsav' || event.id === 'smart_baby') {
    return [cleanSub, cleanTag].filter((v): v is string => Boolean(v && v.trim()));
  }
  if (event.id === 'one_minute') {
    return [cleanTag || cleanSub].filter((v): v is string => Boolean(v && v.trim()));
  }
  return [cleanSub, cleanTag].filter((v): v is string => Boolean(v && v.trim()));
}

export function getLocalizedSecondaryHeadline(
  event: PortalEvent,
  lang: AppLanguage
): string {
  if (lang === 'hi') {
    const hi = EVENT_CONTENT_HI[event.id];
    if (!hi) return event.subtitle || event.tagline || '';
    if (event.id === 'fancy_dress' || event.id === 'smart_baby') {
      return `${hi.subtitle}${hi.tagline ? ` · ${hi.tagline}` : ''}`;
    }
    if (event.id === 'rangotsav') return hi.subtitle;
    return hi.tagline || hi.subtitle;
  }

  const enFallback = EVENT_CONTENT_EN[event.id];
  const cleanSub =
    hasDevanagari(event.subtitle) && enFallback?.subtitle
      ? enFallback.subtitle
      : event.subtitle;
  const cleanTag =
    hasDevanagari(event.tagline) && enFallback?.tagline
      ? enFallback.tagline
      : event.tagline;

  if (event.id === 'fancy_dress' || event.id === 'smart_baby') {
    if (cleanTag && cleanTag !== cleanSub) {
      return `${cleanSub} · ${cleanTag}`;
    }
    return cleanSub;
  }
  if (event.id === 'rangotsav') return cleanSub;
  return cleanTag || cleanSub;
}

export function getLocalizedEventDescription(
  event: PortalEvent,
  lang: AppLanguage
): string {
  if (lang === 'hi') {
    const hi = EVENT_CONTENT_HI[event.id];
    if (hi?.description) return hi.description;
    if (event.id === 'rangotsav') return hi?.tagline || event.tagline || '';
    if (event.id === 'one_minute') return hi?.subtitle || event.subtitle || '';
  }
  return (
    event.description ||
    (event.id === 'rangotsav'
      ? event.tagline || ''
      : event.id === 'one_minute'
        ? event.subtitle || ''
        : event.subtitle || '')
  );
}

function normalizeOfficialVenue(rawVenue: string | undefined): string {
  const trimmed = String(rawVenue || '').trim();
  if (!trimmed) return STANDARD_VENUE_ADDRESS;
  if (/devendra\s*dham|देवेन्द्र\s*धाम|देवेंद्र\s*धाम/i.test(trimmed)) {
    return STANDARD_VENUE_ADDRESS;
  }
  return trimmed;
}

export function getLocalizedEventVenue(
  event: PortalEvent,
  lang: AppLanguage
): string {
  if (lang === 'hi') {
    return EVENT_CONTENT_HI[event.id]?.venue || normalizeOfficialVenue(event.venue);
  }
  return normalizeOfficialVenue(event.venue);
}

export function getLocalizedCategoryName(
  categoryName: string,
  lang: AppLanguage
): string {
  if (lang === 'en') return categoryName;
  return CATEGORY_NAME_HI[categoryName.trim()] || categoryName;
}

export function getLocalizedPerformanceCategory(
  category: string,
  lang: AppLanguage
): string {
  if (lang === 'en') return category;
  return PERFORMANCE_CATEGORY_HI[category.trim()] || category;
}

export function getLocalizedPaintingThemes(
  themes: PaintingTheme[] | undefined,
  lang: AppLanguage
): PaintingTheme[] | undefined {
  if (!themes) return undefined;
  if (lang === 'en') return themes;
  return themes.map((item) => ({
    theme: PAINTING_THEME_HI[item.theme.trim()] || item.theme,
    topics: item.topics.map((t) => PAINTING_TOPIC_HI[t.trim()] || t),
  }));
}

export function getLocalizedEventRules(
  rules: string[],
  lang: AppLanguage
): string[] {
  if (lang === 'en') return rules;
  return rules.map((r) => RULE_HI[r.trim()] || r);
}

export function getLocalizedQuestionLabel(
  label: string,
  lang: AppLanguage
): string {
  if (lang === 'en') return label;
  return QUESTION_LABEL_HI[label.trim()] || label;
}

export function getLocalizedQuestionOption(
  option: string,
  lang: AppLanguage
): string {
  if (lang === 'en') return option;
  return QUESTION_OPTION_HI[option.trim()] || option;
}
