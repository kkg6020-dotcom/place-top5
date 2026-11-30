
<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>내 가게 네이버 플레이스 TOP 5 확인</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; font-family: -apple-system, "Malgun Gothic", "Apple SD Gothic Neo", sans-serif; background: #f5f6f8; color: #1d1d1f; }
  main { max-width: 520px; margin: 0 auto; padding: 32px 20px 48px; }
  h1 { font-size: 24px; line-height: 1.35; margin: 0 0 8px; }
  .sub { color: #666; font-size: 15px; margin: 0 0 24px; }
  form { background: #fff; border-radius: 16px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,.06); }
  label { display: block; font-size: 14px; font-weight: 600; margin: 0 0 6px; }
  input { width: 100%; font-size: 16px; padding: 12px 14px; border: 1px solid #d6d8dc; border-radius: 10px; margin: 0 0 16px; }
  input:focus { outline: 2px solid #03c75a; border-color: transparent; }
  button { width: 100%; font-size: 16px; font-weight: 700; padding: 14px; border: 0; border-radius: 10px; background: #03c75a; color: #fff; cursor: pointer; }
  button:disabled { opacity: .6; cursor: default; }
  #result { margin-top: 20px; }
  .card { background: #fff; border-radius: 16px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,.06); margin-bottom: 16px; }
  .verdict { font-size: 18px; font-weight: 700; margin: 0 0 4px; }
  .verdict.in { color: #03a94d; }
  .verdict.out { color: #e5484d; }
  .muted { color: #777; font-size: 14px; margin: 0; }
  ol { list-style: none; margin: 0; padding: 0; }
  li { display: flex; gap: 12px; padding: 12px 0; border-top: 1px solid #eee; }
  li:first-child { border-top: 0; }
  li.mine { background: #effaf3; margin: 0 -12px; padding: 12px; border-radius: 10px; }
  .badge { flex: none; width: 26px; height: 26px; border-radius: 50%; background: #eef0f3; font-size: 13px; font-weight: 700; display: grid; place-items: center; }
  .name { font-weight: 600; }
  .meta { color: #777; font-size: 13px; margin-top: 2px; }
  .cta { display: block; text-align: center; text-decoration: none; background: #fee500; color: #191919; font-weight: 700; padding: 14px; border-radius: 10px; margin-top: 12px; }
  .notice { color: #888; font-size: 12px; line-height: 1.6; margin-top: 20px; }
  .error { color: #e5484d; }
</style>
</head>
<body>
<main>
  <h1>우리 가게, 네이버 플레이스<br>TOP 5에 나오고 있을까요?</h1>
  <p class="sub">손님이 검색하는 키워드와 가게 이름만 넣으면 바로 확인해 드려요.</p>

  <form id="form">
    <label for="keyword">검색 키워드</label>
    <input id="keyword" maxlength="30" placeholder="예: 부천역술집" required>
    <label for="store">내 가게 이름</label>
    <input id="store" maxlength="40" placeholder="예: 서당의달" required>
    <button id="btn" type="submit">무료로 확인하기</button>
  </form>

  <div id="result"></div>

  <p class="notice">네이버 검색 API 데이터 기준의 참고 결과이며, 검색 위치와 시점에 따라 실제 네이버 화면과 다를 수 있습니다. 광고 노출은 포함되지 않습니다.</p>
</main>

<script>
  // 카카오톡 채널 주소가 정해지면 아래 따옴표 안을 바꾸세요
  const KAKAO_URL = "https://pf.kakao.com/";

  const norm = (s) => s.replace(/\s+/g, "").toLowerCase();
  const $ = (id) => document.getElementById(id);

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }

  function render(keyword, store, items) {
    const target = norm(store);
    const mineIdx = items.findIndex((it) => {
      const n = norm(it.name);
      return n.includes(target) || target.includes(n);
    });

    const out = $("result");
    out.replaceChildren();

    const summary = el("div", "card");
    if (mineIdx >= 0) {
      summary.append(el("p", "verdict in", "TOP 5 노출 중이에요"));
      summary.append(el("p", "muted", `'${keyword}' 검색 시 상위권에 보이고 있어요. 이 자리를 지키려면 꾸준한 관리가 필요해요.`));
    } else {
      summary.append(el("p", "verdict out", "TOP 5 밖이에요"));
      summary.append(el("p", "muted", `'${keyword}' 검색 상위 5곳에 '${store}'이(가) 보이지 않아요. 기본 정보 세팅만으로도 달라질 수 있어요.`));
    }
    const cta = el("a", "cta", "카카오톡으로 무료 상담 받기");
    cta.href = KAKAO_URL;
    cta.target = "_blank";
    cta.rel = "noopener";
    summary.append(cta);
    out.append(summary);

    const list = el("div", "card");
    list.append(el("p", "muted", `'${keyword}' 상위 5곳`));
    const ol = el("ol");
    if (!items.length) ol.append(el("li", "", "검색 결과가 없어요. 키워드를 바꿔 보세요."));
    items.forEach((it, i) => {
      const li = el("li", i === mineIdx ? "mine" : "");
      li.append(el("span", "badge", String(i + 1)));
      const box = el("div");
      box.append(el("div", "name", it.name));
      box.append(el("div", "meta", [it.category, it.address].filter(Boolean).join(" · ")));
      li.append(box);
      ol.append(li);
    });
    list.append(ol);
    out.append(list);
  }

  $("form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const keyword = $("keyword").value.trim();
    const store = $("store").value.trim();
    const btn = $("btn");
    btn.disabled = true;
    btn.textContent = "확인 중...";
    try {
      const r = await fetch(`/api/search?keyword=${encodeURIComponent(keyword)}`);
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || "조회에 실패했습니다.");
      render(keyword, store, data.items);
    } catch (err) {
      $("result").replaceChildren(el("div", "card error", err.message));
    } finally {
      btn.disabled = false;
      btn.textContent = "무료로 확인하기";
    }
  });
</script>
</body>
</html>
