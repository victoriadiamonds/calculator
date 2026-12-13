const prismMultipliers = {"yellow": [2, 4.8], "blue": [2.5, 6], "teal": [2.5, 6], "green": [2.5, 6], "orange": [3, 7.2], "pink": [3.6, 8.6], "red": [4.5, 10.8]};
function prismMultiplier(colour = 'pink', intensity = 'light-fancy') {
  if (!Object.hasOwn(prismMultipliers, colour) || !['light-fancy', 'intense-vivid'].includes(intensity)) {
    throw new Error('Choose an available colour and intensity.');
  }
  return prismMultipliers[colour][intensity === 'intense-vivid' ? 1 : 0];
}
const ORDER_CONFIGURATION_RULES = require('./order-configuration-rules.json');
const BASE = {
  gold24: 62.0,
  silver: 0.85,
  platinum: 34.0
};

/* =========================================================
   DIAMOND PRICING
   Keep these finalized prices exactly as approved.
   Smaller diamonds are NOT calculated as linear percentages.
========================================================= */

const DIAMOND_CARATS = [
  '0.05',
  '0.1',
  '0.10',
  '0.20',
  '0.15',
  '0.25',
  '0.50',
  '0.75',
  '1.00',
  '2.00',
  '3.00',
  '4.00',
  '5.00'
];

const DIAMOND_PRICES = {
  luxe: {
    '0.05': 16.50,
    '0.1': 59,
    '0.10': 59,
    '0.20': 119,
    '0.15': 89,
    '0.25': 149,
    '0.50': 297,
    '0.75': 446,
    '1.00': 594,
    '2.00': 1063,
    '3.00': 1594,
    '4.00': 1950,
    '5.00': 2313
  },

  select: {
    '0.05': 12.50,
    '0.1': 23,
    '0.10': 23,
    '0.20': 62.50,
    '0.15': 35,
    '0.25': 90,
    '0.50': 150,
    '0.75': 188,
    '1.00': 250,
    '2.00': 500,
    '3.00': 850,
    '4.00': 1300,
    '5.00': 1500
  }
};


/* =========================================================
   NEW METAL / DESIGN PRICING TABLE

   Essential = 2.5g
   Signature = 4g
   Atelier = 5.5g
   Premium = 8g
   Supreme = 16g
========================================================= */

const PRICING_PACKAGE_MATRIX = {
  essential: {
    '22K': 1325,
    '18K': 1125,
    '14K': 850,
    '9K': 575,
    platinum: 575,
    silver: 24
  },

  signature: {
    '22K': 1855,
    '18K': 1575,
    '14K': 1190,
    '9K': 805,
    platinum: 805,
    silver: 32
  },

  atelier: {
    '22K': 2120,
    '18K': 1800,
    '14K': 1360,
    '9K': 920,
    platinum: 920,
    silver: 48
  },

  premium: {
    '22K': 2968,
    '18K': 2520,
    '14K': 1904,
    '9K': 1288,
    platinum: 1288,
    silver: 51.2
  },

  supreme: {
    '22K': 4749,
    '18K': 4032,
    '14K': 3046,
    '9K': 2061,
    platinum: 2061,
    silver: 82
  }
};


/* =========================================================
   PACKAGE / TIER INFORMATION
========================================================= */

const TIERS = {
  essential: {
    label: 'Essential',
    emoji: '✦',
    color: '#2d7d46',
    tierLabel: 'Essential',
    weight: 2.5
  },

  signature: {
    label: 'Signature',
    emoji: '◆',
    color: '#b8860b',
    tierLabel: 'Signature',
    weight: 4
  },

  atelier: {
    label: 'Atelier',
    emoji: '✧',
    color: '#7b5ea7',
    tierLabel: 'Atelier',
    weight: 5.5
  },

  premium: {
    label: 'Premium',
    emoji: '✦',
    color: '#9b6b2f',
    tierLabel: 'Premium',
    weight: 8
  },

  supreme: {
    label: 'Supreme',
    emoji: '✦',
    color: '#8a1f1f',
    tierLabel: 'Supreme',
    weight: 16
  }
};


/*
  Backward compatibility:
  Your existing products use "essentials".
*/

const TIER_TO_PACKAGE = {
  essentials: 'essential',
  essential: 'essential',

  signature: 'signature',

  atelier: 'atelier',
  premium: 'premium',
  supreme: 'supreme'
};


const TYPE_LABELS = {keyring:'Key Ring',keycharm:'Initial Key Charm',
  pendant: 'Pendant',
  ring: 'Ring',
  necklace: 'Necklace',
  bracelet: 'Bracelet',
  earrings: 'Earrings',
  tiara: 'Tiara',
  brooch: 'Brooch'
};


const NON_CALCULATED_TYPES = [
  'tiara',
  'brooch'
];


/* =========================================================
   COLLECTION TIERS
========================================================= */

const COLLECTION_TIERS = {
  mens: ['essentials'],
  dailySparkle: [
    'essentials',
    'signature'
  ],

  occasionWear: [
    'essentials',
    'signature'
  ],

  foreverBond: [
    'essentials',
    'signature'
  ],

  singleLady: [
    'essentials',
    'signature'
  ],

  silver: [
    'essentials'
  ]
};


/* =========================================================
   PRODUCT DATABASE
========================================================= */

const PRODUCTS_BY_COLLECTION = {
  mens: {
  "essentials": [
    {
      "id": "mens_atlas_band",
      "name": "Atlas Band",
      "type": "ring",
      "weight": 2.5,
      "labor": 0,
      "defaultMetal": "gold",
      "diamondPreset": {
        "q": "select",
        "c": "0.25",
        "qty": 5
      },
      "stones": 5
    },
    {
      "id": "mens_sterling_signet_ring",
      "name": "Sterling Signet Ring",
      "type": "ring",
      "weight": 2.5,
      "labor": 0,
      "defaultMetal": "platinum",
      "diamondPreset": {
        "q": "select",
        "c": "5.00",
        "qty": 1
      },
      "stones": 1
    },
    {
      "id": "mens_sentinel_band",
      "name": "Sentinel Band",
      "type": "ring",
      "weight": 2.5,
      "labor": 0,
      "defaultMetal": "gold",
      "diamondPreset": {
        "q": "select",
        "c": "0.50",
        "qty": 3
      },
      "stones": 3
    },
    {
      "id": "mens_bastion_signet_ring",
      "name": "Bastion Signet Ring",
      "type": "ring",
      "weight": 2.5,
      "labor": 0,
      "defaultMetal": "gold",
      "diamondPreset": {
        "q": "select",
        "c": "1.00",
        "qty": 1
      },
      "stones": 1
    },
    {
      "id": "mens_current_band",
      "name": "Current Band",
      "type": "ring",
      "weight": 2.5,
      "labor": 0,
      "defaultMetal": "gold",
      "diamondPreset": {
        "q": "select",
        "c": "0.75",
        "qty": 1,
        "additional": [
          {
            "q": "select",
            "c": "0.50",
            "qty": 2
          }
        ]
      },
      "stones": 3
    },
    {
      "id": "mens_regent_band",
      "name": "Regent Band",
      "type": "ring",
      "weight": 2.5,
      "labor": 0,
      "defaultMetal": "gold",
      "diamondPreset": {
        "q": "select",
        "c": "0.50",
        "qty": 13
      },
      "stones": 13
    },
    {
      "id": "mens_helios_signet_ring",
      "name": "Helios Signet Ring",
      "type": "ring",
      "weight": 2.5,
      "labor": 0,
      "defaultMetal": "gold",
      "diamondPreset": {
        "q": "select",
        "c": "3.00",
        "qty": 1
      },
      "stones": 1
    },
    {
      "id": "mens_citadel_band",
      "name": "Citadel Band",
      "type": "ring",
      "weight": 2.5,
      "labor": 0,
      "defaultMetal": "gold",
      "diamondPreset": {
        "q": "select",
        "c": "1.00",
        "qty": 3
      },
      "stones": 3
    },
    {
      "id": "mens_axis_band",
      "name": "Axis Band",
      "type": "ring",
      "weight": 2.5,
      "labor": 0,
      "defaultMetal": "gold",
      "diamondPreset": {
        "q": "select",
        "c": "0.50",
        "qty": 3
      },
      "stones": 3
    },
    {
      "id": "mens_sovereign_signet_ring",
      "name": "Sovereign Signet Ring",
      "type": "ring",
      "weight": 2.5,
      "labor": 0,
      "defaultMetal": "gold",
      "diamondPreset": {
        "q": "select",
        "c": "3.00",
        "qty": 1,
        "additional": [
          {
            "q": "select",
            "c": "0.75",
            "qty": 2
          }
        ]
      },
      "stones": 3
    },
    {
      "id": "mens_apex_tennis_bracelet",
      "name": "Apex Tennis Bracelet",
      "type": "bracelet",
      "weight": 8,
      "labor": 0,
      "defaultMetal": "gold",
      "diamondPreset": {
        "q": "select",
        "c": "0.75",
        "qty": 29
      },
      "stones": 29,
      "defaultBraceletTier": "premium",
      "minBraceletTier": "premium"
    },
    {
      "id": "mens_pillar_tennis_bracelet",
      "name": "Pillar Tennis Bracelet",
      "type": "bracelet",
      "weight": 16,
      "labor": 0,
      "defaultMetal": "gold",
      "diamondPreset": {
        "q": "select",
        "c": "0.75",
        "qty": 29
      },
      "stones": 29,
      "defaultBraceletTier": "supreme",
      "minBraceletTier": "supreme"
    },
    {
      "id": "mens_anchor_link_bracelet",
      "name": "Anchor Link Bracelet",
      "type": "bracelet",
      "weight": 16,
      "labor": 0,
      "defaultMetal": "gold",
      "diamondPreset": {
        "q": "select",
        "c": "0.75",
        "qty": 3
      },
      "stones": 3,
      "defaultBraceletTier": "supreme",
      "minBraceletTier": "supreme"
    },
    {
      "id": "mens_vanguard_cuff",
      "name": "Vanguard Cuff",
      "type": "bracelet",
      "weight": 16,
      "labor": 0,
      "defaultMetal": "gold",
      "diamondPreset": {
        "q": "select",
        "c": "0.75",
        "qty": 3
      },
      "stones": 3,
      "defaultBraceletTier": "supreme",
      "minBraceletTier": "supreme"
    },
    {
      "id": "mens_foundry_link_bracelet",
      "name": "Foundry Link Bracelet",
      "type": "bracelet",
      "weight": 16,
      "labor": 0,
      "defaultMetal": "gold",
      "diamondPreset": {
        "q": "select",
        "c": "0.75",
        "qty": 1
      },
      "stones": 1,
      "defaultBraceletTier": "supreme",
      "minBraceletTier": "supreme"
    },
    {
      "id": "mens_obelisk_pendant",
      "name": "Obelisk Pendant",
      "type": "pendant",
      "weight": 2.5,
      "labor": 0,
      "defaultMetal": "gold",
      "diamondPreset": {
        "q": "select",
        "c": "2.00",
        "qty": 1
      },
      "stones": 1
    },
    {
      "id": "mens_horizon_pendant",
      "name": "Horizon Pendant",
      "type": "pendant",
      "weight": 2.5,
      "labor": 0,
      "defaultMetal": "gold",
      "diamondPreset": {
        "q": "select",
        "c": "3.00",
        "qty": 1
      },
      "stones": 1
    },
    {
      "id": "mens_shield_pendant",
      "name": "Shield Pendant",
      "type": "pendant",
      "weight": 2.5,
      "labor": 0,
      "defaultMetal": "gold",
      "diamondPreset": {
        "q": "select",
        "c": "1.00",
        "qty": 1
      },
      "stones": 1
    },
    {
      "id": "mens_solstice_medallion_pendant",
      "name": "Solstice Medallion Pendant",
      "type": "pendant",
      "weight": 2.5,
      "labor": 0,
      "defaultMetal": "gold",
      "diamondPreset": {
        "q": "select",
        "c": "1.00",
        "qty": 1
      },
      "stones": 1
    },
    {
      "id": "mens_keystone_link_pendant",
      "name": "Keystone Link Pendant",
      "type": "pendant",
      "weight": 2.5,
      "labor": 0,
      "defaultMetal": "gold",
      "diamondPreset": {
        "q": "select",
        "c": "1.00",
        "qty": 3
      },
      "stones": 3
    }
  ]
},

  /* =======================================================
     DAILY SPARKLE
  ======================================================= */

  dailySparkle: {

    essentials: [

      {
        id: 'ds_s_solenne',
        name: 'Solenne',
        weight: 3.0,
        labor: 30,
        stones: 1,
        type: 'ring'
      },

      {
        id: 'ds_s_aria',
        name: 'Aria',
        weight: 2.8,
        labor: 28,
        stones: 0,
        type: 'ring'
      },

      {
        id: 'ds_s_aurelle',
        name: 'Aurelle',
        weight: 3.2,
        labor: 32,
        stones: 1,
        type: 'ring'
      },

      {
        id: 'ds_s_aurelia',
        name: 'Aurelia',
        weight: 3.4,
        labor: 33,
        stones: 1,
        type: 'ring'
      },

      {
        id: 'ds_s_princess',
        name: 'Princess',
        weight: 3.5,
        labor: 30,
        stones: 1,
        type: 'ring'
      },

      {
        id: 'ds_s_elan',
        name: 'Elan',
        weight: 2.5,
        labor: 26,
        stones: 0,
        type: 'ring'
      },

      {
        id: 'ds_s_solitaire',
        name: 'Solitaire',
        weight: 4.0,
        labor: 35,
        stones: 1,
        type: 'ring'
      },

      {
        id: 'ds_s_timeless',
        name: 'Timeless Classic',
        weight: 3.8,
        labor: 33,
        stones: 0,
        type: 'ring'
      },

      {
        id: 'ds_m_eternity',
        name: 'Eternity Ring',
        weight: 5.5,
        labor: 45,
        stones: 2,
        type: 'ring'
      },

      {
        id: 'ds_m_splendor',
        name: 'Splendor Rings',
        weight: 6.0,
        labor: 48,
        stones: 2,
        type: 'ring'
      },

      {
        id: 'ds_s_fiora',
        name: 'Fiora Earrings',
        weight: 5.7,
        labor: 30,
        stones: 8,
        type: 'earrings',
        diamondPreset: {
          q: 'select',
          c: '0.25',
          qty: 4,
          additional: [{ q: 'select', c: '0.15', qty: 4 }]
        }
      },

      {
        id: 'ds_s_luminea',
        name: 'Luminea Earrings',
        weight: 5.23,
        labor: 30,
        stones: 6,
        type: 'earrings',
        diamondPreset: {
          q: 'select',
          c: '0.1',
          qty: 6
        }
      },

      {
        id: 'ds_s_martini',
        name: 'Martini Studs',
        weight: 5.0,
        labor: 40,
        stones: 2,
        type: 'earrings'
      },

      {
        id: 'ds_s_diamond_dust',
        name: 'Diamond Dust',
        weight: 3.0,
        labor: 30,
        stones: 1,
        type: 'ring'
      },

      {
        id: 'ds_s_nocturne',
        name: 'Nocturne',
        weight: 3.2,
        labor: 30,
        stones: 1,
        type: 'ring'
      },

      {
        id: 'ds_s_gianna',
        name: 'Gianna',
        weight: 3.0,
        labor: 28,
        stones: 0,
        type: 'ring'
      },

      {
        id: 'ds_s_raya',
        name: 'Raya',
        weight: 3.2,
        labor: 30,
        stones: 1,
        type: 'ring'
      },

      {
        id: 'ds_s_mirabelle',
        name: 'Mirabelle',
        weight: 3.5,
        labor: 32,
        stones: 1,
        type: 'ring'
      },

      {
        id: 'ds_s_cascade',
        name: 'Cascade',
        weight: 3.2,
        labor: 30,
        stones: 1,
        type: 'ring'
      },

      {
        id: 'ds_s_nova',
        name: 'Nova',
        weight: 3.0,
        labor: 30,
        stones: 1,
        type: 'ring'
      },

      {
        id: 'ds_s_elara',
        name: 'Elara',
        weight: 3.2,
        labor: 30,
        stones: 1,
        type: 'ring'
      },


      /* ===================================================
         BRACELETS
      =================================================== */

      {
        id: 'ds_m_solenne_bracelet',
        name: 'Solenne Bracelet',
        weight: 7.0,
        labor: 50,
        stones: 2,
        type: 'bracelet',
        diamondPreset: {
          q: 'select',
          c: '0.50',
          qty: 2
        }
      },

      {
        id: 'ds_m_aurea_bracelet',
        name: 'Aurea Bracelet',
        weight: 7.5,
        labor: 52,
        stones: 2,
        type: 'bracelet',
        diamondPreset: {
          q: 'select',
          c: '0.50',
          qty: 2
        }
      },

      {
        id: 'ds_m_liora_bracelet',
        name: 'Liora Bracelet',
        weight: 6.5,
        labor: 48,
        stones: 1,
        type: 'bracelet',
        diamondPreset: {
          q: 'select',
          c: '0.50',
          qty: 1
        }
      },

      {
        id: 'ds_m_celeste_bracelet',
        name: 'Celeste Bracelet',
        weight: 7.0,
        labor: 50,
        stones: 1,
        type: 'bracelet',
        diamondPreset: {
          q: 'select',
          c: '0.50',
          qty: 1
        }
      },

      {
        id: 'ds_m_lumiere_bracelet',
        name: 'Lumiere Bracelet',
        weight: 8.0,
        labor: 54,
        stones: 3,
        type: 'bracelet',
        diamondPreset: {
          q: 'select',
          c: '0.50',
          qty: 3
        }
      }
    ],


    signature: [

      {
        id: 'ds_m_solstice',
        name: 'Solstice Necklace',
        weight: 8.0,
        labor: 55,
        stones: 3,
        type: 'necklace',
        diamondPreset: {
          q: 'select',
          c: '0.75',
          qty: 3
        }
      },

      {
        id: 'ds_m_aurora',
        name: 'Aurora Necklace',
        weight: 9.0,
        labor: 58,
        stones: 3,
        type: 'necklace',
        diamondPreset: {
          q: 'select',
          c: '0.75',
          qty: 3
        }
      },

      {
        id: 'ds_m_celeste',
        name: 'Celeste Necklace',
        weight: 8.5,
        labor: 56,
        stones: 2,
        type: 'necklace',
        diamondPreset: {
          q: 'select',
          c: '0.50',
          qty: 2
        }
      },

      {
        id: 'ds_l_serenity',
        name: 'Serenity Necklace',
        weight: 16.0,
        labor: 80,
        stones: 5,
        type: 'necklace',
        diamondPreset: {
          q: 'select',
          c: '0.75',
          qty: 5
        }
      },

      {
        id: 'ds_l_virelle',
        name: 'Virelle Necklace',
        weight: 18.0,
        labor: 85,
        stones: 6,
        type: 'necklace',
        diamondPreset: {
          q: 'select',
          c: '0.50',
          qty: 6
        }
      },

      {
        id: 'ds_l_luvia',
        name: 'Luvia Necklace',
        weight: 20.0,
        labor: 90,
        stones: 7,
        type: 'necklace',
        diamondPreset: {
          q: 'select',
          c: '0.50',
          qty: 7
        }
      }
    ]
  },


  /* =======================================================
     OCCASION WEAR
  ======================================================= */

  occasionWear: {

    essentials: [

      {
        id: 'ow_s_promise',
        name: 'Promise of Forever',
        weight: 4.0,
        labor: 35,
        stones: 1,
        type: 'ring'
      },

      {
        id: 'ow_s_tranquility',
        name: 'Tranquility',
        weight: 3.5,
        labor: 32,
        stones: 0,
        type: 'ring'
      },

      {
        id: 'ow_s_anora',
        name: 'Anora',
        weight: 3.8,
        labor: 33,
        stones: 1,
        type: 'ring'
      },

      {
        id: 'ow_s_amour',
        name: 'Amour',
        weight: 4.2,
        labor: 36,
        stones: 1,
        type: 'ring'
      },

      {
        id: 'ow_s_promise_rg',
        name: 'Promise of Forever (Rose Gold)',
        weight: 4.0,
        labor: 38,
        stones: 1,
        type: 'ring'
      },

      {
        id: 'ow_m_skylar',
        name: 'Skylar',
        weight: 9.5,
        labor: 62,
        stones: 4,
        type: 'ring',
        diamondPreset: {
          q: 'select',
          c: '0.50',
          qty: 4
        }
      },

      {
        id: 'ow_m_fae',
        name: 'Fae',
        weight: 8.0,
        labor: 55,
        stones: 3,
        type: 'ring',
        diamondPreset: {
          q: 'select',
          c: '0.50',
          qty: 3
        }
      },

      {
        id: 'ow_m_athena',
        name: 'Athena',
        weight: 9.0,
        labor: 60,
        stones: 4,
        type: 'ring',
        diamondPreset: {
          q: 'select',
          c: '0.50',
          qty: 4
        }
      },

      {
        id: 'ow_m_victorian',
        name: 'Victorian',
        weight: 11.0,
        labor: 68,
        stones: 5,
        type: 'ring',
        diamondPreset: {
          q: 'select',
          c: '0.50',
          qty: 5
        }
      },

      {
        id: 'ow_m_elysia',
        name: 'Elysia',
        weight: 9.0,
        labor: 60,
        stones: 4,
        type: 'ring',
        diamondPreset: {
          q: 'select',
          c: '0.50',
          qty: 4
        }
      },

      {
        id: 'ow_m_eternelle',
        name: 'Eternelle Grand',
        weight: 10.0,
        labor: 65,
        stones: 5,
        type: 'ring',
        diamondPreset: {
          q: 'select',
          c: '0.50',
          qty: 5
        }
      },

      {
        id: 'ow_m_rosebloom',
        name: 'Rose Bloom',
        weight: 8.5,
        labor: 58,
        stones: 3,
        type: 'ring',
        diamondPreset: {
          q: 'select',
          c: '0.50',
          qty: 3
        }
      },

      {
        id: 'ow_m_celestia',
        name: 'Celestia',
        weight: 10.0,
        labor: 65,
        stones: 5,
        type: 'ring',
        diamondPreset: {
          q: 'select',
          c: '0.50',
          qty: 5
        }
      },

      {
        id: 'ow_m_lunelle',
        name: 'Lunelle',
        weight: 8.5,
        labor: 56,
        stones: 3,
        type: 'ring',
        diamondPreset: {
          q: 'select',
          c: '0.50',
          qty: 3
        }
      },

      {
        id: 'ow_m_celestia_brooch',
        name: 'Celestia Brooch',
        weight: 7.0,
        labor: 50,
        stones: 3,
        type: 'brooch'
      },

      {
        id: 'ow_m_eternelle_brooch',
        name: 'Eternelle Brooch',
        weight: 7.5,
        labor: 52,
        stones: 3,
        type: 'brooch'
      },

      {
        id: 'ow_m_illusion',
        name: 'Round Illusion',
        weight: 8.0,
        labor: 55,
        stones: 2,
        type: 'earrings'
      },

      {
        id: 'ow_m_fiora',
        name: 'Fiora',
        weight: 9.0,
        labor: 60,
        stones: 4,
        type: 'earrings',
        diamondPreset: {
          q: 'select',
          c: '0.50',
          qty: 4
        }
      },

      {
        id: 'ow_m_luminia_tiara',
        name: 'Luminia Tiara',
        weight: 12.0,
        labor: 75,
        stones: 6,
        type: 'tiara'
      },

      {
        id: 'ow_l_lumina',
        name: 'Lumina',
        weight: 18.0,
        labor: 88,
        stones: 7,
        type: 'bracelet',
        diamondPreset: {
          q: 'select',
          c: '0.50',
          qty: 7
        }
      },

      {
        id: 'ow_l_arabella',
        name: 'Arabella',
        weight: 20.0,
        labor: 95,
        stones: 8,
        type: 'bracelet',
        diamondPreset: {
          q: 'select',
          c: '0.50',
          qty: 8
        }
      }
    ],


    signature: [

      {
        id: 'ow_l_venus',
        name: 'Venus',
        weight: 18.0,
        labor: 90,
        stones: 8,
        type: 'ring',
        diamondPreset: {
          q: 'select',
          c: '0.50',
          qty: 8
        }
      },

      {
        id: 'ow_l_imperial',
        name: 'Imperial Pave',
        weight: 22.0,
        labor: 100,
        stones: 10,
        type: 'ring',
        diamondPreset: {
          q: 'select',
          c: '0.50',
          qty: 10
        }
      },
      {
        id: 'ow_l_marquise_round_alternating_tennis',
        name: 'Marquise & Round Alternating Tennis Bracelet',
        weight: 14.0,
        labor: 88,
        stones: 20,
        type: 'bracelet',
        defaultBraceletTier: 'premium',
        diamondPreset: {
          q: 'select',
          c: '0.50',
          qty: 20
        }
      },
      {
        id: 'ow_l_classic_round_tennis_gold',
        name: 'Classic Round Tennis Bracelet (Gold)',
        weight: 14.0,
        labor: 88,
        stones: 12,
        type: 'bracelet',
        defaultBraceletTier: 'premium'
      },
      {
        id: 'ow_l_emerald_cut_tennis',
        name: 'Emerald-Cut Tennis Bracelet',
        weight: 14.0,
        labor: 88,
        stones: 12,
        type: 'bracelet',
        defaultBraceletTier: 'premium'
      },
      {
        id: 'ow_l_pear_cut_tennis_gold',
        name: 'Pear-Cut Tennis Bracelet (Gold)',
        weight: 14.0,
        labor: 88,
        stones: 12,
        type: 'bracelet',
        defaultBraceletTier: 'premium'
      }
    ]
  },


  /* =======================================================
     FOREVER BOND
  ======================================================= */

  foreverBond: {

    essentials: [
      {"id": "fb_s_ember_trio", "name": "Ember Trio", "type": "ring"},
      {"id": "fb_s_sunlit_trio", "name": "Sunlit Trio", "type": "ring"},
      {"id": "fb_s_frost_trio", "name": "Frost Trio", "type": "ring"},
      {"id": "fb_s_twin_meridian", "name": "Twin Meridian", "type": "ring"},
      {"id": "fb_s_blue_interval", "name": "Blue Interval", "type": "ring"},
      {"id": "fb_s_offset_meridian", "name": "Offset Meridian", "type": "ring"},
      {"id": "fb_s_golden_arc", "name": "Golden Arc", "type": "ring"},
      {"id": "fb_s_frosted_pair", "name": "Frosted Pair", "type": "ring"},
      {"id": "fb_s_glacier_half", "name": "Glacier Half", "type": "ring"},
      {"id": "fb_s_bright_interval", "name": "Bright Interval", "type": "ring"},


      {
        id: 'fb_s_moment_to_shine',
        name: 'Moment to Shine Ring',
        weight: 3.0,
        labor: 28,
        stones: 0,
        type: 'ring'
      },

      {
        id: 'fb_s_unbreakable_hearts',
        name: 'Unbreakable Hearts Ring',
        weight: 3.5,
        labor: 32,
        stones: 1,
        type: 'ring'
      },

      {
        id: 'fb_s_bound_by_destiny',
        name: 'Bound by Destiny Ring',
        weight: 4.0,
        labor: 35,
        stones: 1,
        type: 'ring'
      },

      {
        id: 'fb_s_amour_eternel',
        name: 'Amour Éternel Ring',
        weight: 3.8,
        labor: 33,
        stones: 1,
        type: 'ring'
      },

      {
        id: 'fb_s_eternal_promise',
        name: 'Eternal Promise Ring',
        weight: 5.0,
        labor: 40,
        stones: 1,
        type: 'ring'
      },

      {
        id: 'fb_s_wedding_bands',
        name: 'Wedding Bands',
        weight: 4.5,
        labor: 38,
        stones: 0,
        type: 'ring'
      },

      {
        id: 'fb_m_stellar',
        name: 'Stellar Promise',
        weight: 7.0,
        labor: 50,
        stones: 2,
        type: 'ring'
      },

      {
        id: 'fb_m_elegance',
        name: 'Elegance Unie',
        weight: 8.0,
        labor: 55,
        stones: 3,
        type: 'ring'
      },

      {
        id: 'fb_m_lumiere_eternity',
        name: 'Lumière Eternity Ring',
        weight: 7.5,
        labor: 52,
        stones: 2,
        type: 'ring'
      },

      {
        id: 'fb_m_endless',
        name: 'Endless Devotion Ring',
        weight: 8.5,
        labor: 58,
        stones: 3,
        type: 'ring'
      },

      {
        id: 'fb_m_everlasting',
        name: 'Everlasting Embrace Ring',
        weight: 9.0,
        labor: 60,
        stones: 3,
        type: 'ring'
      },

      {
        id: 'fb_m_knot',
        name: 'The Knot Ring',
        weight: 7.0,
        labor: 50,
        stones: 2,
        type: 'ring'
      },

      {
        id: 'fb_m_eternal_connection',
        name: 'Eternal Connection Ring',
        weight: 8.0,
        labor: 55,
        stones: 2,
        type: 'ring'
      },

      {
        id: 'fb_m_eternal_harmony',
        name: 'Eternal Harmony Ring',
        weight: 8.5,
        labor: 56,
        stones: 3,
        type: 'ring'
      },

      {
        id: 'fb_m_destiny_couple',
        name: 'Destiny Couple Ring',
        weight: 10.0,
        labor: 65,
        stones: 4,
        type: 'ring'
      },

      {
        id: 'fb_l_eternal_promise_set',
        name: 'Eternal Promise Ring Set (Couple\'s Ring)',
        weight: 12.0,
        labor: 80,
        stones: 5,
        type: 'ring'
      }
    ],


    signature: [

      {
        id: 'fb_m_luminous',
        name: 'Luminous Devotion Ring',
        weight: 8.0,
        labor: 55,
        stones: 3,
        type: 'ring'
      },

      {
        id: 'fb_m_elysian',
        name: 'Elysian Ring',
        weight: 7.5,
        labor: 54,
        stones: 2,
        type: 'ring'
      },

      {
        id: 'fb_l_ethereal_halo',
        name: 'Ethereal Halo Ring',
        weight: 14.0,
        labor: 78,
        stones: 6,
        type: 'ring'
      },

      {
        id: 'fb_l_celestial_embrace',
        name: 'Celestial Embrace Ring',
        weight: 9.5,
        labor: 62,
        stones: 4,
        type: 'ring'
      }
    ]
  },


  /* =======================================================
     SINGLE LADY COLLECTION
  ======================================================= */

  singleLady: {
    essentials: [
      {
        id: 'sl_r_three_stone_round_classic',
        name: 'Three-Stone Round Classic Ring',
        weight: 4.0,
        labor: 35,
        stones: 1,
        type: 'ring'
      },
      {
        id: 'sl_r_marquise_crown_cluster',
        name: 'Marquise Crown Cluster Ring',
        weight: 4.2,
        labor: 38,
        stones: 1,
        type: 'ring'
      },
      {
        id: 'sl_r_cushion_bypass_swirl',
        name: 'Cushion Bypass Swirl Ring',
        weight: 3.8,
        labor: 34,
        stones: 1,
        type: 'ring'
      },
      {
        id: 'sl_r_pear_solitaire_tapered',
        name: 'Pear Solitaire Tapered Ring',
        weight: 4.5,
        labor: 40,
        stones: 1,
        type: 'ring'
      },
      {
        id: 'sl_r_oval_halo_pave',
        name: 'Oval Halo Pavé Ring',
        weight: 4.0,
        labor: 38,
        stones: 1,
        type: 'ring'
      },
      {
        id: 'sl_r_marquise_round_alternating_band',
        name: 'Marquise & Round Alternating Band',
        weight: 4.2,
        labor: 39,
        stones: 1,
        type: 'ring'
      },
      {
        id: 'sl_r_pear_solitaire_chevron',
        name: 'Pear Solitaire Chevron Ring',
        weight: 4.8,
        labor: 42,
        stones: 1,
        type: 'ring'
      },
      {
        id: 'sl_r_round_nature_vine',
        name: 'Round Nature Vine Ring',
        weight: 3.8,
        labor: 34,
        stones: 1,
        type: 'ring'
      },
      {
        id: 'sl_r_marquise_pear_three_stone',
        name: 'Marquise & Pear Three-Stone Ring',
        weight: 4.6,
        labor: 40,
        stones: 1,
        type: 'ring'
      },
      {
        id: 'sl_r_curved_chevron_pave_band',
        name: 'Curved Chevron Pavé Band',
        weight: 3.7,
        labor: 32,
        stones: 1,
        type: 'ring'
      },
      {
        id: 'sl_r_marquise_halo_infinity_twist',
        name: 'Marquise Halo Infinity Twist Ring',
        weight: 4.9,
        labor: 42,
        stones: 1,
        type: 'ring'
      },
      {
        id: 'sl_r_marquise_bypass_pave',
        name: 'Marquise Bypass Pavé Ring',
        weight: 5.8,
        labor: 46,
        stones: 1,
        type: 'ring'
      },
      {
        id: 'sl_r_oval_east_west_solitaire',
        name: 'Oval East-West Solitaire Ring',
        weight: 6.2,
        labor: 48,
        stones: 1,
        type: 'ring'
      },
      {
        id: 'sl_r_round_vintage_milgrain',
        name: 'Round Vintage Milgrain Ring',
        weight: 3.9,
        labor: 35,
        stones: 1,
        type: 'ring'
      },
      {
        id: 'sl_r_oval_halo_twist_petite',
        name: 'Oval Halo Twist Petite Ring',
        weight: 5.1,
        labor: 44,
        stones: 1,
        type: 'ring'
      },
      {
        id: 'sl_r_three_stone_round_classic_ii',
        name: 'Three-Stone Round Classic Ring II',
        weight: 4.0,
        labor: 35,
        stones: 1,
        type: 'ring'
      },
      {
        id: 'sl_b_diamond_paperclip_link_bracelet',
        name: 'Diamond Paperclip Link Bracelet',
        weight: 8.0,
        labor: 54,
        stones: 7,
        type: 'bracelet',
        defaultBraceletTier: 'premium',
        diamondPreset: {
          q: 'select',
          c: '0.25',
          qty: 7
        }
      },
      {
        id: 'sl_n_pear_cluster_drop_necklace',
        name: 'Pear Cluster Drop Necklace',
        weight: 11.5,
        labor: 70,
        stones: 5,
        type: 'necklace'
      },
      {
        id: 'sl_n_pear_drop_station_necklace',
        name: 'Pear Drop Station Necklace',
        weight: 13.0,
        labor: 78,
        stones: 6,
        type: 'necklace'
      }
    ]
  },


  /* =======================================================
     SILVER COLLECTION
     Fixed retail prices - computePricing will return fixedPrice directly
  ======================================================= */

  silver: {

    essentials: [

      {
        id: 'silver_everyday_ring',
        name: 'Everyday Silver Ring',
        weight: 2.0,
        labor: 0,
        stones: 1,
        type: 'ring',
        fixedPrice: 79,
        diamondPreset: {
          q: 'select',
          c: '0.25',
          qty: 1
        }
      },

      {
        id: 'silver_twisted_band',
        name: 'Twisted Silver Band',
        weight: 2.5,
        labor: 0,
        stones: 1,
        type: 'ring',
        fixedPrice: 142,
        diamondPreset: {
          q: 'select',
          c: '0.50',
          qty: 1
        }
      },

      {
        id: 'silver_round_ring',
        name: 'Round Silver Ring',
        weight: 2.0,
        labor: 0,
        stones: 1,
        type: 'ring',
        fixedPrice: 79,
        diamondPreset: {
          q: 'select',
          c: '0.25',
          qty: 1
        }
      },

      {
        id: 'silver_classic_ring',
        name: 'Classic Silver Ring',
        weight: 2.2,
        labor: 0,
        stones: 1,
        type: 'ring',
        fixedPrice: 87,
        diamondPreset: {
          q: 'select',
          c: '0.25',
          qty: 1
        }
      },

      {
        id: 'silver_curved_band',
        name: 'Curved Silver Band',
        weight: 2.3,
        labor: 0,
        stones: 1,
        type: 'ring',
        fixedPrice: 97,
        diamondPreset: {
          q: 'select',
          c: '0.25',
          qty: 1
        }
      },

      {
        id: 'silver_dainty_ring',
        name: 'Dainty Silver Ring',
        weight: 1.8,
        labor: 0,
        stones: 1,
        type: 'ring',
        fixedPrice: 79,
        diamondPreset: {
          q: 'select',
          c: '0.25',
          qty: 1
        }
      },

      {
        id: 'silver_crescent_ring',
        name: 'Crescent Silver Ring',
        weight: 2.5,
        labor: 0,
        stones: 5,
        type: 'ring',
        fixedPrice: 129,
        diamondPreset: {
          q: 'select',
          c: '0.25',
          qty: 1
        }
      },

      {
        id: 'silver_loop_ring',
        name: 'Loop Silver Ring',
        weight: 2.5,
        labor: 0,
        stones: 1,
        type: 'ring',
        fixedPrice: 134,
        diamondPreset: {
          q: 'select',
          c: '0.50',
          qty: 1
        }
      },

      {
        id: 'silver_simple_chain',
        name: 'Simple Chain Necklace',
        weight: 3.0,
        labor: 0,
        stones: 1,
        type: 'necklace',
        fixedPrice: 98,
        diamondPreset: {
          q: 'select',
          c: '0.25',
          qty: 1
        }
      },

      {
        id: 'silver_little_drop',
        name: 'Little Drop Necklace',
        weight: 2.5,
        labor: 0,
        stones: 1,
        type: 'necklace',
        fixedPrice: 87,
        diamondPreset: {
          q: 'select',
          c: '0.25',
          qty: 1
        }
      },

      {
        id: 'silver_everyday_pendant',
        name: 'Everyday Pendant Necklace',
        weight: 2.5,
        labor: 0,
        stones: 1,
        type: 'necklace',
        fixedPrice: 87,
        diamondPreset: {
          q: 'select',
          c: '0.25',
          qty: 1
        }
      },

      {
        id: 'silver_open_cuff',
        name: 'Open Cuff Bracelet',
        weight: 5.0,
        labor: 0,
        stones: 1,
        type: 'bracelet',
        fixedPrice: 87,
        diamondPreset: {
          q: 'select',
          c: '0.25',
          qty: 1
        }
      },

      {
        id: 'silver_link_charm',
        name: 'Link Charm Bracelet',
        weight: 6.0,
        labor: 0,
        stones: 2,
        type: 'bracelet',
        fixedPrice: 113,
        diamondPreset: {
          q: 'select',
          c: '0.25',
          qty: 2
        }
      },

      {
        id: 'silver_link_charm_ii',
        name: 'Link Charm Bracelet II',
        weight: 6.0,
        labor: 0,
        stones: 2,
        type: 'bracelet',
        fixedPrice: 159,
        diamondPreset: {
          q: 'select',
          c: '0.25',
          qty: 2
        }
      },

      {
        id: 'silver_round_studs',
        name: 'Round Stud Earrings',
        weight: 3.0,
        labor: 0,
        stones: 2,
        type: 'earrings',
        fixedPrice: 134,
        diamondPreset: {
          q: 'select',
          c: '0.25',
          qty: 2
        }
      },

      {
        id: 'silver_flower_drop',
        name: 'Flower Drop Earrings',
        weight: 3.5,
        labor: 0,
        stones: 2,
        type: 'earrings',
        fixedPrice: 134,
        diamondPreset: {
          q: 'select',
          c: '0.25',
          qty: 2
        }
      },

      {
        id: 'silver_anklet',
        name: 'Everyday Silver Anklet',
        weight: 4.0,
        labor: 0,
        stones: 3,
        type: 'anklet',
        fixedPrice: 179,
        diamondPreset: {
          q: 'select',
          c: '0.25',
          qty: 3
        }
      }
    ]
  }
};


/* =========================================================
   DIAMOND SECTIONS
========================================================= */

const DIAMOND_SECTION_NAMES = [
  'Main Diamond',
  'Diamond 2',
  'Diamond 3',
  'Diamond 4'
];


/* =========================================================
   HELPER FUNCTIONS
========================================================= */

// Additional document-approved products share the existing pricing engine.
const additionalCollections = require('./additional-collections.json');
for (const [collection,tiers] of Object.entries(additionalCollections)) {
  PRODUCTS_BY_COLLECTION[collection] ||= {};
  COLLECTION_TIERS[collection] ||= Object.keys(tiers);
  for (const [tier,products] of Object.entries(tiers)) (PRODUCTS_BY_COLLECTION[collection][tier] ||= []).push(...products);
}

// Tennis pieces keep stable IDs; old collection requests remain compatible.
const PET_LOVER_PRODUCTS = require('./pet-lover-products.json');
PRODUCTS_BY_COLLECTION.silver.essentials.push(...PET_LOVER_PRODUCTS);
const TENNIS_COLLECTION = require('./tennis-products.json');
for(const tiers of Object.values(PRODUCTS_BY_COLLECTION))for(const tier of Object.keys(tiers))tiers[tier]=tiers[tier].filter(p=>!TENNIS_COLLECTION.migratedIds.includes(p.id));
PRODUCTS_BY_COLLECTION.tennis={premium:TENNIS_COLLECTION.products};
PRODUCTS_BY_COLLECTION.halo={essentials:require('./halo-products.json')};
COLLECTION_TIERS.halo=['essentials'];
COLLECTION_TIERS.tennis=['premium'];
function getCollectionName(id) {

  const names = {
    prism: 'Colour Diamond',
    halo: 'Halo Ring Collection',
    tennis: 'Tennis Collection',
    keepsake: 'Keepsake Collection',
    dailySparkle: 'Daily Sparkle',
    occasionWear: 'High Note',
    foreverBond: 'Forever Bond',
    singleLady: 'Aura',
    mens: "Men's Collection"
  };

  return names[id] || id;
}


function getProductInherentTier(collection, productId) {

  const tiers = PRODUCTS_BY_COLLECTION[collection] || {};

  for (const tierKey in tiers) {

    if (tiers.hasOwnProperty(tierKey)) {

      const found = tiers[tierKey].find(function(product) {
        return product.id === productId;
      });

      if (found) {
        return tierKey;
      }
    }
  }

  return null;
}


function getProductsForCollection(collection, typeFilter) {

  let allProducts = [];

  const tiers = PRODUCTS_BY_COLLECTION[collection] || {};

  for (const tierKey in tiers) {

    if (tiers.hasOwnProperty(tierKey)) {

      let tierProducts = tiers[tierKey];

      if (typeFilter && typeFilter !== 'all') {

        tierProducts = tierProducts.filter(function(product) {
          return product.type === typeFilter;
        });
      }

      allProducts = allProducts.concat(tierProducts);
    }
  }

  return allProducts;
}


function isNonCalculatedType(type) {
  return NON_CALCULATED_TYPES.indexOf(type) !== -1;
}


/*
  Automatically select the closest appropriate
  pricing package based on jewellery weight.
*/

function getPackageFromWeight(weight) {

  const w = Number(weight) || 0;

  if (w <= 2.5) {
    return 'essential';
  }

  if (w <= 4) {
    return 'signature';
  }

  if (w <= 5.5) {
    return 'atelier';
  }

  if (w <= 8) {
    return 'premium';
  }

  return 'supreme';
}


function getMetalPricePerGram(metal, karat, purity) {

  if (['gold', 'white-gold', 'rose-gold'].includes(metal)) {
    return BASE.gold24 * (Number(karat) / 24);
  }

  if (metal === 'silver') {
    return BASE.silver * (Number(purity) / 1000);
  }

  return BASE.platinum;
}


/* =========================================================
   MAIN PRICING CALCULATOR
========================================================= */

function computePricing(params) {
  if(TENNIS_COLLECTION.migratedIds.includes(params.productId)&&['occasionWear','mens'].includes(params.collection))params={...params,collection:'tennis'};
  if (params.diamondOrigin && !['lab','natural'].includes(params.diamondOrigin)) throw new Error('Invalid diamond origin.');
  const natural = params.diamondOrigin === 'natural';
  if(params.collection==='halo')params={...params,diamonds:require('./halo-configuration').normalize(params.productId,params.diamonds,natural)};
  if (natural && params.collection === 'silver') throw new Error('Silver Collection uses its listed lab diamond specification.');
  const necklaceRule=ORDER_CONFIGURATION_RULES[params.productId];
  if(natural&&necklaceRule?.necklaceLengths){const length=Number(params.necklaceLength||16);if(!necklaceRule.necklaceLengths.includes(length))throw new Error('Choose a valid necklace length.');const entry=require('./natural-diamonds').resolve([params.diamonds[0]])[0];const count=require('./tennis-necklace-sizing').estimateStoneCount(length,entry.carat);params={...params,diamonds:[{naturalId:entry.naturalId,qty:Math.min(100,count)},...(count>100?[{naturalId:entry.naturalId,qty:count-100}]:[])]};}
  const naturalEntries = natural ? require('./natural-diamonds').resolve(params.diamonds) : null;
  const rule = ORDER_CONFIGURATION_RULES[params.productId];
  if (rule?.diamondColours && params.metal === 'silver') {
    throw new Error('Colour Diamond Collection pieces are available in gold or platinum.');
  }
  if(rule?.labOnly && natural) throw new Error('This design uses its listed lab-grown diamonds.');
  if (natural && rule?.weddingBand) {
    const fixed = rule.fixedDiamonds[0];
    const stone = naturalEntries[0];
    if (naturalEntries.length !== 1 || stone.shape !== 'Round' ||
        stone.caratNum !== Number(fixed.carat) || stone.qty !== fixed.qty) {
      throw new Error('Choose the fixed natural diamond design for this wedding band.');
    }
  }
  if(rule?.initialRequired && !/^[A-Z]$/.test(String(params.initial||''))) throw new Error('Choose one initial from A to Z.');
  if(rule?.braceletMetalTier) params={...params,braceletMetalTier:rule.braceletMetalTier};
  if (!natural && rule?.fixedDiamonds) params = {...params, diamonds: rule.fixedDiamonds};
  if (!natural && rule?.diamondPriceOptions) {
    const carat = Number(params.diamonds?.[0]?.carat).toFixed(2);
    if (!Object.hasOwn(rule.diamondPriceOptions, carat)) throw new Error('Choose an available bracelet diamond size.');
    params = {...params, braceletMetalTier: rule.braceletMetalTier, diamonds: [{quality:'select',carat,qty:1}]};
  }

  const {
    collection,
    productId,
    typeFilter,
    metal,
    karat,
    purity,
    diamonds,
    quantity,
    discount,
    profit,
    designFee
  } = params;


  const products = getProductsForCollection(
    collection,
    typeFilter
  );

  if (natural && !products.some(product => product.id === productId)) throw new Error('Choose a valid jewelry piece.');
  if (collection === 'silver' && !products.some(product => product.id === productId)) {
    return null;
  }


  let prod =
    products.find(function(product) {
      return product.id === productId;
    }) || products[0];


  if (!prod) {
    return null;
  }


  if(prod.subcollection==='petLover'){const details=require('./pet-personalisation').read(prod,params,false);if(Object.keys(details).length)prod={...prod,personalisationDetails:details,name:prod.name+' — '+Object.entries(details).map(([key,value])=>({petName:'Pet name',ringSize:'UK ring size',reverseEngraving:'Reverse engraving'}[key])+': '+value).join('; ')};}
  if(rule?.initialRequired) prod={...prod,name:prod.name+' — Initial '+params.initial};

  const tierKey =
    getProductInherentTier(collection, prod.id) ||
    'essentials';


  if (isNonCalculatedType(prod.type)) {

    return {
      priceOnRequest: true,
      prod: prod,
      collection: collection,
      tierKey: tierKey,
      type: prod.type
    };
  }


  if (collection === 'silver' && prod.fixedPrice !== undefined) {

    // Silver Collection is sold as listed: never trust client-side locks alone.
    const qty = 1;
    const profitPct = 0;
    const designFeeAmt = 0;
    const discountPct = 0;

    const subtotal = prod.fixedPrice + designFeeAmt;
    const profitAmount = subtotal * (profitPct / 100);
    const unitTotal = subtotal + profitAmount;
    const grandTotal = unitTotal * qty;
    const discountAmount = grandTotal * (discountPct / 100);
    const finalTotal = grandTotal - discountAmount;

    return {

      priceOnRequest: false,

      prod: { ...prod, metal: 'silver' },

      collection: collection,

      tierKey: tierKey,

      fixedPrice: true,

      purity: 925,

      packageKey: 'essential',

      packageName: 'Essential',

      metal: 'silver',

      metalKey: 'silver',

      designComplexityFee: 0,

      jewelleryPrice: 0,

      ringPrice: prod.fixedPrice,

      entries: [],

      diamondPrice: 0,

      hasUnpricedDiamond: false,

      qty: qty,

      profitPct: profitPct,

      designFee: designFeeAmt,

      discount: discountPct,

      subtotal: subtotal,

      profitAmount: profitAmount,

      unitTotal: unitTotal,

      grandTotal: grandTotal,

      discountAmount: discountAmount,

      finalTotal: finalTotal
    };
  }


  /*
    Package selection

    Bracelets automatically use the new
    weight-based pricing tiers.

    Other products keep their collection tier
    unless a new package tier exists.
  */

  let packageKey;

  const isAtelierPendant = ['pendant', 'necklace'].includes(prod.type)
    && ['dailySparkle', 'mens', 'singleLady', 'christmas', 'prism'].includes(params.collection);

  if (isAtelierPendant) {
    packageKey = 'atelier';
  } else if (prod.type === 'bracelet' || rule?.necklaceLengths) {

    // Honour the same specification selected in the customer calculator.
    packageKey = Object.hasOwn(PRICING_PACKAGE_MATRIX, params.braceletMetalTier)
      ? params.braceletMetalTier : (prod.defaultBraceletTier || getPackageFromWeight(prod.weight));
    const packageOrder = ['essential', 'signature', 'atelier', 'premium', 'supreme'];
    if (prod.minBraceletTier && packageOrder.indexOf(packageKey) < packageOrder.indexOf(prod.minBraceletTier)) packageKey = prod.minBraceletTier;

  } else {

    packageKey =
      TIER_TO_PACKAGE[tierKey] ||
      getPackageFromWeight(prod.weight);
  }


  /*
    Metal selection
  */

  let metalKey;

  if (metal === 'platinum') {

    metalKey = 'platinum';

  } else if (metal === 'silver') {

    metalKey = 'silver';

  } else if (['gold', 'white-gold', 'rose-gold'].includes(metal)) {

    metalKey = String(karat) + 'K';

  } else {

    metalKey = '18K';
  }


  /*
    Get metal/design price
  */

  const packagePrices =
    PRICING_PACKAGE_MATRIX[packageKey] ||
    PRICING_PACKAGE_MATRIX.essential;


  const designComplexityFee =
    packagePrices[metalKey] ||
    packagePrices['18K'] ||
    0;


  const jewelleryPrice =
    designComplexityFee;


  /*
    Calculate diamonds
  */

  let diamondPrice = 0;

  let hasUnpricedDiamond = false;

  const entries = [];


  for (let i = 0; i < 4; i++) {

    const d =
      (diamonds && diamonds[i]) ||
      {
        quality: 'select',
        carat: '0',
        qty: 1
      };


    const caratNum =
      Number(d.carat) || 0;


    let price = 0;

    let unpriced = false;


    if (caratNum > 0) {

      const tierPrices =
        DIAMOND_PRICES[rule?.diamondColours ? 'select' : d.quality] || {};


      const rawPrice =
        tierPrices[d.carat];


      if (
        rawPrice === null ||
        rawPrice === undefined
      ) {

        unpriced = true;
        price = 0;

      } else {

        price = Number(rawPrice);
      }
    }


    const diamondQty =
      Number(d.qty) || 0;


    // The Blue Interval setting replaces four white stones with the approved blue group.
    const accent = i === 0 && rule?.blueAccent;
    const total = accent ? price * (diamondQty - accent.qty) + accent.total : price * diamondQty;


    diamondPrice += total;


    if (caratNum > 0 && unpriced) {
      hasUnpricedDiamond = true;
    }


    entries.push({

      quality: d.quality,

      carat: d.carat,

      caratNum: caratNum,

      qty: diamondQty,

      price: price,

      unpriced: unpriced,

      total: total
    });
  }


  // Bracelet options price the complete diamond portion, not a single main stone.
  if (!natural && rule?.diamondPriceOptions) {
    diamondPrice = rule.diamondPriceOptions[params.diamonds[0].carat];
    if(rule.necklaceLengths){const length=Number(params.necklaceLength||16);if(!rule.necklaceLengths.includes(length))throw new Error("Choose a valid necklace length.");const count=require("./tennis-necklace-sizing").estimateStoneCount(length,params.diamonds[0].carat);diamondPrice=count*DIAMOND_PRICES.select[params.diamonds[0].carat];}
    if (rule.braceletReferenceLength) {
      const length = Number((params.braceletSize || '2.5|6.5').split('|')[1]);
      if (![6.5, 7].includes(length)) throw new Error('Choose a valid bracelet length.');
      const count = Math.round(rule.stoneCount * length / rule.braceletReferenceLength);
      const perStone = diamondPrice / rule.stoneCount;
      diamondPrice = Math.round(count * perStone * 100) / 100;
      entries[0].qty = count;
      entries[0].price = perStone;
    } else {
      entries[0].price = diamondPrice;
    }
    hasUnpricedDiamond = false;
    entries[0].total = diamondPrice;
  }
  if (natural) {
    entries.splice(0, entries.length, ...naturalEntries);
    diamondPrice = Math.round(naturalEntries.reduce((sum,entry)=>sum+entry.total,0)*100)/100;
    hasUnpricedDiamond = false;
  }

  /*
    Quantity / adjustments
  */

  const qty =
    Number(quantity) || 1;


  const profitPct =
    Number(profit) || 0;


  const designFeeAmt =
    Number(designFee) || 0;


  let discountPct =
    Number(discount) || 0;


  discountPct = Math.min(
    Math.max(discountPct, 0),
    100
  );


  /*
    FINAL PRICE

    Jewellery / metal price
    +
    Diamond price
    +
    Optional design fee

    Clients should ultimately see this
    final total rather than the internal
    cost breakdown.
  */

  // A server-owned multiplier applies to diamonds only; metal is unchanged.
  if (rule?.diamondColours) {
    const multiplier = prismMultiplier(params.diamondColour, params.diamondIntensity);
    if (natural) throw new Error('Prism designs are lab-grown only.');
    if (!rule.diamondColours.includes(params.diamondColour || 'pink')) throw new Error('Invalid diamond colour.');
    const prismDiamonds=params.diamonds.filter(d=>Number(d.carat)>0);
    if (prismDiamonds.length !== 1 || !rule.diamondCarats.includes(prismDiamonds[0].carat) || Number(prismDiamonds[0].qty) !== rule.stoneCount) throw new Error('Invalid Prism diamond configuration.');
    diamondPrice = Math.round(diamondPrice * multiplier * 100) / 100;
    entries.forEach(entry => { entry.price = Math.round(entry.price * multiplier * 100) / 100; entry.total = Math.round(entry.total * multiplier * 100) / 100; });
  }
  // These three-ring stacking sets cost three complete finished pieces.
  // Server-owned: request fields cannot override the set multiplier.
  const stackingSetMultiplier = ['ow_s_promise', 'fb_s_unbreakable_hearts', 'fb_s_bound_by_destiny'].includes(prod.id) ? 3 : 1;
  const subtotal =
    (jewelleryPrice + diamondPrice + designFeeAmt) * stackingSetMultiplier;


  const profitAmount =
    subtotal * (profitPct / 100);


  const unitTotal =
    subtotal +
    profitAmount;


  const grandTotal =
    unitTotal * qty;


  const discountAmount =
    grandTotal * (discountPct / 100);


  const finalTotal =
    grandTotal -
    discountAmount;


  return {

    priceOnRequest: false,

    prod: { ...prod, metal },

    collection: collection,

    tierKey: tierKey,

    packageKey: packageKey,

    packageName:
      TIERS[packageKey]
        ? TIERS[packageKey].label
        : packageKey,

    metal: metal,

    karat: Number(karat),

    purity: Number(purity),

    metalKey: metalKey,

    designComplexityFee:
      designComplexityFee,

    jewelleryPrice:
      jewelleryPrice,

    ringPrice:
      jewelleryPrice,

    entries: entries,

    diamondPrice:
      diamondPrice,

    hasUnpricedDiamond:
      hasUnpricedDiamond,

    qty: qty,

    profitPct:
      profitPct,

    designFee:
      designFeeAmt,

    discount:
      discountPct,

    subtotal:
      subtotal,

    profitAmount:
      profitAmount,

    stackingSetMultiplier,

    unitTotal:
      unitTotal,

    grandTotal:
      grandTotal,

    discountAmount:
      discountAmount,

    finalTotal:
      finalTotal
  };
}


/* =========================================================
   FORMAT PRICE
========================================================= */

function formatGBP(value) {

  return (
    '£' +
    Math.round(Number(value) || 0)
      .toLocaleString(
        undefined,
        {
          minimumFractionDigits: 0,
          maximumFractionDigits: 0
        }
      )
  );
}


/* =========================================================
   EXPORTS
========================================================= */

module.exports = {

  BASE,

  DIAMOND_CARATS,

  DIAMOND_PRICES,

  PRICING_PACKAGE_MATRIX,

  TIERS,

  TIER_TO_PACKAGE,

  TYPE_LABELS,

  NON_CALCULATED_TYPES,

  COLLECTION_TIERS,

  PRODUCTS_BY_COLLECTION,

  DIAMOND_SECTION_NAMES,

  getCollectionName,

  getProductInherentTier,

  getProductsForCollection,

  isNonCalculatedType,

  getPackageFromWeight,

  getMetalPricePerGram,

  computePricing,

  formatGBP
};
