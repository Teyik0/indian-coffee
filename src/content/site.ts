/** The videos are on R2: Cloudflare's terms refuse them through its cache. A new file gets a new name, browsers keep them a year. */
const VIDEOS = "https://media.rechop.app/indian-coffee";

/** What Rechop does not hold: the texts of the site and its links. */
export const site = {
  /** Shown while the seller of the store has no phone or email in Rechop. */
  email: "indiancoffee77@gmail.com",
  facebookUrl: "https://www.facebook.com/profile.php?id=100083047666745",
  hero: {
    accent: "à Savigny-le-Temple.",
    eyebrow: "Spécialités indiennes & sri-lankaises",
    intro:
      "Cheese naan fait maison, butter chicken, biryani, tikka masala et naandwichs : les recettes du Sud de l’Inde et du Sri Lanka, sur place ou à emporter.",
    lead: "Restaurant indien",
    video: `${VIDEOS}/bol-b9aa2981.mp4`,
  },
  instagramUrl: "https://www.instagram.com/indiancoffee77/",
  mapUrl:
    "https://www.google.com/maps/search/?api=1&query=Indian+Coffee+Savigny-le-Temple",
  name: "Indian Coffee",
  /** The company was created on 11 January 2022 (Sirene, SIREN 912 452 224). */
  openedIn: 2022,
  phone: "+33 (0)1 60 63 54 97",
  /** Shown on the home page while the Rechop collection `signatures` is empty. */
  signatures: ["butter-chicken", "biryani", "mixte-tandoori-pour-2-personnes"],
  story: {
    body: "Indian Coffee est né de passionnés de cuisine indienne, qui voulaient faire découvrir aux Savigniens le vrai goût du Sud de l’Inde et du Sri Lanka : épices torréfiées, sauces mijotées, naans cuits à la commande, à partager en famille ou entre amis.",
    title: "Le vrai goût de l’Inde du Sud, à Savigny-le-Temple",
  },
  tagline:
    "Restaurant indien et sri-lankais à Savigny-le-Temple : plats faits maison, sur place ou à emporter.",
  url: "https://indiancoffee.fr",
} as const;

/** A gesture of the kitchen, cut from the videos of the restaurant's Instagram. */
export interface Gesture {
  /** The glow around the circle, from 0 to 1. */
  heat: number;
  /** The name of the first image of its video in `public/videos`. */
  name: string;
  text: string;
  /** The Instagram post the video comes from. */
  url: string;
  verb: string;
  video: string;
}

/** Without their sound: music added in Instagram is licensed only there. */
export const gestures = [
  {
    heat: 0.12,
    name: "petrir",
    text: "La pâte des naans, façonnée à la main, commande après commande.",
    url: "https://www.instagram.com/reel/Dg-35UVieAH/",
    verb: "Pétrir",
    video: `${VIDEOS}/petrir-870da88b.mp4`,
  },
  {
    heat: 1,
    name: "cuire",
    text: "Collé à la paroi du tandoor, le naan gonfle et dore en quelques instants.",
    url: "https://www.instagram.com/reel/Dg-35UVieAH/",
    verb: "Cuire",
    video: `${VIDEOS}/cuire-7d266732.mp4`,
  },
  {
    heat: 0.55,
    name: "mijoter",
    text: "Beurre, tomate, crème : la sauce du butter chicken prend son temps.",
    url: "https://www.instagram.com/reel/Df2vgk5zgbV/",
    verb: "Mijoter",
    video: `${VIDEOS}/mijoter-c4232444.mp4`,
  },
  {
    heat: 0.28,
    name: "croquer",
    text: "Le naan se referme sur le poulet : c’est un naandwich.",
    url: "https://www.instagram.com/reel/DfSzpmhMDPZ/",
    verb: "Croquer",
    video: `${VIDEOS}/croquer-b317ed07.mp4`,
  },
] as const satisfies readonly Gesture[];
