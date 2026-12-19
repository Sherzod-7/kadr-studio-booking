// Avtomatik yaratilgan fayl: scripts/fetch-images.mjs (local). Qo‘lda tahrirlamang.
export interface MediaImage { src: string; srcSet?: string; color: string }
export const MEDIA_MODE: 'local' | 'remote' = "local";
export const studioPhotos: Record<string, MediaImage[]> = {
  "yorug-loft": [
    {
      "src": "media/yorug-loft-1-800.webp",
      "srcSet": "media/yorug-loft-1-480.webp 480w, media/yorug-loft-1-800.webp 800w, media/yorug-loft-1-1200.webp 1200w",
      "color": "#c8b8a8"
    },
    {
      "src": "media/yorug-loft-2-800.webp",
      "srcSet": "media/yorug-loft-2-480.webp 480w, media/yorug-loft-2-800.webp 800w, media/yorug-loft-2-1200.webp 1200w",
      "color": "#a88878"
    },
    {
      "src": "media/yorug-loft-3-800.webp",
      "srcSet": "media/yorug-loft-3-480.webp 480w, media/yorug-loft-3-800.webp 800w, media/yorug-loft-3-1200.webp 1200w",
      "color": "#c8a888"
    }
  ],
  "siklorama": [
    {
      "src": "media/siklorama-1-800.webp",
      "srcSet": "media/siklorama-1-480.webp 480w, media/siklorama-1-800.webp 800w, media/siklorama-1-1200.webp 1200w",
      "color": "#f8f8f8"
    },
    {
      "src": "media/siklorama-2-800.webp",
      "srcSet": "media/siklorama-2-480.webp 480w, media/siklorama-2-800.webp 800w, media/siklorama-2-1200.webp 1200w",
      "color": "#e8a848"
    },
    {
      "src": "media/siklorama-3-800.webp",
      "srcSet": "media/siklorama-3-480.webp 480w, media/siklorama-3-800.webp 800w, media/siklorama-3-1200.webp 1200w",
      "color": "#c8b8a8"
    }
  ],
  "kadr-sahna": [
    {
      "src": "media/kadr-sahna-1-800.webp",
      "srcSet": "media/kadr-sahna-1-480.webp 480w, media/kadr-sahna-1-800.webp 800w, media/kadr-sahna-1-1200.webp 1200w",
      "color": "#080808"
    },
    {
      "src": "media/kadr-sahna-2-800.webp",
      "srcSet": "media/kadr-sahna-2-480.webp 480w, media/kadr-sahna-2-800.webp 800w, media/kadr-sahna-2-1200.webp 1200w",
      "color": "#080808"
    },
    {
      "src": "media/kadr-sahna-3-800.webp",
      "srcSet": "media/kadr-sahna-3-480.webp 480w, media/kadr-sahna-3-800.webp 800w, media/kadr-sahna-3-1200.webp 1200w",
      "color": "#080808"
    }
  ],
  "neon-box": [
    {
      "src": "media/neon-box-1-800.webp",
      "srcSet": "media/neon-box-1-480.webp 480w, media/neon-box-1-800.webp 800w, media/neon-box-1-1200.webp 1200w",
      "color": "#081828"
    },
    {
      "src": "media/neon-box-2-800.webp",
      "srcSet": "media/neon-box-2-480.webp 480w, media/neon-box-2-800.webp 800w, media/neon-box-2-1200.webp 1200w",
      "color": "#080818"
    }
  ],
  "sado-podkast": [
    {
      "src": "media/sado-podkast-1-800.webp",
      "srcSet": "media/sado-podkast-1-480.webp 480w, media/sado-podkast-1-800.webp 800w, media/sado-podkast-1-1200.webp 1200w",
      "color": "#180808"
    },
    {
      "src": "media/sado-podkast-2-800.webp",
      "srcSet": "media/sado-podkast-2-480.webp 480w, media/sado-podkast-2-800.webp 800w, media/sado-podkast-2-1200.webp 1200w",
      "color": "#180808"
    },
    {
      "src": "media/sado-podkast-3-800.webp",
      "srcSet": "media/sado-podkast-3-480.webp 480w, media/sado-podkast-3-800.webp 800w, media/sado-podkast-3-1200.webp 1200w",
      "color": "#080808"
    }
  ],
  "suhbat-xonasi": [
    {
      "src": "media/suhbat-xonasi-1-800.webp",
      "srcSet": "media/suhbat-xonasi-1-480.webp 480w, media/suhbat-xonasi-1-800.webp 800w, media/suhbat-xonasi-1-1200.webp 1200w",
      "color": "#180808"
    },
    {
      "src": "media/suhbat-xonasi-2-800.webp",
      "srcSet": "media/suhbat-xonasi-2-480.webp 480w, media/suhbat-xonasi-2-800.webp 800w, media/suhbat-xonasi-2-1200.webp 1200w",
      "color": "#080808"
    },
    {
      "src": "media/suhbat-xonasi-3-800.webp",
      "srcSet": "media/suhbat-xonasi-3-480.webp 480w, media/suhbat-xonasi-3-800.webp 800w, media/suhbat-xonasi-3-1200.webp 1200w",
      "color": "#080808"
    }
  ],
  "bahor-studio": [
    {
      "src": "media/bahor-studio-1-800.webp",
      "srcSet": "media/bahor-studio-1-480.webp 480w, media/bahor-studio-1-800.webp 800w, media/bahor-studio-1-1200.webp 1200w",
      "color": "#d8c8c8"
    },
    {
      "src": "media/bahor-studio-2-800.webp",
      "srcSet": "media/bahor-studio-2-480.webp 480w, media/bahor-studio-2-800.webp 800w, media/bahor-studio-2-1200.webp 1200w",
      "color": "#d8b8a8"
    }
  ],
  "retro-xona": [
    {
      "src": "media/retro-xona-1-800.webp",
      "srcSet": "media/retro-xona-1-480.webp 480w, media/retro-xona-1-800.webp 800w, media/retro-xona-1-1200.webp 1200w",
      "color": "#682808"
    },
    {
      "src": "media/retro-xona-2-800.webp",
      "srcSet": "media/retro-xona-2-480.webp 480w, media/retro-xona-2-800.webp 800w, media/retro-xona-2-1200.webp 1200w",
      "color": "#583818"
    }
  ],
  "katta-pavilyon": [
    {
      "src": "media/katta-pavilyon-1-800.webp",
      "srcSet": "media/katta-pavilyon-1-480.webp 480w, media/katta-pavilyon-1-800.webp 800w, media/katta-pavilyon-1-1200.webp 1200w",
      "color": "#080808"
    },
    {
      "src": "media/katta-pavilyon-2-800.webp",
      "srcSet": "media/katta-pavilyon-2-480.webp 480w, media/katta-pavilyon-2-800.webp 800w, media/katta-pavilyon-2-1200.webp 1200w",
      "color": "#080808"
    }
  ],
  "tam-studio": [
    {
      "src": "media/tam-studio-1-800.webp",
      "srcSet": "media/tam-studio-1-480.webp 480w, media/tam-studio-1-800.webp 800w, media/tam-studio-1-1200.webp 1200w",
      "color": "#f8f8f8"
    },
    {
      "src": "media/tam-studio-2-800.webp",
      "srcSet": "media/tam-studio-2-480.webp 480w, media/tam-studio-2-800.webp 800w, media/tam-studio-2-1200.webp 1200w",
      "color": "#181818"
    }
  ],
  "ovoz-uyi": [
    {
      "src": "media/ovoz-uyi-1-800.webp",
      "srcSet": "media/ovoz-uyi-1-480.webp 480w, media/ovoz-uyi-1-800.webp 800w, media/ovoz-uyi-1-1200.webp 1200w",
      "color": "#080808"
    },
    {
      "src": "media/ovoz-uyi-2-800.webp",
      "srcSet": "media/ovoz-uyi-2-480.webp 480w, media/ovoz-uyi-2-800.webp 800w, media/ovoz-uyi-2-1200.webp 1200w",
      "color": "#080808"
    }
  ],
  "tom-terasa": [
    {
      "src": "media/tom-terasa-1-800.webp",
      "srcSet": "media/tom-terasa-1-480.webp 480w, media/tom-terasa-1-800.webp 800w, media/tom-terasa-1-1200.webp 1200w",
      "color": "#c8b8a8"
    },
    {
      "src": "media/tom-terasa-2-800.webp",
      "srcSet": "media/tom-terasa-2-480.webp 480w, media/tom-terasa-2-800.webp 800w, media/tom-terasa-2-1200.webp 1200w",
      "color": "#2858a8"
    }
  ]
};
export const seasonBackgrounds: Record<'spring' | 'summer' | 'autumn' | 'winter', MediaImage> = {
  "summer": {
    "src": "media/bg-summer-1920.webp",
    "srcSet": "media/bg-summer-1280.webp 1280w, media/bg-summer-1920.webp 1920w, media/bg-summer-2560.webp 2560w",
    "color": "#68a8e8"
  },
  "spring": {
    "src": "media/bg-spring-1920.webp",
    "srcSet": "media/bg-spring-1280.webp 1280w, media/bg-spring-1920.webp 1920w, media/bg-spring-2560.webp 2560w",
    "color": "#c8d8f8"
  },
  "autumn": {
    "src": "media/bg-autumn-1920.webp",
    "srcSet": "media/bg-autumn-1280.webp 1280w, media/bg-autumn-1920.webp 1920w, media/bg-autumn-2560.webp 2560w",
    "color": "#b8a8a8"
  },
  "winter": {
    "src": "media/bg-winter-1920.webp",
    "srcSet": "media/bg-winter-1280.webp 1280w, media/bg-winter-1920.webp 1920w, media/bg-winter-2560.webp 2560w",
    "color": "#b8c8e8"
  }
};
