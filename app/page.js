"use client";

import { useEffect, useState, useCallback } from "react";
import Head from "next/head";

function fmt(n) {
  if (n >= 1_000_000_000) return (n / 1_000_000_000).toFixed(1).replace(/\.0$/, "") + "B";
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, "") + "K";
  return String(n || 0);
}
function tier(c) { return c >= 70 ? "high" : c >= 55 ? "mid" : "low"; }

export default function Home() {
  const [tab, setTab] = useState("categories");     // categories | songs
  const [sortKey, setSortKey] = useState("chance");
  const [overview, setOverview] = useState(null);
  const [openCat, setOpenCat] = useState(null);      // slug of opened category
  const [catData, setCatData] = useState(null);      // {category, videos}
  const [catLoading, setCatLoading] = useState(false);
  const [updated, setUpdated] = useState(null);

  // Dynamic Background Particles Generation (Client Side)
  useEffect(() => {
    const container = document.getElementById('particleContainer');
    if (!container) return;
    
    const colors = ['#f72585', '#7209b7', '#00f5d4', '#4cc9f0', '#ffb703'];
    container.innerHTML = '';
    
    for (let i = 0; i < 20; i++) {
      let p = document.createElement('div');
      p.classList.add('particle');
      p.style.left = Math.random() * 100 + 'vw';
      p.style.top = Math.random() * 100 + 'vh';
      p.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
      p.style.animationDelay = Math.random() * 8 + 's';
      p.style.animationDuration = (Math.random() * 6 + 6) + 's';
      if (Math.random() > 0.5) p.style.borderRadius = '50%';
      container.appendChild(p);
    }
  }, []);

  const loadOverview = useCallback(async () => {
    try {
      const res = await fetch("/api/trends", { cache: "no-store" });
      const json = await res.json();
      setOverview(json);
      setUpdated(json.updatedAt);
    } catch (e) { setOverview({ categories: [], songs: [] }); }
  }, []);

  const openCategory = useCallback(async (slug) => {
    setOpenCat(slug);
    setCatLoading(true);
    setCatData(null);
    try {
      const res = await fetch("/api/trends?category=" + slug, { cache: "no-store" });
      setCatData(await res.json());
    } catch (e) { setCatData({ videos: [] }); }
    finally { setCatLoading(false); }
  }, []);

  useEffect(() => {
    loadOverview();
    let lastDay = new Date().getUTCDate();
    const iv = setInterval(() => {
      const d = new Date().getUTCDate();
      if (d !== lastDay) { lastDay = d; loadOverview(); if (openCat) openCategory(openCat); }
    }, 60 * 60 * 1000); // check every hour
    const onFocus = () => loadOverview();
    window.addEventListener("focus", onFocus);
    return () => { clearInterval(iv); window.removeEventListener("focus", onFocus); };
  }, [loadOverview, openCategory, openCat]);

  const cats = overview?.categories || [];
  const sortedCats = [...cats].sort((a, b) => {
    if (sortKey === "chance") return b.chance - a.chance;
    if (sortKey === "views") return b.topViews - a.topViews;
    return b.trend - a.trend;
  });
  const songs = overview?.songs || [];

  return (
    <>
      <div className="particles" id="particleContainer"></div>

      <div className="container">
        <header className="header-box">
          <div className="flag">🇵🇰</div>
          <h1>Pakistan TikTok Trends</h1>
          <p>Har category jo Pakistan mein viral hai — category kholein aur latest viral videos dekhein</p>
          <div className="updated">
            <span className="live-dot" /> Auto-refresh: daily
            {updated && <> · Last updated {new Date(updated).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</>}
            <button className="refresh-mini" onClick={() => { loadOverview(); if (openCat) openCategory(openCat); }}>↻</button>
          </div>
        </header>

        <div className="tabs">
          <div className={"tab" + (tab === "categories" ? " active" : "")} onClick={() => { setTab("categories"); }}>📊 Categories</div>
          <div className={"tab" + (tab === "songs" ? " active" : "")} onClick={() => setTab("songs")}>🎵 Trending Songs</div>
        </div>

        {/* ---------- CATEGORIES ---------- */}
        {tab === "categories" && !openCat && (
          <>
            <div className="hero-note">
              <span className="hero-icon">🎯</span>
              <div>
                <strong>Viral Chance</strong>
                <p>Agar aap is category mein video banayein to viral hone ka % chance. Category par click karein → latest viral videos + views.</p>
              </div>
            </div>

            <div className="catsort">
              <span className="ctl-label">Sort:</span>
              <button className={"chip" + (sortKey === "chance" ? " active" : "")} onClick={() => setSortKey("chance")}>🎯 Chance</button>
              <button className={"chip" + (sortKey === "views" ? " active" : "")} onClick={() => setSortKey("views")}>👁️ Views</button>
              <button className={"chip" + (sortKey === "trend" ? " active" : "")} onClick={() => setSortKey("trend")}>📈 Trending</button>
            </div>

            {!overview && <div className="loading"><div className="spinner" />Loading dashboard...</div>}

            <div className="grid">
              {sortedCats.map((c, i) => {
                const t = tier(c.chance);
                const up = c.trend >= 0;
                return (
                  <div className="gradient-border-wrap" key={c.slug}>
                    <button className="cat" onClick={() => openCategory(c.slug)}>
                      <div className="cat-top">
                        <span className="emoji">{c.emoji}</span>
                        <span className="rankpill">#{i + 1}</span>
                      </div>
                      <div className="cat-name">{c.name}</div>
                      <div className="cat-urdu">{c.urdu}</div>
                      <div className="chance-row">
                        <span className="chance-label">🎯 Viral chance</span>
                        <span className={"chance-val " + t}>{c.chance}%</span>
                      </div>
                      <div className="bar"><span className={t} style={{ width: c.chance + "%" }} /></div>
                      <div className="cat-stats">
                        <div className="cs"><div className="n">{fmt(c.topViews)}</div><div className="l">👁️ Top video</div></div>
                        <div className="cs"><div className={"n trend " + (up ? "up" : "down")}>{(up ? "▲+" : "▼") + Math.abs(c.trend)}%</div><div className="l">📈 Week</div></div>
                      </div>
                      <div className="see-more">Videos dekhein →</div>
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="legend">
              <span><i className="dot high" /> 70%+ Easy</span>
              <span><i className="dot mid" /> 55–70% Mid</span>
              <span><i className="dot low" /> &lt;55% Hard</span>
            </div>
          </>
        )}

        {/* ---------- CATEGORY DETAIL (viral videos) ---------- */}
        {tab === "categories" && openCat && (
          <>
            <button className="back" onClick={() => { setOpenCat(null); setCatData(null); }}>← Saari categories</button>
            
            {catData?.category && (
              <div className="cat-header-card">
                <span className="emoji-lg">{catData.category.emoji}</span>
                <div>
                  <h2>{catData.category.name}</h2>
                  <span className="cat-sub">{catData.category.urdu} · 🎯 {catData.category.chance}% viral chance</span>
                </div>
                {catData.source === "live" && <span className="badge">● LIVE</span>}
              </div>
            )}

            {catLoading && <div className="loading"><div className="spinner" />Videos aa rahi hain...</div>}

            {!catLoading && catData && (
              <div className="v-grid">
                {catData.videos.map((v, i) => (
                  <div className="gradient-border-wrap" key={v.id}>
                    <a className="vcard" href={v.link} target="_blank" rel="noreferrer">
                      <div className="thumb">
                        <img src={v.cover} alt={v.title} loading="lazy" />
                        <span className="rankpill">#{i + 1}</span>
                        <span className="play">▶ {fmt(v.views)}</span>
                      </div>
                      <div className="body">
                        <div className="title">{v.title}</div>
                        <div className="author">@{v.author}</div>
                        <div className="music">🎵 {v.music}</div>
                        <div className="stats">
                          <span>❤️ {fmt(v.likes)}</span>
                          <span>💬 {fmt(v.comments)}</span>
                          <span>↗ {fmt(v.shares)}</span>
                        </div>
                      </div>
                    </a>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* ---------- TRENDING SONGS ---------- */}
        {tab === "songs" && (
          <>
            <div className="hero-note">
              <span className="hero-icon">🎵</span>
              <div>
                <strong>Trending Sounds — Pakistan</strong>
                <p>Sab se ziada use hone wale sounds vids count ke sath.</p>
              </div>
            </div>
            
            {!overview && <div className="loading"><div className="spinner" />Loading sounds...</div>}
            
            <div className="slist">
              {songs.map((s) => (
                <div className="gradient-border-wrap" key={s.id}>
                  <div className="srow">
                    <div className="rank">#{s.rank}</div>
                    <img src={s.cover} alt={s.title} loading="lazy" />
                    <div className="info">
                      <div className="stitle">{s.title}</div>
                      <div className="sartist">{s.artist}</div>
                    </div>
                    <div className="song-meta">
                      <div className="scount">{fmt(s.videos)} vids</div>
                      <div className={"song-chance " + tier(s.chance)}>🎯 {s.chance}%</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        <div className="footer">
          Built with Next.js · Deployed on Vercel · Region: {overview?.region || "Pakistan"}
          <br />
          <span style={{ opacity: 0.5 }}>Daily auto-updates enabled via secure endpoint.</span>
        </div>
      </div>

      <style jsx>{`
        .container {
          width: 100%;
          max-width: 450px;
          margin: 0 auto;
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 16px;
          position: relative;
          z-index: 2;
        }

        /* Header Style */
        .header-box {
          background: #171226;
          border-radius: 20px;
          padding: 24px 16px;
          text-align: center;
          box-shadow: 0 15px 35px rgba(0,0,0,0.5);
        }
        .flag { font-size: 28px; margin-bottom: 4px; }
        h1 {
          font-weight: 800;
          font-size: 24px;
          background: linear-gradient(to right, #00f5d4, #00bbf9, #9b5de5, #f15bb5);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          letter-spacing: -0.5px;
        }
        .header-box p { font-size: 12px; color: #7b7495; margin-top: 6px; line-height: 1.4; }
        
        .updated {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          font-size: 11px;
          color: #4f476f;
          margin-top: 12px;
          font-weight: 600;
          text-transform: uppercase;
        }
        .live-dot {
          width: 6px; height: 6px; background: #00f5d4; border-radius: 50%;
          box-shadow: 0 0 8px #00f5d4;
        }
        .refresh-mini {
          background: none; border: none; color: #4cc9f0; font-size: 14px; cursor: pointer; margin-left: 4px;
        }

        /* Tabs Layout */
        .tabs {
          display: flex; background: #171226; padding: 6px; border-radius: 14px; gap: 6px;
        }
        .tab {
          flex: 1; text-align: center; padding: 12px; font-size: 13px; font-weight: 600;
          color: #7b7495; cursor: pointer; border-radius: 10px; transition: all 0.3s ease;
        }
        .tab.active { background: #0f0b1b; color: #00f5d4; box-shadow: inset 0 0 10px rgba(0,245,212,0.1); }

        /* Notes & Sub-controls */
        .hero-note {
          background: #171226; border-radius: 14px; padding: 14px; display: flex; gap: 12px; align-items: flex-start;
        }
        .hero-icon { font-size: 20px; }
        .hero-note strong { display: block; font-size: 13px; color: #ffffff; }
        .hero-note p { font-size: 11px; color: #7b7495; margin-top: 2px; line-height: 1.4; }

        .catsort { display: flex; align-items: center; gap: 8px; overflow-x: auto; padding-bottom: 2px; }
        .ctl-label { font-size: 11px; color: #4f476f; text-transform: uppercase; font-weight: 700; }
        .chip {
          padding: 8px 14px; border-radius: 20px; border: 1px solid #2d2547; background: #171226;
          color: #9d94c2; font-size: 11px; font-weight: 600; cursor: pointer; transition: all 0.2s;
          white-space: nowrap;
        }
        .chip.active { background: #7209b7; color: #fff; border-color: #f72585; }

        /* Grid / Components Border Wrapping */
        .grid { display: flex; flex-direction: column; gap: 14px; }
        .gradient-border-wrap {
          position: relative; border-radius: 16px; padding: 1.2px;
          background: linear-gradient(135deg, #2d2547, #171226);
          transition: transform 0.2s ease;
        }
        .gradient-border-wrap:hover {
          background: linear-gradient(135deg, #7209b7, #f72585, #00f5d4);
          transform: translateY(-1px);
        }

        /* Category Card Layout */
        .cat {
          width: 100%; background: #171226; border: none; border-radius: 15px; padding: 16px;
          text-align: left; color: #fff; display: flex; flex-direction: column; cursor: pointer;
        }
        .cat-top { display: flex; justify-content: space-between; align-items: center; }
        .emoji { font-size: 24px; }
        .rankpill {
          background: #0f0b1b; color: #4cc9f0; font-size: 10px; font-weight: 700;
          padding: 4px 10px; border-radius: 20px; border: 1px solid #2d2547;
        }
        .cat-name { font-size: 16px; font-weight: 700; color: #ffffff; margin-top: 8px; }
        .cat-urdu { font-size: 13px; color: #9d94c2; margin-top: 1px; }

        .chance-row { display: flex; justify-content: space-between; align-items: center; margin-top: 14px; }
        .chance-label { font-size: 11px; color: #7b7495; }
        .chance-val { font-size: 14px; font-weight: 700; }
        .chance-val.high { color: #00f5d4; }
        .chance-val.mid { color: #ffb703; }
        .chance-val.low { color: #f72585; }

        .bar { width: 100%; height: 6px; background: #0f0b1b; border-radius: 10px; margin-top: 6px; overflow: hidden; }
        .bar span { display: block; height: 100%; border-radius: 10px; }
        .bar span.high { background: linear-gradient(to right, #7209b7, #00f5d4); }
        .bar span.mid { background: linear-gradient(to right, #7209b7, #ffb703); }
        .bar span.low { background: linear-gradient(to right, #7209b7, #f72585); }

        .cat-stats { display: flex; gap: 16px; margin-top: 14px; border-top: 1px dashed #2d2547; padding-top: 12px; }
        .cs { flex: 1; }
        .cs .n { font-size: 14px; font-weight: 600; color: #ffffff; }
        .cs .n.trend.up { color: #00f5d4; }
        .cs .n.trend.down { color: #f72585; }
        .cs .l { font-size: 10px; color: #7b7495; margin-top: 2px; text-transform: uppercase; }
        .see-more { font-size: 11px; color: #4cc9f0; font-weight: 600; text-align: right; margin-top: 12px; }

        /* Legend */
        .legend { display: flex; justify-content: space-between; font-size: 11px; color: #4f476f; padding: 4px; }
        .dot { display: inline-block; width: 6px; height: 6px; border-radius: 50%; margin-right: 4px; }
        .dot.high { background: #00f5d4; } .dot.mid { background: #ffb703; } .dot.low { background: #f72585; }

        /* Category Detail Section */
        .back {
          background: #171226; border: 1px solid #2d2547; color: #4cc9f0; padding: 10px 16px;
          border-radius: 12px; font-size: 12px; font-weight: 600; cursor: pointer; align-self: flex-start;
        }
        .cat-header-card {
          background: #171226; padding: 16px; border-radius: 16px; display: flex; gap: 14px; align-items: center;
        }
        .emoji-lg { font-size: 36px; }
        .cat-sub { font-size: 11px; color: #7b7495; display: block; margin-top: 2px; }
        .badge { background: rgba(0, 245, 212, 0.1); border: 1px solid #00f5d4; color: #00f5d4; font-size: 9px; font-weight: 700; padding: 2px 6px; border-radius: 4px; margin-left: auto; }

        /* Video List View */
        .v-grid { display: flex; flex-direction: column; gap: 14px; }
        .vcard { display: flex; flex-direction: column; background: #171226; border-radius: 15px; overflow: hidden; text-decoration: none; color: #fff; }
        .vcard .thumb { width: 100%; height: 220px; position: relative; background: #0f0b1b; }
        .vcard .thumb img { width: 100%; height: 100%; object-fit: cover; }
        .vcard .thumb .play { position: absolute; bottom: 10px; left: 10px; background: rgba(15,11,27,0.7); font-size: 11px; font-weight: 600; padding: 4px 8px; border-radius: 6px; backdrop-filter: blur(4px); }
        .vcard .body { padding: 14px; }
        .vcard .title { font-size: 13px; font-weight: 500; color: #ffffff; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        .vcard .author { font-size: 11px; color: #4cc9f0; font-weight: 600; margin-top: 6px; }
        .vcard .music { font-size: 11px; color: #7b7495; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 2px; }
        .vcard .stats { display: flex; gap: 14px; font-size: 11px; color: #9d94c2; margin-top: 12px; border-top: 1px solid #2d2547; padding-top: 10px; }

        /* Song List Style */
        .slist { display: flex; flex-direction: column; gap: 12px; }
        .srow { display: flex; align-items: center; gap: 12px; background: #171226; padding: 12px; border-radius: 15px; }
        .srow .rank { font-size: 12px; font-weight: 700; color: #4cc9f0; width: 24px; text-align: center; }
        .srow img { width: 44px; height: 44px; border-radius: 8px; object-fit: cover; background: #0f0b1b; }
        .srow .info { flex: 1; min-width: 0; }
        .stitle { font-size: 13px; font-weight: 600; color: #fff; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .sartist { font-size: 11px; color: #7b7495; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; margin-top: 1px; }
        .song-meta { text-align: right; }
        .scount { font-size: 11px; color: #9d94c2; font-weight: 500; }
        .song-chance { font-size: 11px; font-weight: 700; margin-top: 2px; }
        .song-chance.high { color: #00f5d4; }
        .song-chance.mid { color: #ffb703; }
        .song-chance.low { color: #f72585; }

        /* Loaders & Common Elements */
        .loading { padding: 40px; text-align: center; color: #7b7495; font-size: 13px; display: flex; flex-direction: column; align-items: center; gap: 12px; }
        .spinner { width: 24px; height: 24px; border: 2.5px solid #2d2547; border-top-color: #00f5d4; border-radius: 50%; animation: spin 1s linear infinite; }
        
        .footer { text-align: center; font-size: 10px; color: #4f476f; line-height: 1.5; padding: 20px 10px; }
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
      `}</style>

      <style jsx global>{`
        body {
          background-color: #0b0713 !important;
          margin: 0;
          padding: 0;
          font-family: 'Poppins', sans-serif;
          overflow-x: hidden;
        }
        /* Central Cyberpunk Blurry Glow */
        body::before {
          content: ''; position: fixed; width: 300px; height: 300px;
          background: linear-gradient(45deg, #f72585, #7209b7, #00f5d4);
          filter: blur(130px); border-radius: 50%; top: 50%; left: 50%;
          transform: translate(-50%, -50%); z-index: 0; opacity: 0.35; pointer-events: none;
        }
        .particles { position: fixed; width: 100vw; height: 100vh; top: 0; left: 0; pointer-events: none; z-index: 1; }
        .particle { position: absolute; width: 6px; height: 6px; border-radius: 2px; opacity: 0.5; animation: floatParticle 10s linear infinite; }
        @keyframes floatParticle {
          0% { transform: translateY(105vh) rotate(0deg); opacity: 0; }
          10% { opacity: 0.5; }
          90% { opacity: 0.5; }
          100% { transform: translateY(-5vh) rotate(360deg); opacity: 0; }
        }
      `}</style>
    </>
  );
}
