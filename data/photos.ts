export interface Photo {
  id: string;
  src: string;
  title: string;
  location: string;
  date?: string;
  category: "PEOPLE" | "PLACES" | "EVENTS" | "STREET";
  camera?: string;
  lens?: string;
  aperture?: string;
  shutterSpeed?: string;
  iso?: string;
  width: number;
  height: number;
}

export const photoCategories = ["ALL", "PEOPLE", "PLACES", "EVENTS", "STREET"] as const;

export const photos: Photo[] = [
  {
    "id": "people-batik-smile",
    "src": "/photos/people-batik-smile.webp",
    "title": "Batik and a smile",
    "location": "",
    "category": "PEOPLE",
    "width": 1200,
    "height": 1800
  },
  {
    "id": "people-bouquet",
    "src": "/photos/people-bouquet.webp",
    "title": "The bouquet",
    "location": "",
    "category": "PEOPLE",
    "width": 1800,
    "height": 1200
  },
  {
    "id": "people-garden-steps",
    "src": "/photos/people-garden-steps.webp",
    "title": "By the garden steps",
    "location": "",
    "category": "PEOPLE",
    "width": 1616,
    "height": 1080
  },
  {
    "id": "people-garden-path",
    "src": "/photos/people-garden-path.webp",
    "title": "On the garden path",
    "location": "",
    "category": "PEOPLE",
    "width": 1080,
    "height": 1616
  },
  {
    "id": "devday-exchange-group",
    "src": "/photos/devday-exchange-group.webp",
    "title": "DevDay Exchange: the group photo",
    "location": "",
    "category": "EVENTS",
    "width": 1800,
    "height": 1200
  },
  {
    "id": "devday-exchange-question",
    "src": "/photos/devday-exchange-question.webp",
    "title": "DevDay Exchange: a question from the floor",
    "location": "",
    "category": "EVENTS",
    "width": 1200,
    "height": 1800
  },
  {
    "id": "devday-exchange-talk",
    "src": "/photos/devday-exchange-talk.webp",
    "title": "DevDay Exchange: the talk",
    "location": "",
    "category": "EVENTS",
    "width": 1800,
    "height": 1200
  },
  {
    "id": "devday-exchange-screen",
    "src": "/photos/devday-exchange-screen.webp",
    "title": "DevDay Exchange: the keynote recap",
    "location": "",
    "category": "EVENTS",
    "width": 1800,
    "height": 1200
  },
  {
    "id": "street-fruit-stall",
    "src": "/photos/street-fruit-stall.webp",
    "title": "The corner fruit stall",
    "location": "",
    "category": "STREET",
    "width": 1280,
    "height": 853
  },
  {
    "id": "street-lanterns",
    "src": "/photos/street-lanterns.webp",
    "title": "Lanterns over a closed street",
    "location": "",
    "category": "STREET",
    "width": 1280,
    "height": 853
  },
  {
    "id": "street-yellow-wall",
    "src": "/photos/street-yellow-wall.webp",
    "title": "Yellow wall",
    "location": "",
    "category": "STREET",
    "width": 853,
    "height": 1280
  },
  {
    "id": "street-sticker-pole",
    "src": "/photos/street-sticker-pole.webp",
    "title": "The sticker pole",
    "location": "",
    "category": "STREET",
    "width": 853,
    "height": 1280
  },
  {
    "id": "places-maple-garden",
    "src": "/photos/places-maple-garden.webp",
    "title": "Red maple in spring",
    "location": "Japan",
    "category": "PLACES",
    "width": 1280,
    "height": 855
  },
  {
    "id": "places-cherry-avenue",
    "src": "/photos/places-cherry-avenue.webp",
    "title": "Under the cherry trees",
    "location": "Japan",
    "category": "PLACES",
    "width": 1280,
    "height": 855
  },
  {
    "id": "places-kyoto-dusk",
    "src": "/photos/places-kyoto-dusk.webp",
    "title": "Kyoto at dusk",
    "location": "Kyoto, Japan",
    "category": "PLACES",
    "width": 1280,
    "height": 856
  },
  {
    "id": "places-yasaka-pagoda",
    "src": "/photos/places-yasaka-pagoda.webp",
    "title": "Yasaka Pagoda at sunset",
    "location": "Kyoto, Japan",
    "category": "PLACES",
    "width": 856,
    "height": 1280
  },
  {
    "id": "places-fuji-flowers",
    "src": "/photos/places-fuji-flowers.webp",
    "title": "Fuji above the blue flowers",
    "location": "Mount Fuji, Japan",
    "category": "PLACES",
    "width": 967,
    "height": 1280
  }
];
