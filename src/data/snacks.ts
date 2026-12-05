export interface SnackItem {
  id: string;
  name: string;
  price: number;
  imageUrl: string;
  imageAlt: string;
}

export const SNACK_ITEMS: SnackItem[] = [
  {
    id: 'caramel-tub-cola',
    name: 'Caramel Tub + Cola',
    price: 240,
    imageUrl:
      '/assets/aistudio/Minimalist_dark_studio_food_photography_a71b0663_c3150da1.png',
    imageAlt: 'Matte black tub of glazed caramel popcorn paired with iced cola',
  },
  {
    id: 'loaded-jalapeno-nachos',
    name: 'Loaded Jalapeño Nachos',
    price: 190,
    imageUrl:
      '/assets/aistudio/Tortilla_nachos_with_cheese_e9b53e03_0dd58347.png',
    imageAlt: 'Crispy tortilla nachos topped with melted cheese, salsa, and sliced jalapeños',
  },
  {
    id: 'artisan-iced-latte',
    name: 'Artisan Iced Latte',
    price: 160,
    imageUrl:
      '/assets/aistudio/Minimalist_dark_studio_beverage_photography_92d2729f_67edefcf.png',
    imageAlt: 'Fluted glass of artisan iced espresso latte with swirling cream',
  },
  {
    id: 'truffle-parmesan-fries',
    name: 'Truffle Parmesan Fries',
    price: 150,
    imageUrl:
      '/assets/aistudio/Minimalist_dark_studio_food_photography_4b47840c_4aad371d.png',
    imageAlt: 'Black serving cone of crispy truffle parmesan fries with herbs',
  },
];
