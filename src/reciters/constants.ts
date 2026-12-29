export const RECITER_SOURCE_KINDS = ["quran-foundation"] as const;
export type ReciterSourceKind = (typeof RECITER_SOURCE_KINDS)[number];

export const AUDIO_HOSTNAMES = ["verses.quran.foundation", "mirrors.quranicaudio.com"] as const;
export const AUDIO_HOST = `https://${AUDIO_HOSTNAMES[0]}`;

export const RECITER_IDS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"] as const;
export type ReciterId = (typeof RECITER_IDS)[number];
export const DEFAULT_RECITER_ID: ReciterId = "7";

export const RECITER_NAMES: Record<ReciterId, { arabic: string; latin: string }> = {
  "1": { arabic: "عبد الباسط عبد الصمد", latin: "Abdul Basit Abdus Samad (Mujawwad)" },
  "2": { arabic: "عبد الباسط عبد الصمد", latin: "Abdul Basit Abdus Samad (Murattal)" },
  "3": { arabic: "عبد الرحمن السديس", latin: "Abdur-Rahman as-Sudais" },
  "4": { arabic: "أبو بكر الشاطري", latin: "Abu Bakr al-Shatri" },
  "5": { arabic: "هاني الرفاعي", latin: "Hani ar-Rifai" },
  "6": { arabic: "محمود خليل الحصري", latin: "Mahmoud Khalil al-Husary" },
  "7": { arabic: "مشاري راشد العفاسي", latin: "Mishari Rashid al-Afasy" },
  "8": { arabic: "محمد صديق المنشاوي", latin: "Mohamed Siddiq al-Minshawi (Mujawwad)" },
  "9": { arabic: "محمد صديق المنشاوي", latin: "Mohamed Siddiq al-Minshawi (Murattal)" },
  "10": { arabic: "سعود الشريم", latin: "Saud ash-Shuraym" },
  "11": { arabic: "محمد الطبلاوي", latin: "Mohamed al-Tablawi" },
  "12": { arabic: "محمود خليل الحصري", latin: "Mahmoud Khalil al-Husary (Muallim)" },
};

export function isReciterId(value: unknown): value is ReciterId {
  return RECITER_IDS.some((id) => id === value);
}

export function findReciterArabicName(reciterId: string): string | undefined {
  return isReciterId(reciterId) ? RECITER_NAMES[reciterId].arabic : undefined;
}

export function reciterArabicName(reciterId: string): string {
  const name = findReciterArabicName(reciterId);
  if (name === undefined) throw new Error(`No Arabic name mapped for reciter ${reciterId}`);
  return name;
}
