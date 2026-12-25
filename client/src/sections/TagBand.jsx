import { useT } from '../i18n.jsx';

export default function TagBand() {
  const t = useT();
  return (
    <section className="tagband-wrap" style={{maxWidth: "1280px", margin: "0 auto", padding: "16px 36px 0"}}>
      <div className="tagband s-padding" style={{background: "#F6DF4A", borderRadius: "24px", padding: "40px 48px", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "20px 48px"}}>
        <h2 style={{margin: "0", flex: "1 1 600px", fontSize: "clamp(28px,3.1vw,40px)", lineHeight: "1.1", textTransform: "uppercase", letterSpacing: "-.01em", color: "#1C1C1A"}}>
          <span className="tb-l">
            {t("Your tax work. ")}
            <span className="tb-b">
              {t("Our life’s work.")}
            </span>
          </span>
          <span className="tb-l">
            {t("All in one place.")}
          </span>
        </h2>
        <p style={{margin: "0", flex: "0 1 340px", fontSize: "16px", lineHeight: "1.6", color: "#3F3C3A"}}>
          {t("UAE tax rules keep changing. We turn them into clear, on-time compliance for your business.")}
        </p>
      </div>
    </section>
  );
}
