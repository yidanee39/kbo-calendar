// 터치 기기에서 창(모달)을 화면에 고정하지 않고 보통 페이지 내용으로 띄워요.
// iOS는 키보드가 내려간 뒤 position: fixed로 고정한 것의 보이는 위치와 눌리는 위치가 어긋날 수 있어요.
// 대신 누를 일이 없는 뒤 페이지(#root)를 고정하고, 창이 길면 페이지 자체가 스크롤돼요. 모양은 styles.css의 .sheet-open.
let count = 0;
let restore = null;

export function openSheet() {
  if (!window.matchMedia("(hover: none) and (pointer: coarse)").matches) return () => {};
  if (count++ === 0) {
    const root = document.getElementById("root");
    const html = document.documentElement;
    const y = window.scrollY;
    const path = location.pathname;
    html.classList.add("sheet-open");
    root.scrollTop = y; // 뒤 페이지는 보던 자리 그대로 보이게
    window.scrollTo(0, 0);
    restore = () => {
      html.classList.remove("sheet-open");
      // 창에서 다른 화면으로 이동했으면 맨 위부터 보여 줘요.
      window.scrollTo(0, location.pathname === path ? y : 0);
    };
  }
  return () => {
    if (--count === 0) restore();
  };
}
