// Favourite attractions, stored on this device (works offline).
import { useEffect, useState } from "react";

const KEY = "yatra-favourites";
const read = (): string[] => {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; }
};

export function useFavourites() {
  const [favs, setFavs] = useState<string[]>([]);
  useEffect(() => {
    setFavs(read());
    const on = () => setFavs(read());
    window.addEventListener("yatra-fav", on);
    return () => window.removeEventListener("yatra-fav", on);
  }, []);
  const toggle = (id: string) => {
    const cur = read();
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    localStorage.setItem(KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("yatra-fav"));
  };
  return { favs, toggle, isFav: (id: string) => favs.includes(id) };
}
