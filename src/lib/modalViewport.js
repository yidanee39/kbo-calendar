// 창(모달)이 떠 있는 동안 뒤 페이지를 고정하고, 키보드가 가린 만큼 창을 올려요.
// iOS는 키보드가 올라와도 position: fixed 영역을 줄이지 않고, 뒤 페이지가 밀린 채 남기도 해요.

let locks = 0;
let unlock = null;

export function lockPage() {
  if (locks++ === 0) {
    const y = window.scrollY;
    const path = location.pathname;
    const { style } = document.body;
    const before = { position: style.position, top: style.top, left: style.left, right: style.right };
    Object.assign(style, { position: "fixed", top: `${-y}px`, left: "0", right: "0" });
    unlock = () => {
      Object.assign(style, before);
      // 창에서 다른 화면으로 이동했으면 맨 위부터 보여 줘요.
      window.scrollTo(0, location.pathname === path ? y : 0);
    };
  }
  return () => {
    if (--locks === 0) unlock();
  };
}

// shrink가 false면 창 크기는 그대로 두고(입력 칸은 브라우저가 보이게 밀어 줘요),
// 키보드가 내려간 뒤 밀린 화면만 제자리로 돌려요. 긴 기록 창에서 써요.
export function fitToKeyboard(backdrop, shrink = true) {
  const vv = window.visualViewport;
  if (!vv) return () => {};

  const fit = () => {
    if (!shrink || vv.scale > 1.01) return; // 두 손가락으로 확대한 것은 키보드가 아니에요
    const top = Math.max(0, vv.offsetTop);
    const bottom = Math.max(0, backdrop.clientHeight - vv.height - top);
    backdrop.style.setProperty("--hidden-top", `${top}px`);
    backdrop.style.setProperty("--hidden-bottom", `${bottom}px`);
  };
  const onResize = () => {
    if (!shrink) return;
    fit();
    const el = document.activeElement;
    if (backdrop.contains(el) && el.matches("input, textarea")) el.scrollIntoView({ block: "nearest" });
  };
  // 입력이 끝나 키보드가 내려가면, 밀려 있던 화면을 제자리로 돌려요.
  let timer;
  const onFocusOut = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (document.activeElement?.matches("input, textarea")) return;
      window.scrollTo(0, 0);
      fit();
    }, 100);
  };

  fit();
  vv.addEventListener("resize", onResize);
  vv.addEventListener("scroll", fit);
  backdrop.addEventListener("focusout", onFocusOut);
  return () => {
    clearTimeout(timer);
    vv.removeEventListener("resize", onResize);
    vv.removeEventListener("scroll", fit);
    backdrop.removeEventListener("focusout", onFocusOut);
  };
}
