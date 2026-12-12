import { CATEGORIES, CITIES } from "./catalog";
import { sql } from "./db";
import { hashPassword } from "./auth";

const LISTINGS = [
  ["shan-xian-beans", "business", "山線豆行", "Shan Xian Beans", "taichung", "cafes", "臺中範例咖啡店，僅供介面示範。", "Sample Taichung cafe for interface demonstration."],
  ["harbor-bowl", "business", "港邊麵館", "Harbor Bowl", "keelung", "restaurants", "基隆範例麵館。", "Sample Keelung noodle shop."],
  ["south-court-stay", "business", "南院小宿", "South Court Stay", "tainan", "stays", "臺南範例旅宿。", "Sample Tainan stay."],
  ["kaohsiung-market", "business", "鹽埕選物", "Yancheng Goods", "kaohsiung", "retail", "高雄範例零售。", "Sample Kaohsiung shop."],
  ["taipei-clinic", "business", "城中示範診所", "City Demo Clinic", "taipei", "clinics", "臺北範例診所。", "Sample Taipei clinic."],
  ["home-fix-yilan", "service", "蘭陽修繕", "Lanyang Repair", "yilan", "home-repair", "宜蘭範例修繕服務。", "Sample Yilan repair service."],
  ["lesson-hsinchu", "service", "竹塹學堂", "Hsinchu Lessons", "hsinchu-city", "education", "新竹範例教育服務。", "Sample Hsinchu lessons."],
  ["move-taoyuan", "service", "桃園搬家組", "Taoyuan Movers", "taoyuan", "moving", "桃園範例搬家。", "Sample Taoyuan movers."],
  ["tea-gift", "product", "坪林茶禮盒", "Pinglin Tea Gift", "new-taipei", "food-goods", "新北範例食品。", "Sample New Taipei food product."],
  ["island-radio", "product", "島嶼收音機", "Island Radio", "hualien", "electronics", "花蓮範例 3C。", "Sample Hualien electronics."],
  ["penghu-book", "product", "澎湖潮間帶圖鑑", "Penghu Tide Guide", "penghu", "books", "澎湖範例書籍。", "Sample Penghu book."],
  ["kinmen-care", "service", "金門法律諮詢", "Kinmen Counsel", "kinmen", "legal", "金門範例法律服務。", "Sample Kinmen legal service."],
] as const;

export async function ensureCatalog() {
  for (const [slug, nameZh, nameEn] of CITIES) {
    await sql(
      `insert into cities (slug, name_zh, name_en) values ($1, $2, $3)
       on conflict (slug) do nothing`,
      [slug, nameZh, nameEn],
    );
  }
  for (const [slug, kind, nameZh, nameEn] of CATEGORIES) {
    await sql(
      `insert into categories (slug, kind, name_zh, name_en) values ($1, $2, $3, $4)
       on conflict (slug) do nothing`,
      [slug, kind, nameZh, nameEn],
    );
  }
  const schedules = [
    ["entrepreneur", 24],
    ["seo_analyst", 24],
    ["traffic_analyst", 12],
    ["listing_researcher", 24],
    ["content_researcher", 24],
    ["qa_checker", 6],
  ];
  for (const [role, hours] of schedules) {
    await sql(
      `insert into ai_schedules (role, interval_hours, enabled, next_run_at)
       values ($1, $2, true, now()) on conflict (role) do nothing`,
      [role, hours],
    );
  }
}

export async function seedSamplesIfEmpty() {
  await ensureCatalog();
  if (process.env.FORMOSA_SEED_SAMPLES === "0") return;
  if (process.env.DATABASE_URL?.trim() && process.env.FORMOSA_SEED_SAMPLES !== "1") return;
  const existing = await sql<{ n: string }>("select count(*)::text as n from listings");
  if (Number(existing[0]?.n ?? 0) > 0) return;
  const userId = crypto.randomUUID();
  await sql(
    `insert into users (id, email, password_hash, name, role) values ($1, $2, $3, $4, 'reviewer')`,
    [userId, "sample-reviewer@formosa-review.test", hashPassword(crypto.randomUUID()), "範例讀者"],
  );
  for (const row of LISTINGS) {
    const id = crypto.randomUUID();
    await sql(
      `insert into listings
        (id, kind, slug, name_zh, name_en, city_slug, category_slug, summary_zh, summary_en, address, status, is_sample)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'approved', true)`,
      [id, row[1], row[0], row[2], row[3], row[4], row[5], row[6], row[7], "示範地址，非真實店址"],
    );
    const reviewId = crypto.randomUUID();
    const rating = 3 + (row[0].length % 3);
    await sql(
      `insert into reviews (id, listing_id, user_id, rating, title, body, status, is_sample)
       values ($1,$2,$3,$4,$5,$6,'approved', true)`,
      [
        reviewId,
        id,
        userId,
        rating,
        "範例點評",
        "這是系統產生的示範文字，不是顧客的真實經驗。",
      ],
    );
  }
}
