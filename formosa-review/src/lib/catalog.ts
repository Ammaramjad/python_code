export const CITIES = [
  ["taipei", "臺北市", "Taipei City"],
  ["new-taipei", "新北市", "New Taipei City"],
  ["taoyuan", "桃園市", "Taoyuan City"],
  ["taichung", "臺中市", "Taichung City"],
  ["tainan", "臺南市", "Tainan City"],
  ["kaohsiung", "高雄市", "Kaohsiung City"],
  ["keelung", "基隆市", "Keelung City"],
  ["hsinchu-city", "新竹市", "Hsinchu City"],
  ["chiayi-city", "嘉義市", "Chiayi City"],
  ["hsinchu-county", "新竹縣", "Hsinchu County"],
  ["miaoli", "苗栗縣", "Miaoli County"],
  ["changhua", "彰化縣", "Changhua County"],
  ["nantou", "南投縣", "Nantou County"],
  ["yunlin", "雲林縣", "Yunlin County"],
  ["chiayi-county", "嘉義縣", "Chiayi County"],
  ["pingtung", "屏東縣", "Pingtung County"],
  ["yilan", "宜蘭縣", "Yilan County"],
  ["hualien", "花蓮縣", "Hualien County"],
  ["taitung", "臺東縣", "Taitung County"],
  ["penghu", "澎湖縣", "Penghu County"],
  ["kinmen", "金門縣", "Kinmen County"],
  ["lienchiang", "連江縣", "Lienchiang County"],
] as const;

export const CATEGORIES = [
  ["restaurants", "business", "餐廳", "Restaurants"],
  ["cafes", "business", "咖啡", "Cafes"],
  ["stays", "business", "住宿", "Stays"],
  ["retail", "business", "零售", "Retail"],
  ["clinics", "business", "診所", "Clinics"],
  ["home-repair", "service", "居家修繕", "Home repair"],
  ["beauty", "service", "美容", "Beauty"],
  ["education", "service", "教育", "Education"],
  ["legal", "service", "法律", "Legal"],
  ["moving", "service", "搬家", "Moving"],
  ["food-goods", "product", "食品", "Food goods"],
  ["electronics", "product", "3C 產品", "Electronics"],
  ["appliances", "product", "家電", "Appliances"],
  ["beauty-goods", "product", "美妝", "Beauty goods"],
  ["books", "product", "書籍", "Books"],
] as const;

export type Kind = "business" | "service" | "product";
export type Locale = "zh" | "en";

export const KINDS: Kind[] = ["business", "service", "product"];

export function cityName(slug: string, locale: Locale) {
  const row = CITIES.find((c) => c[0] === slug);
  if (!row) return slug;
  return locale === "zh" ? row[1] : row[2];
}

export function categoryName(slug: string, locale: Locale) {
  const row = CATEGORIES.find((c) => c[0] === slug);
  if (!row) return slug;
  return locale === "zh" ? row[2] : row[3];
}
