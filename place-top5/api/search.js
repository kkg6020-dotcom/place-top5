// 키를 서버에만 두고 NAVER API HUB 지역검색을 대신 호출해 상위 5개를 돌려주는 Vercel 함수
const API = "https://naverapihub.apigw.ntruss.com/search/v1/local";

const clean = (s = "") =>
  s.replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'");

module.exports = async (req, res) => {
  const keyword = String(req.query.keyword || "").trim();
  if (!keyword || keyword.length > 30) {
    return res.status(400).json({ error: "키워드를 1~30자로 입력하세요." });
  }
  const url = `${API}?query=${encodeURIComponent(keyword)}&display=5&start=1&sort=random&format=json`;
  try {
    const r = await fetch(url, {
      headers: {
        "X-NCP-APIGW-API-KEY-ID": process.env.NAVER_CLIENT_ID,
        "X-NCP-APIGW-API-KEY": process.env.NAVER_CLIENT_SECRET,
      },
    });
    if (!r.ok) {
      console.error("naver api", r.status, await r.text());
      return res.status(502).json({ error: "조회에 실패했습니다. 잠시 후 다시 시도하세요." });
    }
    const data = await r.json();
    const items = (data.items || []).map((it) => ({
      name: clean(it.title),
      category: clean(it.category),
      address: it.roadAddress || it.address || "",
    }));
    // 같은 키워드는 1시간 동안 Vercel 캐시로 응답해 API 호출량을 줄인다
    res.setHeader("Cache-Control", "s-maxage=3600, stale-while-revalidate=600");
    return res.status(200).json({ keyword, items });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "일시적인 오류입니다. 잠시 후 다시 시도하세요." });
  }
};
