window.FAB3D = window.FAB3D || {};

window.FAB3D.CONFIG = {
  TEAM: [
    "Fares Kahri",
    "Eya Benzaied",
    "Islem Ben Bettaieb"
  ],
  GROUP: "3ème · Groupe 2",
  MADE_WITH: "Fares Kahri, Islem Ben Bettaieb and Eya Benzaied",

  // Verified Cover Hero + completely distinct non-overlapping reserve fallback
  COVER_IMG: "https://3dprinting.com/wp-content/uploads/3d-printed-neva-home-local-stone-1.webp",
  COVER_FALLBACK: "https://m.itsnicethat.com/original_images/tecla_house_Mario_Cucinella_Architects_WASP_iago_corazza_architecture_it_gbyFfP5.jpg?class=w1080",

  // Verified Avant-propos Hero + distinct reserve fallback
  INTRO_IMG: "https://www.studiomatrx.org/students/design5/presentation-and-models/photos/hero.jpg",
  INTRO_FALLBACK: "https://www.studiomatrx.org/students/computational-parametric-design/modelling-in-rhino/hero.jpg",

  // 12-strip flexible curved paper geometry & physics constants
  CURVE_STRIPS: 12,
  CURL_POOL_SIZE: 3,
  MAX_STACK_PX: 12,        // Inner flexible paper block thickness
  HARDCOVER_PX: 6,         // Thick 6mm front & back hardcover boards

  SUN_MODES: [
    { label: "☀", title: "Lumière : Soleil d'atelier", power: "1.0", warmth: "1.0", active: true },
    { label: "◐", title: "Lumière : Studio doux", power: "0.52", warmth: "0.45", active: true },
    { label: "○", title: "Lumière : Papier mat", power: "0.14", warmth: "0.2", active: false }
  ]
};
