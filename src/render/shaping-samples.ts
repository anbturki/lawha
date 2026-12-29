// Written by `bun run measure:shaping`. Do not edit.
import type { QuranFontId } from "@/domain/fonts";
import type { WordBounds } from "./shaping";

export const SHAPING_SAMPLES: Record<QuranFontId, { word: string; bounds: WordBounds }[]> = {
  "amiri-quran": [
    {
      "word": "ٱلرَّحْمَـٰنِ",
      "bounds": {
        "width": 236,
        "left": 230,
        "right": 2,
        "top": 112,
        "bottom": 55
      }
    },
    {
      "word": "تَتَّبِعَ",
      "bounds": {
        "width": 152,
        "left": 147,
        "right": -3,
        "top": 112,
        "bottom": 56
      }
    },
    {
      "word": "وَيَبْصُۜطُ",
      "bounds": {
        "width": 242,
        "left": 236,
        "right": -6,
        "top": 112,
        "bottom": 26
      }
    },
    {
      "word": "نَوْمٌ ۚ",
      "bounds": {
        "width": 128,
        "left": 129,
        "right": -3,
        "top": 177,
        "bottom": 52
      }
    },
    {
      "word": "ٱلْأَرْضِ ۗ",
      "bounds": {
        "width": 276,
        "left": 277,
        "right": 2,
        "top": 182,
        "bottom": 49
      }
    },
    {
      "word": "نُـۨجِى",
      "bounds": {
        "width": 157,
        "left": 151,
        "right": -3,
        "top": 112,
        "bottom": 49
      }
    }
  ],
  "amiri": [
    {
      "word": "ٱلرَّحْمَـٰنِ",
      "bounds": {
        "width": 236,
        "left": 230,
        "right": 2,
        "top": 116,
        "bottom": 56
      }
    },
    {
      "word": "تَتَّبِعَ",
      "bounds": {
        "width": 152,
        "left": 147,
        "right": -2,
        "top": 116,
        "bottom": 56
      }
    },
    {
      "word": "وَيَبْصُۜطُ",
      "bounds": {
        "width": 242,
        "left": 236,
        "right": -6,
        "top": 116,
        "bottom": 27
      }
    },
    {
      "word": "نَوْمٌ ۚ",
      "bounds": {
        "width": 128,
        "left": 129,
        "right": -2,
        "top": 177,
        "bottom": 52
      }
    },
    {
      "word": "ٱلْأَرْضِ ۗ",
      "bounds": {
        "width": 276,
        "left": 277,
        "right": 2,
        "top": 182,
        "bottom": 50
      }
    },
    {
      "word": "نُـۨجِى",
      "bounds": {
        "width": 157,
        "left": 151,
        "right": -3,
        "top": 116,
        "bottom": 50
      }
    }
  ],
  "scheherazade-new": [
    {
      "word": "ٱلرَّحْمَـٰنِ",
      "bounds": {
        "width": 277,
        "left": 275,
        "right": 2,
        "top": 92,
        "bottom": 58
      }
    },
    {
      "word": "تَتَّبِعَ",
      "bounds": {
        "width": 143,
        "left": 140,
        "right": -2,
        "top": 98,
        "bottom": 51
      }
    },
    {
      "word": "وَيَبْصُۜطُ",
      "bounds": {
        "width": 264,
        "left": 262,
        "right": -3,
        "top": 119,
        "bottom": 33
      }
    },
    {
      "word": "نَوْمٌ ۚ",
      "bounds": {
        "width": 134,
        "left": 136,
        "right": -5,
        "top": 85,
        "bottom": 46
      }
    },
    {
      "word": "ٱلْأَرْضِ ۗ",
      "bounds": {
        "width": 251,
        "left": 259,
        "right": 2,
        "top": 128,
        "bottom": 58
      }
    },
    {
      "word": "نُـۨجِى",
      "bounds": {
        "width": 187,
        "left": 182,
        "right": -6,
        "top": 95,
        "bottom": 43
      }
    }
  ],
  "noto-naskh-arabic": [
    {
      "word": "ٱلرَّحْمَـٰنِ",
      "bounds": {
        "width": 270,
        "left": 264,
        "right": -1,
        "top": 88,
        "bottom": 45
      }
    },
    {
      "word": "تَتَّبِعَ",
      "bounds": {
        "width": 147,
        "left": 141,
        "right": -1,
        "top": 77,
        "bottom": 36
      }
    },
    {
      "word": "وَيَبْصُۜطُ",
      "bounds": {
        "width": 266,
        "left": 262,
        "right": -4,
        "top": 91,
        "bottom": 21
      }
    },
    {
      "word": "نَوْمٌ ۚ",
      "bounds": {
        "width": 145,
        "left": 145,
        "right": -3,
        "top": 75,
        "bottom": 31
      }
    },
    {
      "word": "ٱلْأَرْضِ ۗ",
      "bounds": {
        "width": 246,
        "left": 253,
        "right": -1,
        "top": 95,
        "bottom": 27
      }
    },
    {
      "word": "نُـۨجِى",
      "bounds": {
        "width": 184,
        "left": 178,
        "right": -4,
        "top": 128,
        "bottom": 34
      }
    }
  ]
};
