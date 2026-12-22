import { useEffect, useState } from "react";
import { imageFile } from "../lib/shareImage.js";

// 아이폰은 [이미지 저장]이 사진 앱이 아니라 파일 앱에 저장돼서 길게 누르는 방법을 알려 줘요.
// (아이패드는 맥이라고 알려 줘서 터치 지원도 함께 봐요)
const IS_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

// 이미지 미리 보기와 [이미지 저장], [카톡·인스타로 보내기]
// data: 그릴 내용(JSON으로 바꿀 수 있는 값), draw(canvas, data): 그리는 함수(컴포넌트 밖에 있는 함수), name: 파일 이름
export default function ShareImage({ data, draw, name, alt }) {
  const [image, setImage] = useState(null); // { url, file }
  const [error, setError] = useState("");
  const key = JSON.stringify(data);

  // 내용이 바뀔 때마다 이미지를 새로 만들어 둬요. 미리 있어야 버튼을 눌렀을 때 바로 공유 창을 열 수 있어요.
  useEffect(() => {
    let alive = true;
    const timer = setTimeout(() => {
      imageFile((canvas) => draw(canvas, JSON.parse(key)), name)
        .then((file) => {
          if (!alive) return;
          setImage({ url: URL.createObjectURL(file), file });
          setError("");
        })
        .catch((err) => alive && setError(err.message));
    }, 150);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [key, draw, name]);
  useEffect(() => () => image && URL.revokeObjectURL(image.url), [image]);

  const canShare = !!image && !!navigator.canShare?.({ files: [image.file] });
  const share = async () => {
    try {
      await navigator.share({ files: [image.file] });
    } catch (err) {
      if (err.name !== "AbortError") setError("공유 창을 열지 못했어요. 이미지를 저장해서 보내 주세요."); // 사용자가 닫은 건 오류가 아니에요
    }
  };

  return (
    <div className="share-image">
      <div className="share-card">{image && <img src={image.url} alt={alt} />}</div>
      {error && <p className="form-error">{error}</p>}
      <a className={`btn primary share-save${image ? "" : " off"}`} href={image?.url} download={image?.file.name}>
        이미지 저장
      </a>
      {IS_IOS && <p className="modal-hint share-hint">사진 앱에 넣으려면 이미지를 길게 눌러 저장하세요.</p>}
      {canShare && (
        <button type="button" className="link-btn share-send" onClick={share}>카톡·인스타로 보내기</button>
      )}
    </div>
  );
}
