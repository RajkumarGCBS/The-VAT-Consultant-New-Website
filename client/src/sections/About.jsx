import { useT } from '../i18n.jsx';
import CountUp from '../components/CountUp.jsx';

export default function About() {
  const t = useT();
  return (
    <section id="about" style={{borderTop: "1px solid #ECEAE6"}}>
      <div style={{maxWidth: "1280px", margin: "0 auto", padding: "56px 36px", display: "flex", flexDirection: "column", gap: "40px"}} className="s-padding-56px-36px s-padding">
        <div style={{display: "flex", gap: "32px", alignItems: "flex-end", justifyContent: "space-between", flexWrap: "wrap"}}>
          <h2 style={{margin: "0", flex: "1 1 520px", fontSize: "52px", lineHeight: "1.08", textTransform: "uppercase"}} className="s-flex-1-1-520px">
            {t("Made in UAE.")}
            <br />
            {t("Built for UAE tax.")}
          </h2>
          <p style={{margin: "0", flex: "1 1 260px", maxWidth: "420px", fontSize: "15px", lineHeight: "1.6", color: "#6B6763"}}>
            {t("Based in Dubai, our team works with UAE tax law and the FTA every day, supporting businesses across all seven emirates.")}
          </p>
        </div>
        <div style={{display: "flex", flexWrap: "wrap", gap: "16px"}}>
          <div style={{flex: "2 1 560px", minWidth: "0", background: "#F6DF4A", borderRadius: "24px", padding: "32px 36px 36px", display: "flex", flexDirection: "column", gap: "28px"}} className="s-flex-2-1-560px">
            <div className="statgrid" style={{display: "grid", gridTemplateColumns: "repeat(var(--statcols,2),minmax(0,1fr))", columnGap: "28px"}}>
              <div style={{padding: "26px 8px 26px 0", borderTop: "1.5px solid rgba(28,28,26,.85)", display: "flex", flexDirection: "column", gap: "6px"}}>
                <CountUp style={{fontSize: "clamp(44px,5vw,64px)", fontWeight: "600", lineHeight: "1", letterSpacing: "-0.04em"}}>
                  {t("18K+")}
                </CountUp>
                <span style={{fontSize: "17px", fontWeight: "600"}}>
                  {t("businesses served")}
                </span>
                <span style={{fontSize: "14px", lineHeight: "1.5", color: "#3F3C3A"}}>
                  {t("Startups, SMEs and large groups across the UAE")}
                </span>
              </div>
              <div style={{padding: "26px 8px 26px 0", borderTop: "1.5px solid rgba(28,28,26,.85)", display: "flex", flexDirection: "column", gap: "6px"}}>
                <CountUp style={{fontSize: "clamp(44px,5vw,64px)", fontWeight: "600", lineHeight: "1", letterSpacing: "-0.04em"}}>
                  {t("25K+")}
                </CountUp>
                <span style={{fontSize: "17px", fontWeight: "600"}}>
                  {t("projects completed")}
                </span>
                <span style={{fontSize: "14px", lineHeight: "1.5", color: "#3F3C3A"}}>
                  {t("VAT, Corporate Tax and accounting work delivered")}
                </span>
              </div>
              <div style={{padding: "26px 8px 26px 0", borderTop: "1.5px solid rgba(28,28,26,.85)", display: "flex", flexDirection: "column", gap: "6px"}}>
                <CountUp style={{fontSize: "clamp(44px,5vw,64px)", fontWeight: "600", lineHeight: "1", letterSpacing: "-0.04em"}}>
                  {"19+"}
                </CountUp>
                <span style={{fontSize: "17px", fontWeight: "600"}}>
                  {t("years in UAE tax")}
                </span>
                <span style={{fontSize: "14px", lineHeight: "1.5", color: "#3F3C3A"}}>
                  {t("Advising businesses since long before VAT began in 2018")}
                </span>
              </div>
              <div style={{padding: "26px 8px 26px 0", borderTop: "1.5px solid rgba(28,28,26,.85)", display: "flex", flexDirection: "column", gap: "6px"}}>
                <CountUp style={{fontSize: "clamp(44px,5vw,64px)", fontWeight: "600", lineHeight: "1", letterSpacing: "-0.04em"}}>
                  {"350+"}
                </CountUp>
                <span style={{fontSize: "17px", fontWeight: "600"}}>
                  {t("tax & finance professionals")}
                </span>
                <span style={{fontSize: "14px", lineHeight: "1.5", color: "#3F3C3A"}}>
                  {t("A dedicated expert for every client")}
                </span>
              </div>
            </div>
          </div>
          <div style={{flex: "1 1 280px", minWidth: "0", position: "relative", borderRadius: "24px", overflow: "hidden", minHeight: "380px", background: "linear-gradient(135deg,#ECE9E3,#DAD6CE)"}} className="s-min-height-380px">
            <img alt="A consultant in an office overlooking Dubai Marina" data-fallback="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA4MDAgMTAwMCIgcHJlc2VydmVBc3BlY3RSYXRpbz0ieE1pZFlNaWQgc2xpY2UiPjxyZWN0IHdpZHRoPSI4MDAiIGhlaWdodD0iMTAwMCIgZmlsbD0iI0Y2RjVGMiIvPgo8ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9InNreTIiIHgxPSIwIiB5MT0iMCIgeDI9IjAiIHkyPSIxIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiNGRkY2QjgiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiNGNkY1RjIiLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz4KPHJlY3Qgd2lkdGg9IjgwMCIgaGVpZ2h0PSIxMDAwIiBmaWxsPSJ1cmwoI3NreTIpIi8+CjxjaXJjbGUgY3g9IjU2MCIgY3k9IjMwMCIgcj0iMTEwIiBmaWxsPSIjRjZERjRBIi8+CjxyZWN0IHg9Ii00MCIgeT0iNTQzIiB3aWR0aD0iNTUiIGhlaWdodD0iMjE3IiByeD0iMyIgZmlsbD0iI0Q5RDRDQSIvPjxyZWN0IHg9IjI5IiB5PSI1MjciIHdpZHRoPSI2NCIgaGVpZ2h0PSIyMzMiIHJ4PSIzIiBmaWxsPSIjRDlENENBIi8+PHJlY3QgeD0iMTA5IiB5PSI1MTciIHdpZHRoPSI3NyIgaGVpZ2h0PSIyNDMiIHJ4PSIzIiBmaWxsPSIjRDlENENBIi8+PHJlY3QgeD0iMTM2IiB5PSI0ODYiIHdpZHRoPSIyMyIgaGVpZ2h0PSIzMSIgZmlsbD0iI0Q5RDRDQSIvPjxyZWN0IHg9IjE5OCIgeT0iNjYxIiB3aWR0aD0iNjEiIGhlaWdodD0iOTkiIHJ4PSIzIiBmaWxsPSIjRDlENENBIi8+PHJlY3QgeD0iMjE5IiB5PSI2MzAiIHdpZHRoPSIxOCIgaGVpZ2h0PSIzMSIgZmlsbD0iI0Q5RDRDQSIvPjxyZWN0IHg9IjI3NiIgeT0iNTQxIiB3aWR0aD0iODUiIGhlaWdodD0iMjE5IiByeD0iMyIgZmlsbD0iI0Q5RDRDQSIvPjxyZWN0IHg9IjMwNiIgeT0iNTEwIiB3aWR0aD0iMjUiIGhlaWdodD0iMzEiIGZpbGw9IiNEOUQ0Q0EiLz48cmVjdCB4PSIzNzciIHk9IjU5NiIgd2lkdGg9Ijk3IiBoZWlnaHQ9IjE2NCIgcng9IjMiIGZpbGw9IiNEOUQ0Q0EiLz48cmVjdCB4PSI0ODkiIHk9IjUzOSIgd2lkdGg9IjQ2IiBoZWlnaHQ9IjIyMSIgcng9IjMiIGZpbGw9IiNEOUQ0Q0EiLz48cmVjdCB4PSI1NTAiIHk9IjU0NyIgd2lkdGg9Ijk4IiBoZWlnaHQ9IjIxMyIgcng9IjMiIGZpbGw9IiNEOUQ0Q0EiLz48cmVjdCB4PSI2NTIiIHk9IjUwOSIgd2lkdGg9IjY3IiBoZWlnaHQ9IjI1MSIgcng9IjMiIGZpbGw9IiNEOUQ0Q0EiLz48cmVjdCB4PSI3MjQiIHk9IjU1OCIgd2lkdGg9Ijg5IiBoZWlnaHQ9IjIwMiIgcng9IjMiIGZpbGw9IiNEOUQ0Q0EiLz48cmVjdCB4PSI3NTUiIHk9IjUyNyIgd2lkdGg9IjI3IiBoZWlnaHQ9IjMxIiBmaWxsPSIjRDlENENBIi8+PHJlY3QgeD0iODI4IiB5PSI2MjciIHdpZHRoPSI1MCIgaGVpZ2h0PSIxMzMiIHJ4PSIzIiBmaWxsPSIjRDlENENBIi8+PHJlY3QgeD0iODgyIiB5PSI2MTYiIHdpZHRoPSI3NiIgaGVpZ2h0PSIxNDQiIHJ4PSIzIiBmaWxsPSIjRDlENENBIi8+PHJlY3QgeD0iOTY2IiB5PSI1MjUiIHdpZHRoPSI3MiIgaGVpZ2h0PSIyMzUiIHJ4PSIzIiBmaWxsPSIjRDlENENBIi8+PHJlY3QgeD0iOTkyIiB5PSI0OTQiIHdpZHRoPSIyMSIgaGVpZ2h0PSIzMSIgZmlsbD0iI0Q5RDRDQSIvPjxyZWN0IHg9IjEwNTIiIHk9IjUyOSIgd2lkdGg9IjQ2IiBoZWlnaHQ9IjIzMSIgcng9IjMiIGZpbGw9IiNEOUQ0Q0EiLz48cmVjdCB4PSIxMTA1IiB5PSI2MDYiIHdpZHRoPSI0OCIgaGVpZ2h0PSIxNTQiIHJ4PSIzIiBmaWxsPSIjRDlENENBIi8+PHJlY3QgeD0iMTEyMiIgeT0iNTc1IiB3aWR0aD0iMTUiIGhlaWdodD0iMzEiIGZpbGw9IiNEOUQ0Q0EiLz48cmVjdCB4PSIxMTcwIiB5PSI0OTgiIHdpZHRoPSI5MCIgaGVpZ2h0PSIyNjIiIHJ4PSIzIiBmaWxsPSIjRDlENENBIi8+PHJlY3QgeD0iMTI2NSIgeT0iNTA0IiB3aWR0aD0iNTIiIGhlaWdodD0iMjU2IiByeD0iMyIgZmlsbD0iI0Q5RDRDQSIvPjxyZWN0IHg9IjEzMzQiIHk9IjYwNSIgd2lkdGg9IjcwIiBoZWlnaHQ9IjE1NSIgcng9IjMiIGZpbGw9IiNEOUQ0Q0EiLz48cmVjdCB4PSIxNDEwIiB5PSI1NDciIHdpZHRoPSI4MSIgaGVpZ2h0PSIyMTMiIHJ4PSIzIiBmaWxsPSIjRDlENENBIi8+PHJlY3QgeD0iMTQzOCIgeT0iNTE2IiB3aWR0aD0iMjQiIGhlaWdodD0iMzEiIGZpbGw9IiNEOUQ0Q0EiLz48cmVjdCB4PSIxNTAyIiB5PSI1NTMiIHdpZHRoPSI3OSIgaGVpZ2h0PSIyMDciIHJ4PSIzIiBmaWxsPSIjRDlENENBIi8+PHJlY3QgeD0iMTU5MyIgeT0iNTg2IiB3aWR0aD0iNzAiIGhlaWdodD0iMTc0IiByeD0iMyIgZmlsbD0iI0Q5RDRDQSIvPjxyZWN0IHg9IjE2MTciIHk9IjU1NSIgd2lkdGg9IjIxIiBoZWlnaHQ9IjMxIiBmaWxsPSIjRDlENENBIi8+PHJlY3QgeD0iMTY2OCIgeT0iNTIyIiB3aWR0aD0iNTUiIGhlaWdodD0iMjM4IiByeD0iMyIgZmlsbD0iI0Q5RDRDQSIvPjxyZWN0IHg9IjE2ODciIHk9IjQ5MiIgd2lkdGg9IjE2IiBoZWlnaHQ9IjMxIiBmaWxsPSIjRDlENENBIi8+CjxwYXRoIGQ9Ik0zNjQuOCw3NjAgTDM2NC44LDY0NC44IEwzNzEuMTM2LDY0NC44IEwzNzEuMTM2LDUyOS42IEwzNzcuNDcyLDUyOS42IEwzNzcuNDcyLDQyNy4yIEwzODMuMTA0LDQyNy4yIEwzODMuMTA0LDMzNy41OTk5OTk5OTk5OTk5NyBMMzg4LjAzMiwzMzcuNTk5OTk5OTk5OTk5OTcgTDM4OC4wMzIsMjYwLjc5OTk5OTk5OTk5OTk1IEwzOTIuMjU2LDI2MC43OTk5OTk5OTk5OTk5NSBMMzkyLjI1NiwxOTYuNzk5OTk5OTk5OTk5OTUgTDM5NS43NzYsMTk2Ljc5OTk5OTk5OTk5OTk1IEwzOTUuNzc2LDE1Mi4wIEwzOTguMjQsMTUyLjAgTDM5OC4yNCwxNTIuMCBMNDAwLDEyMCBMNDAxLjc2LDE1Mi4wIEw0MDEuNzYsMTUyLjAgTDQwMS43NiwxNTIuMCBMNDA0LjIyNCwxNTIuMCBMNDA0LjIyNCwxOTYuNzk5OTk5OTk5OTk5OTUgTDQwNC4yMjQsMTk2Ljc5OTk5OTk5OTk5OTk1IEw0MDcuNzQ0LDE5Ni43OTk5OTk5OTk5OTk5NSBMNDA3Ljc0NCwyNjAuNzk5OTk5OTk5OTk5OTUgTDQwNy43NDQsMjYwLjc5OTk5OTk5OTk5OTk1IEw0MTEuOTY4LDI2MC43OTk5OTk5OTk5OTk5NSBMNDExLjk2OCwzMzcuNTk5OTk5OTk5OTk5OTcgTDQxMS45NjgsMzM3LjU5OTk5OTk5OTk5OTk3IEw0MTYuODk2LDMzNy41OTk5OTk5OTk5OTk5NyBMNDE2Ljg5Niw0MjcuMiBMNDE2Ljg5Niw0MjcuMiBMNDIyLjUyOCw0MjcuMiBMNDIyLjUyOCw1MjkuNiBMNDIyLjUyOCw1MjkuNiBMNDI4Ljg2NCw1MjkuNiBMNDI4Ljg2NCw2NDQuOCBMNDI4Ljg2NCw2NDQuOCBMNDM1LjIsNjQ0LjggTDQzNS4yLDc2MC4wIFoiIGZpbGw9IiNCREI2QTgiLz4KPHJlY3QgeD0iLTEwIiB5PSI1ODMiIHdpZHRoPSIxMTEiIGhlaWdodD0iMjE3IiByeD0iMyIgZmlsbD0iI0NGQ0FDMSIvPjxyZWN0IHg9IjExNyIgeT0iNDQyIiB3aWR0aD0iMTE4IiBoZWlnaHQ9IjM1OCIgcng9IjMiIGZpbGw9IiNDRkNBQzEiLz48cmVjdCB4PSIyMzgiIHk9IjU4NiIgd2lkdGg9Ijk3IiBoZWlnaHQ9IjIxNCIgcng9IjMiIGZpbGw9IiNDRkNBQzEiLz48cmVjdCB4PSIzNTMiIHk9IjYzNSIgd2lkdGg9IjcwIiBoZWlnaHQ9IjE2NSIgcng9IjMiIGZpbGw9IiNDRkNBQzEiLz48cmVjdCB4PSI0NDAiIHk9IjUzOCIgd2lkdGg9Ijc3IiBoZWlnaHQ9IjI2MiIgcng9IjMiIGZpbGw9IiNDRkNBQzEiLz48cmVjdCB4PSI1MzAiIHk9IjY3MCIgd2lkdGg9Ijc3IiBoZWlnaHQ9IjEzMCIgcng9IjMiIGZpbGw9IiNDRkNBQzEiLz48cmVjdCB4PSI2MTciIHk9IjYxMCIgd2lkdGg9IjgwIiBoZWlnaHQ9IjE5MCIgcng9IjMiIGZpbGw9IiNDRkNBQzEiLz48cmVjdCB4PSI3MTMiIHk9IjYxOCIgd2lkdGg9IjkwIiBoZWlnaHQ9IjE4MiIgcng9IjMiIGZpbGw9IiNDRkNBQzEiLz48cmVjdCB4PSI4MDciIHk9IjQ1MyIgd2lkdGg9IjY3IiBoZWlnaHQ9IjM0NyIgcng9IjMiIGZpbGw9IiNDRkNBQzEiLz48cmVjdCB4PSI4ODAiIHk9IjY3NCIgd2lkdGg9IjY3IiBoZWlnaHQ9IjEyNiIgcng9IjMiIGZpbGw9IiNDRkNBQzEiLz48cmVjdCB4PSI5NTIiIHk9IjU5NyIgd2lkdGg9Ijc0IiBoZWlnaHQ9IjIwMyIgcng9IjMiIGZpbGw9IiNDRkNBQzEiLz48cmVjdCB4PSIxMDMyIiB5PSI1NzAiIHdpZHRoPSI3MCIgaGVpZ2h0PSIyMzAiIHJ4PSIzIiBmaWxsPSIjQ0ZDQUMxIi8+PHJlY3QgeD0iMTEwOSIgeT0iNDUwIiB3aWR0aD0iMTA0IiBoZWlnaHQ9IjM1MCIgcng9IjMiIGZpbGw9IiNDRkNBQzEiLz48cmVjdCB4PSIxMTQ1IiB5PSI0MTEiIHdpZHRoPSIzMSIgaGVpZ2h0PSIzOSIgZmlsbD0iI0NGQ0FDMSIvPjxyZWN0IHg9IjEyMjciIHk9IjUzNyIgd2lkdGg9IjczIiBoZWlnaHQ9IjI2MyIgcng9IjMiIGZpbGw9IiNDRkNBQzEiLz48cmVjdCB4PSIxMjUzIiB5PSI0OTgiIHdpZHRoPSIyMiIgaGVpZ2h0PSIzOSIgZmlsbD0iI0NGQ0FDMSIvPjxyZWN0IHg9IjEzMDkiIHk9IjYxNSIgd2lkdGg9IjkyIiBoZWlnaHQ9IjE4NSIgcng9IjMiIGZpbGw9IiNDRkNBQzEiLz48cmVjdCB4PSIxNDEwIiB5PSI1NTYiIHdpZHRoPSI2MiIgaGVpZ2h0PSIyNDQiIHJ4PSIzIiBmaWxsPSIjQ0ZDQUMxIi8+PHJlY3QgeD0iMTQ4NCIgeT0iNjc0IiB3aWR0aD0iMTA4IiBoZWlnaHQ9IjEyNiIgcng9IjMiIGZpbGw9IiNDRkNBQzEiLz48cmVjdCB4PSIxNjA3IiB5PSI2NTIiIHdpZHRoPSI4NSIgaGVpZ2h0PSIxNDgiIHJ4PSIzIiBmaWxsPSIjQ0ZDQUMxIi8+CjxyZWN0IHg9IjM2MCIgeT0iMzYwIiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjM2MCIgeT0iMzg4IiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjM2MCIgeT0iNDE2IiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjM2MCIgeT0iNDQ0IiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjM2MCIgeT0iNDcyIiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjM2MCIgeT0iNTAwIiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjM2MCIgeT0iNTI4IiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjM2MCIgeT0iNTU2IiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjM2MCIgeT0iNTg0IiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjM2MCIgeT0iNjEyIiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjM2MCIgeT0iNjQwIiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjM2MCIgeT0iNjY4IiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjM2MCIgeT0iNjk2IiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjM2MCIgeT0iNzI0IiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjM4MiIgeT0iMzYwIiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjM4MiIgeT0iMzg4IiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjM4MiIgeT0iNDE2IiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjM4MiIgeT0iNDQ0IiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjM4MiIgeT0iNDcyIiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjM4MiIgeT0iNTAwIiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjM4MiIgeT0iNTI4IiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjM4MiIgeT0iNTU2IiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjM4MiIgeT0iNTg0IiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjM4MiIgeT0iNjEyIiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjM4MiIgeT0iNjQwIiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjM4MiIgeT0iNjY4IiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjM4MiIgeT0iNjk2IiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjM4MiIgeT0iNzI0IiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjQwNCIgeT0iMzYwIiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjQwNCIgeT0iMzg4IiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjQwNCIgeT0iNDE2IiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjQwNCIgeT0iNDQ0IiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjQwNCIgeT0iNDcyIiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjQwNCIgeT0iNTAwIiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjQwNCIgeT0iNTI4IiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjQwNCIgeT0iNTU2IiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjQwNCIgeT0iNTg0IiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjQwNCIgeT0iNjEyIiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjQwNCIgeT0iNjQwIiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjQwNCIgeT0iNjY4IiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjQwNCIgeT0iNjk2IiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPjxyZWN0IHg9IjQwNCIgeT0iNzI0IiB3aWR0aD0iMTAiIGhlaWdodD0iMTYiIHJ4PSIxLjUiIGZpbGw9IiNGRkZGRkYiIG9wYWNpdHk9IjAuNSIvPgo8cmVjdCB5PSI3OTAiIHdpZHRoPSI4MDAiIGhlaWdodD0iMjEwIiBmaWxsPSIjRTZFM0REIi8+CjxyZWN0IHk9IjgyMCIgd2lkdGg9IjgwMCIgaGVpZ2h0PSI0IiBmaWxsPSIjRkZGRkZGIiBvcGFjaXR5PSIwLjciLz48cmVjdCB5PSI4NjAiIHdpZHRoPSI4MDAiIGhlaWdodD0iMyIgZmlsbD0iI0ZGRkZGRiIgb3BhY2l0eT0iMC41Ii8+Cjwvc3ZnPg==" src="/assets/img/about-uae-consultant.jpg" style={{position: "absolute", inset: "0", width: "100%", height: "100%", flex: "1 1 280px", minWidth: "0px", borderRadius: "24px", minHeight: "380px", maxHeight: "460px", objectFit: "cover", objectPosition: "center 30%"}} className="s-min-height-380px" />
            <div className="ab-badge" style={{position: "absolute", left: "16px", right: "16px", bottom: "16px", background: "#FFFFFF", borderRadius: "16px", padding: "16px 18px", display: "flex", gap: "12px", alignItems: "center", boxShadow: "0 8px 24px rgba(28,28,26,.12)"}}>
              <span style={{flex: "none", width: "40px", height: "40px", borderRadius: "12px", background: "#FFF6B8", display: "flex", alignItems: "center", justifyContent: "center"}}>
                <svg aria-hidden="true" fill="none" height="22" stroke="#1C1C1A" strokeWidth="1.7" viewBox="0 0 24 24" width="22">
                  <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
              </span>
              {" "}
              <span style={{display: "flex", flexDirection: "column", gap: "2px"}}>
                <span style={{fontSize: "15px", fontWeight: "600"}}>
                  {t("FTA Approved Tax Agency")}
                </span>
                <span style={{fontSize: "13px", color: "#6B6763"}}>
                  {t("Registered to represent you before the FTA")}
                </span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
