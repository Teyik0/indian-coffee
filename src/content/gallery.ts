export interface GalleryImage {
  alt: string;
  height: number;
  src: string;
  width: number;
}

const photo = (path: string, alt: string, height: number): GalleryImage => ({
  alt,
  height,
  src: `/public/${path}.webp`,
  width: 400,
});

/** Photos of the repository, until Rechop serves a gallery per store. */
export const gallery: GalleryImage[] = [
  photo("gallery-1", "Salle du restaurant et son comptoir", 271),
  photo("gallery/main-courses/1", "Biryani au poulet", 267),
  photo("gallery/specialties/2", "Butter chicken et riz basmati", 280),
  photo("gallery/starters/6", "Assortiment de grillades tandoori", 268),
  photo("gallery/vegetarian/1", "Thali végétarien", 267),
  photo("gallery/specialties/1", "Chicken 65", 302),
  photo("gallery/main-courses/6", "Kottu roti", 267),
  photo("gallery-2", "Salle du restaurant et ses tables", 290),
  photo("gallery/starters/5", "Gambas tandoori", 268),
  photo("gallery/starters/2", "Agneau tikka grillé", 329),
  photo("gallery/starters/8", "Poulet tikka et citron", 274),
  photo("gallery/starters/7", "Poulet tandoori et ses oignons", 533),
  photo("gallery/starters/10", "Rolls et thé masala", 549),
  photo("gallery/starters/1", "Assiette de samossas", 238),
  photo("gallery-3", "Four traditionnel en terre cuite", 500),
  photo("gallery/starters/3", "Badji aux aubergines", 381),
  photo("gallery/starters/4", "Badji aux oignons", 391),
  photo("gallery/starters/11", "Salade de poulet et ses sauces", 290),
  photo("gallery/starters/9", "Raïta au concombre", 225),
  photo("gallery/main-courses/2", "Curry aux herbes fraîches", 267),
  photo("gallery/main-courses/3", "Curry aux épinards et riz", 269),
  photo("gallery/main-courses/5", "Riz sauté aux noix de cajou", 255),
  photo("gallery/main-courses/7", "Curry au lait de coco et riz", 210),
  photo("gallery/main-courses/8", "Curry doux et riz basmati", 333),
  photo("gallery/main-courses/9", "Poulet grillé sur plaque", 249),
  photo("gallery/main-courses/10", "Curry d’agneau", 286),
  photo("gallery/main-courses/4", "Plat du jour servi à table", 352),
  photo("gallery/specialties/3", "Gambas et riz épicé", 334),
  photo("gallery/dessert/6", "Deux faloodas à la rose", 300),
  photo("gallery/dessert/7", "Gulab jamun", 400),
  photo("gallery/dessert/8", "Kessari, gâteau de semoule", 400),
  photo("gallery/dessert/4", "Coupe glacée à la mangue", 520),
  photo("gallery/dessert/5", "Salade de fruits frais", 546),
  photo("gallery/dessert/2", "Crêpe au chocolat", 356),
  photo("gallery/dessert/3", "Dessert glacé et chocolat", 312),
];
