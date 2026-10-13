// Sample destination data. Fees and durations are ESTIMATES, not live data.
export type Category =
  | "historical"
  | "religious"
  | "nature"
  | "adventure"
  | "museum"
  | "shopping"
  | "family";

export const CATEGORIES: { value: Category; label: string }[] = [
  { value: "historical", label: "Historical" },
  { value: "religious", label: "Religious" },
  { value: "nature", label: "Nature" },
  { value: "adventure", label: "Adventure" },
  { value: "museum", label: "Museums" },
  { value: "shopping", label: "Shopping" },
  { value: "family", label: "Family" },
];

export interface Attraction {
  id: string;
  name: string;
  destination: string;
  description: string;
  category: Category;
  hours: number; // estimated visit duration
  fee: number; // estimated entry fee per person, INR
}

export interface Destination {
  name: string;
  state: string;
  tagline: string;
  lat: number;
  lng: number;
}

export const DESTINATIONS: Destination[] = [
  { name: "Jaipur", state: "Rajasthan", tagline: "The Pink City of forts and bazaars", lat: 26.9124, lng: 75.7873 },
  { name: "Delhi", state: "Delhi", tagline: "Centuries of history in one capital", lat: 28.6139, lng: 77.209 },
  { name: "Agra", state: "Uttar Pradesh", tagline: "Home of the Taj Mahal", lat: 27.1767, lng: 78.0081 },
  { name: "Manali", state: "Himachal Pradesh", tagline: "Snow peaks and pine valleys", lat: 32.2432, lng: 77.1892 },
  { name: "Shimla", state: "Himachal Pradesh", tagline: "Colonial charm in the hills", lat: 31.1048, lng: 77.1734 },
  { name: "Varanasi", state: "Uttar Pradesh", tagline: "Ghats, rituals and the Ganga", lat: 25.3176, lng: 82.9739 },
  { name: "Rishikesh", state: "Uttarakhand", tagline: "Yoga capital and river rafting", lat: 30.0869, lng: 78.2676 },
  { name: "Goa", state: "Goa", tagline: "Beaches, forts and Portuguese lanes", lat: 15.4909, lng: 73.8278 },
  { name: "Mumbai", state: "Maharashtra", tagline: "The city that never sleeps", lat: 19.076, lng: 72.8777 },
  { name: "Udaipur", state: "Rajasthan", tagline: "The City of Lakes", lat: 24.5854, lng: 73.7125 },
];

const a = (
  destination: string,
  id: string,
  name: string,
  category: Category,
  hours: number,
  fee: number,
  description: string,
): Attraction => ({ id, name, destination, category, hours, fee, description });

export const ATTRACTIONS: Attraction[] = [
  a("Jaipur", "jai-amber", "Amber Fort", "historical", 3, 100, "Hilltop Rajput fort with mirror palace."),
  a("Jaipur", "jai-hawa", "Hawa Mahal", "historical", 1, 50, "Iconic honeycomb facade of 953 windows."),
  a("Jaipur", "jai-city", "City Palace", "museum", 2, 200, "Royal residence with museums and courtyards."),
  a("Jaipur", "jai-jantar", "Jantar Mantar", "historical", 1, 50, "UNESCO-listed astronomical instruments."),
  a("Jaipur", "jai-johari", "Johari Bazaar", "shopping", 2, 0, "Jewellery, textiles and street food."),
  a("Jaipur", "jai-nahargarh", "Nahargarh Fort", "nature", 2, 50, "Sunset views over the city."),
  a("Delhi", "del-redfort", "Red Fort", "historical", 2, 35, "Mughal fort of red sandstone."),
  a("Delhi", "del-qutub", "Qutub Minar", "historical", 1.5, 35, "73m minaret from the 12th century."),
  a("Delhi", "del-humayun", "Humayun's Tomb", "historical", 1.5, 35, "Garden tomb that inspired the Taj."),
  a("Delhi", "del-lotus", "Lotus Temple", "religious", 1, 0, "Bahá'í house of worship shaped like a lotus."),
  a("Delhi", "del-akshardham", "Akshardham", "religious", 3, 0, "Grand temple complex with exhibitions."),
  a("Delhi", "del-chandni", "Chandni Chowk", "shopping", 2, 0, "Old Delhi's bustling market lanes."),
  a("Delhi", "del-museum", "National Museum", "museum", 2, 20, "Five thousand years of Indian art."),
  a("Agra", "agr-taj", "Taj Mahal", "historical", 3, 50, "Marble mausoleum and wonder of the world."),
  a("Agra", "agr-fort", "Agra Fort", "historical", 2, 50, "Red sandstone Mughal citadel."),
  a("Agra", "agr-mehtab", "Mehtab Bagh", "nature", 1, 25, "Garden with Taj views across the river."),
  a("Agra", "agr-fatehpur", "Fatehpur Sikri", "historical", 3, 50, "Abandoned Mughal capital."),
  a("Agra", "agr-kinari", "Kinari Bazaar", "shopping", 1.5, 0, "Marble inlay crafts and sweets."),
  a("Manali", "man-solang", "Solang Valley", "adventure", 4, 0, "Paragliding, ropeway and snow sports."),
  a("Manali", "man-hadimba", "Hadimba Temple", "religious", 1, 0, "Wooden pagoda temple in cedar forest."),
  a("Manali", "man-rohtang", "Rohtang Pass", "nature", 6, 550, "High mountain pass (permit required)."),
  a("Manali", "man-oldmanali", "Old Manali", "family", 2, 0, "Cafes, lanes and riverside walks."),
  a("Manali", "man-vashisht", "Vashisht Hot Springs", "religious", 1, 0, "Natural sulphur springs and temple."),
  a("Shimla", "shi-mall", "The Ridge & Mall Road", "shopping", 2, 0, "Colonial promenade and shops."),
  a("Shimla", "shi-jakhoo", "Jakhoo Temple", "religious", 1.5, 0, "Hanuman temple at Shimla's highest point."),
  a("Shimla", "shi-kufri", "Kufri", "adventure", 4, 0, "Pony rides, snow and mountain views."),
  a("Shimla", "shi-viceregal", "Viceregal Lodge", "museum", 1.5, 50, "Grand British-era building."),
  a("Shimla", "shi-chadwick", "Chadwick Falls", "nature", 2, 0, "Forest trail to a waterfall."),
  a("Varanasi", "var-dashashwamedh", "Dashashwamedh Ghat Aarti", "religious", 2, 0, "Evening Ganga Aarti ceremony."),
  a("Varanasi", "var-kashi", "Kashi Vishwanath Temple", "religious", 1.5, 0, "One of the holiest Shiva temples."),
  a("Varanasi", "var-boat", "Sunrise Boat Ride", "nature", 1.5, 300, "Glide past the ghats at dawn."),
  a("Varanasi", "var-sarnath", "Sarnath", "historical", 3, 25, "Where Buddha gave his first sermon."),
  a("Varanasi", "var-bhu", "BHU & Bharat Kala Bhavan", "museum", 2, 20, "University campus and art museum."),
  a("Rishikesh", "ris-rafting", "River Rafting", "adventure", 3, 1000, "Rapids on the Ganga."),
  a("Rishikesh", "ris-lakshman", "Lakshman Jhula", "historical", 1, 0, "Iconic suspension bridge."),
  a("Rishikesh", "ris-triveni", "Triveni Ghat Aarti", "religious", 1.5, 0, "Evening riverside prayers."),
  a("Rishikesh", "ris-beatles", "Beatles Ashram", "museum", 1.5, 150, "Graffiti-covered abandoned ashram."),
  a("Rishikesh", "ris-neer", "Neer Garh Waterfall", "nature", 2, 30, "Short hike to tiered falls."),
  a("Goa", "goa-baga", "Baga Beach", "family", 3, 0, "Lively beach with water sports."),
  a("Goa", "goa-aguada", "Fort Aguada", "historical", 1.5, 0, "17th-century Portuguese fort."),
  a("Goa", "goa-basilica", "Basilica of Bom Jesus", "religious", 1, 0, "UNESCO baroque church."),
  a("Goa", "goa-dudhsagar", "Dudhsagar Falls", "nature", 5, 400, "Four-tiered waterfall (seasonal)."),
  a("Goa", "goa-anjuna", "Anjuna Flea Market", "shopping", 2, 0, "Wednesday market of crafts and clothes."),
  a("Goa", "goa-scuba", "Grande Island Snorkelling", "adventure", 5, 1500, "Boat trip with snorkelling."),
  a("Mumbai", "mum-gateway", "Gateway of India", "historical", 1, 0, "Waterfront arch from 1924."),
  a("Mumbai", "mum-elephanta", "Elephanta Caves", "historical", 4, 40, "Rock-cut cave temples by ferry."),
  a("Mumbai", "mum-marine", "Marine Drive", "nature", 1.5, 0, "Seafront promenade at sunset."),
  a("Mumbai", "mum-csmvs", "CSMVS Museum", "museum", 2, 100, "Art and history museum."),
  a("Mumbai", "mum-colaba", "Colaba Causeway", "shopping", 2, 0, "Street shopping and cafes."),
  a("Mumbai", "mum-siddhivinayak", "Siddhivinayak Temple", "religious", 1, 0, "Famous Ganesh temple."),
  a("Udaipur", "udi-citypalace", "City Palace", "museum", 2.5, 300, "Lakeside palace complex."),
  a("Udaipur", "udi-pichola", "Lake Pichola Boat Ride", "nature", 1, 400, "Boat ride to Jag Mandir."),
  a("Udaipur", "udi-jagdish", "Jagdish Temple", "religious", 1, 0, "Carved Indo-Aryan temple."),
  a("Udaipur", "udi-sajjangarh", "Sajjangarh Monsoon Palace", "historical", 1.5, 100, "Hilltop palace with sunset views."),
  a("Udaipur", "udi-bagore", "Bagore Ki Haveli Show", "family", 1.5, 150, "Evening folk dance performance."),
  a("Udaipur", "udi-hathipol", "Hathi Pol Bazaar", "shopping", 1.5, 0, "Miniature paintings and crafts."),
];

export const attractionsFor = (destination: string) =>
  ATTRACTIONS.filter((x) => x.destination === destination);

export const attractionById = (id: string) => ATTRACTIONS.find((x) => x.id === id);
