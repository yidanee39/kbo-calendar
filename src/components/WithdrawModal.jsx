import { useState } from "react";
import Modal from "./Modal.jsx";
import { deleteMyAccount, errorMessage } from "../lib/api.js";
import { signOut } from "../lib/auth.js";
import { BASE, navigate } from "../lib/router.jsx";
import { clearMemberData } from "../lib/storage.js";

// 회원 탈퇴 확인. 되돌릴 수 없어서 무엇이 지워지는지 먼저 보여 줘요.
export default function WithdrawModal({ recordCount, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const withdraw = async () => {
    setBusy(true);
    setError("");
    let unlinked = false;
    try {
      unlinked = await deleteMyAccount();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
      return;
    }
    // 그룹 화면을 먼저 떠나야 그룹 사본이 다시 저장되지 않아요.
    navigate(BASE, { replace: true });
    clearMemberData();
    await signOut({ local: true });
    onClose();
    alert(
      unlinked
        ? "탈퇴했어요. 카카오와의 연결도 끊었어요.\n그동안 이용해 주셔서 고마워요."
        : "탈퇴했어요. 그동안 이용해 주셔서 고마워요.\n\n카카오와의 연결은 끊지 못했어요. 카카오계정의 ‘연결된 서비스 관리’에서 직접 끊어 주세요."
    );
  };

  return (
    <Modal
      title="회원 탈퇴"
      onClose={busy ? undefined : onClose}
      actions={
        <>
          {error && <p className="form-error">{error}</p>}
          <button className="btn ghost" onClick={onClose} disabled={busy}>취소</button>
          <button className="btn danger-fill" onClick={withdraw} disabled={busy}>{busy ? "탈퇴하는 중…" : "탈퇴하기"}</button>
        </>
      }
    >
      <p className="modal-text">탈퇴하면 아래 내용이 바로 사라지고 <b>되돌릴 수 없어요.</b></p>
      <ul className="withdraw-list">
        <li>경기기록{recordCount > 0 && <b> {recordCount}개</b>}</li>
        <li>계정과 이 기기에 저장한 구단과 보기 설정</li>
        <li>그룹 가입 정보와 직관 참여 신청</li>
        <li>카카오와의 연결</li>
      </ul>
      <p className="modal-hint">
        내가 그룹장인 그룹은 등급이 가장 높은 멤버에게 넘어가요. 다른 멤버가 없으면 그룹도 지워져요.
      </p>
    </Modal>
  );
}
