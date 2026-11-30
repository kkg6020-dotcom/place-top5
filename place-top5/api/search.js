// 키를 서버에만 두고 NAVER API HUB 지역검색(상위 5개)과 검색광고 API(월간 검색량)를 대신 호출하는 Vercel 함수
const crypto = require("crypto");

const LOCAL_API = "https://naverapihub.apigw.ntruss.com/search/v1/local";
// [Decision: 2026-11-30] 검색광고 API 주소가 자료마다 달라 두 곳을 순서대로 시도
const SEARCHAD_BASES = ["https://api.searchad.naver.com", "https://api.naver.com"];

const clean = (s = "") =>
  s.replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'");

// "< 10"처럼 문자열로 오는 값은 10 미만으로 보고 숫자로 바꾼다
const toCount = (v) => (typeof v === "number" ? v : 0);

async function fetchTop5(keyword) {
  const url = `${LOCAL_API}?query=${encodeURIComponent(keyword)}&display=5&start=1&sort=random&format=json`;
  const r = await fetch(url, {
    headers: {
      "X-NCP-APIGW-API-KEY-ID": process.env.NAVER_CLIENT_ID,
      "X-NCP-APIGW-API-KEY": process.env.NAVER_CLIENT_SECRET,
    },
  });
  if (!r.ok) throw new Error(`local api ${r.status} ${await r.text()}`);
  const data = await r.json();
  return (data.items || []).map((it) => ({
    name: clean(it.title),
    category: clean(it.category),
    address: it.roadAddress || it.address || "",
  }));
}

async function fetchVolume(keyword) {
  const { SEARCHAD_API_KEY, SEARCHAD_SECRET, SEARCHAD_CUSTOMER_ID } = process.env;
  if (!SEARCHAD_API_KEY || !SEARCHAD_SECRET || !SEARCHAD_CUSTOMER_ID) return null;
  const hint = keyword.replace(/\s+/g, "");
  const uri = "/keywordstool";
  for (const base of SEARCHAD_BASES) {
    const ts = String(Date.now());
    const sig = crypto.createHmac("sha256", SEARCHAD_SECRET).update(`${ts}.GET.${uri}`).digest("base64");
    try {
      const r = await fetch(`${base}${uri}?hintKeywords=${encodeURIComponent(hint)}&showDetail=1`, {
        headers: { "X-Timestamp": ts, "X-API-KEY": SEARCHAD_API_KEY, "X-Customer": SEARCHAD_CUSTOMER_ID, "X-Signature": sig },
      });
      if (!r.ok) {
        console.error("searchad", base, r.status, await r.text());
        continue;
      }
      const list = (await r.json()).keywordList || [];
      const hit = list.find((k) => k.relKeyword.toLowerCase() === hint.toLowerCase());
      if (!hit) return null;
      const pc = toCount(hit.monthlyPcQcCnt);
      const mobile = toCount(hit.monthlyMobileQcCnt);
      return { pc, mobile, total: pc + mobile };
    } catch (e) {
      console.error("searchad", base, e.message);
    }
  }
  return null;
}

module.exports = async (req, res) => {
  const keyword = String(req.query.keyword || "").trim();
  if (!keyword || keyword.length > 30) {
    return res.status(400).json({ error: "키워드를 1~30자로 입력하세요." });
  }
  // 검색량 조회가 실패해도 TOP5 결과는 보여준다
  const [top5, volume] = await Promise.allSettled([fetchTop5(keyword), fetchVolume(keyword)]);
  if (top5.status === "rejected") {
    console.error(top5.reason);
    return res.status(502).json({ error: "조회에 실패했습니다. 잠시 후 다시 시도하세요." });
  }
  // 같은 키워드는 1시간 동안 Vercel 캐시로 응답해 API 호출량을 줄인다
  res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=600");
  return res.status(200).json({
    keyword,
    items: top5.value,
    volume: volume.status === "fulfilled" ? volume.value : null,
  });
};
