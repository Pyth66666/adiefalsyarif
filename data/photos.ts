export interface Photo {
  id: string;
  src: string;
  title: string;
  location: string;
  date?: string;
  category: "PEOPLE" | "PLACES" | "EVENTS" | "STREET" | "TRAVEL";
  camera?: string;
  lens?: string;
  aperture?: string;
  shutterSpeed?: string;
  iso?: string;
  width: number;
  height: number;
}

export const photoCategories = ["ALL", "PEOPLE", "PLACES", "EVENTS", "STREET", "TRAVEL"] as const;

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
  }
];
