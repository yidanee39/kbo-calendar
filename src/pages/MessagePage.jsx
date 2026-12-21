import { BASE, Link } from "../lib/router.jsx";

// "없는 그룹", "준비 중" 같은 안내 화면
export default function MessagePage({ title, children }) {
  return (
    <main>
      <section className="card message">
        <h2>{title}</h2>
        {children && <p>{children}</p>}
        <Link to={BASE} className="btn primary">내 달력으로</Link>
      </section>
    </main>
  );
}
