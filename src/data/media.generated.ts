// Avtomatik yaratilgan fayl: scripts/fetch-images.mjs (remote). Qo‘lda tahrirlamang.
export interface MediaImage { src: string; srcSet?: string; color: string }
export const MEDIA_MODE: 'local' | 'remote' = "remote";
export const studioPhotos: Record<string, MediaImage[]> = {
  "yorug-loft": [
    {
      "src": "https://d8j0ntlcm91z4.cloudfront.net/user_3FfFMcxuWu6uXZR4HDi7g8UYDXM/hf_20261215_111246_ec7a85b8-6874-4e02-b3ac-4e0c94db4f74.png",
      "color": "#d9d4cc"
    },
    {
      "src": "https://d8j0ntlcm91z4.cloudfront.net/user_3FfFMcxuWu6uXZR4HDi7g8UYDXM/hf_20261215_111205_1ad11216-2d7d-4215-9d33-ce2b31f63b25.png",
      "color": "#d9d4cc"
    },
    {
      "src": "https://d8j0ntlcm91z4.cloudfront.net/user_3FfFMcxuWu6uXZR4HDi7g8UYDXM/hf_20261215_111205_15340d41-2bac-4e75-b119-2000df1a91f7.png",
      "color": "#d9d4cc"
    }
  ],
  "siklorama": [
    {
      "src": "https://d8j0ntlcm91z4.cloudfront.net/user_3FfFMcxuWu6uXZR4HDi7g8UYDXM/hf_20261215_111247_5a941c3b-098a-4911-a0f0-3b3763af2562.png",
      "color": "#d9d4cc"
    },
    {
      "src": "https://d8j0ntlcm91z4.cloudfront.net/user_3FfFMcxuWu6uXZR4HDi7g8UYDXM/hf_20261215_111248_92203f0c-af24-4495-b43a-45261096bec3.png",
      "color": "#d9d4cc"
    },
    {
      "src": "https://d8j0ntlcm91z4.cloudfront.net/user_3FfFMcxuWu6uXZR4HDi7g8UYDXM/hf_20261215_111204_fbe8f445-7349-4ee6-9d41-3e5af33a0559.png",
      "color": "#d9d4cc"
    }
  ],
  "kadr-sahna": [
    {
      "src": "https://d8j0ntlcm91z4.cloudfront.net/user_3FfFMcxuWu6uXZR4HDi7g8UYDXM/hf_20261215_111206_5e8d3a4f-f8f0-472c-950c-409def177de1.png",
      "color": "#d9d4cc"
    },
    {
      "src": "https://d8j0ntlcm91z4.cloudfront.net/user_3FfFMcxuWu6uXZR4HDi7g8UYDXM/hf_20261215_111425_03704125-d406-463d-a781-491a7b4fcd09.png",
      "color": "#d9d4cc"
    },
    {
      "src": "https://d8j0ntlcm91z4.cloudfront.net/user_3FfFMcxuWu6uXZR4HDi7g8UYDXM/hf_20261215_111545_2e4ec9a1-663e-4b76-82b0-a74c4075e722.png",
      "color": "#d9d4cc"
    }
  ],
  "neon-box": [
    {
      "src": "https://d8j0ntlcm91z4.cloudfront.net/user_3FfFMcxuWu6uXZR4HDi7g8UYDXM/hf_20261215_111546_7a87f487-1b39-4ef3-b4c4-e1c1c68e0337.png",
      "color": "#d9d4cc"
    },
    {
      "src": "https://d8j0ntlcm91z4.cloudfront.net/user_3FfFMcxuWu6uXZR4HDi7g8UYDXM/hf_20261215_111545_9a026aac-ff86-47ba-bd98-595888ff9d48.png",
      "color": "#d9d4cc"
    }
  ],
  "sado-podkast": [
    {
      "src": "https://d8j0ntlcm91z4.cloudfront.net/user_3FfFMcxuWu6uXZR4HDi7g8UYDXM/hf_20261215_111616_9ce8fb55-77f7-49c3-992f-9b7370250966.png",
      "color": "#d9d4cc"
    },
    {
      "src": "https://d8j0ntlcm91z4.cloudfront.net/user_3FfFMcxuWu6uXZR4HDi7g8UYDXM/hf_20261215_111615_e65bc784-41c8-48a1-9147-28aba6401282.png",
      "color": "#d9d4cc"
    },
    {
      "src": "https://d8j0ntlcm91z4.cloudfront.net/user_3FfFMcxuWu6uXZR4HDi7g8UYDXM/hf_20261215_111615_666e5321-d67b-4851-8846-608e779ce1a1.png",
      "color": "#d9d4cc"
    }
  ],
  "suhbat-xonasi": [
    {
      "src": "https://d8j0ntlcm91z4.cloudfront.net/user_3FfFMcxuWu6uXZR4HDi7g8UYDXM/hf_20261215_111614_e69e94eb-a666-435a-b98c-77c466e0f331.png",
      "color": "#d9d4cc"
    },
    {
      "src": "https://d8j0ntlcm91z4.cloudfront.net/user_3FfFMcxuWu6uXZR4HDi7g8UYDXM/hf_20261215_111823_6a0959d5-2bef-403c-bd5a-1688d8a3daa0.png",
      "color": "#d9d4cc"
    },
    {
      "src": "https://d8j0ntlcm91z4.cloudfront.net/user_3FfFMcxuWu6uXZR4HDi7g8UYDXM/hf_20261215_111824_a6de806e-f46a-4861-bfb5-bcc8f7b3c723.png",
      "color": "#d9d4cc"
    }
  ]
};
export const seasonBackgrounds: Record<'spring' | 'summer' | 'autumn' | 'winter', MediaImage> = {
  "summer": {
    "src": "https://d8j0ntlcm91z4.cloudfront.net/user_3FfFMcxuWu6uXZR4HDi7g8UYDXM/hf_20261215_111248_a057ceca-41b5-4f2d-87a9-8e4284fd28ed.png",
    "color": "#8aa6b8"
  },
  "spring": {
    "src": "https://d8j0ntlcm91z4.cloudfront.net/user_3FfFMcxuWu6uXZR4HDi7g8UYDXM/hf_20261215_111424_3581a19c-2b89-4993-b194-2431bc8819a4.png",
    "color": "#8aa6b8"
  },
  "autumn": {
    "src": "https://d8j0ntlcm91z4.cloudfront.net/user_3FfFMcxuWu6uXZR4HDi7g8UYDXM/hf_20261215_111423_434f627c-368b-4b61-90b7-ee93417cb56e.png",
    "color": "#8aa6b8"
  },
  "winter": {
    "src": "https://d8j0ntlcm91z4.cloudfront.net/user_3FfFMcxuWu6uXZR4HDi7g8UYDXM/hf_20261215_111424_cd2f7c8a-e55b-4749-8a6b-773632e875f2.png",
    "color": "#8aa6b8"
  }
};
