const Image = require("@11ty/eleventy-img");
const path = require("path");

module.exports = function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy("img");
  eleventyConfig.addPassthroughCopy("css");
  eleventyConfig.addFilter("year", () => new Date().getFullYear());
  eleventyConfig.ignores.add("README.md");

  // Hírek sorrendje: aminek van "Hely a listában" száma, az elöl, szám szerint; utánuk a többi dátum szerint (legújabb elöl).
  eleventyConfig.addCollection("hirekSorted", (api) => {
    const posts = api.getFilteredByTag("hirek");
    const pos = (p) => { const n = parseInt(p.data.position, 10); return Number.isFinite(n) && n > 0 ? n : null; };
    return posts.slice().sort((a, b) => {
      const pa = pos(a), pb = pos(b);
      if (pa !== null && pb !== null && pa !== pb) return pa - pb;
      if (pa !== null && pb === null) return -1;
      if (pa === null && pb !== null) return 1;
      return b.date - a.date;
    });
  });

  // Közösségi ikonok a Simple Icons (CC0) csomagból
  const fs = require("fs");
  eleventyConfig.addFilter("icon", (name) => {
    try {
      return fs.readFileSync(require.resolve(`simple-icons/icons/${name}.svg`), "utf8")
        .replace("<svg ", '<svg aria-hidden="true" focusable="false" fill="currentColor" ').replace(/<title>.*?<\/title>/, "");
    } catch (e) { return ""; }
  });

  // Színház rész: az adott színházhoz bejelölt előadások (jelölés nélkül: Egyéb)
  eleventyConfig.addFilter("inTheatre", (items, name) =>
    (items || []).filter((i) => {
      const t = Array.isArray(i.theatres) ? i.theatres : (i.theatres ? [i.theatres] : []);
      return t.includes(name) || (name === "Egyéb" && t.length === 0);
    }));

  // Linkek javítása: ha valaki https:// nélkül írja be (pl. www.oldal.hu), kiegészíti.
  eleventyConfig.addFilter("url", (u, fallback) => {
    let v = String(u || "").trim();
    if (!v) return fallback || "";
    if (/^(https?:|mailto:|tel:|#|\/)/i.test(v)) return v;
    if (/^[^\s\/]+@[^\s\/]+\.[a-z]{2,}$/i.test(v)) return "mailto:" + v;
    return "https://" + v.replace(/^\/+/, "");
  });

  // Galéria: egy album képei (a tömegesen feltöltött "photos" és az aláírásos "images" együtt)
  eleventyConfig.addFilter("albumImages", (_page, photos, images) => {
    const a = (Array.isArray(photos) ? photos : photos ? [photos] : []).filter(Boolean).map((p) => ({ image: p, caption: "" }));
    const b = (Array.isArray(images) ? images : []).filter((i) => i && i.image).map((i) => ({ image: i.image, caption: i.caption || "" }));
    return a.concat(b);
  });
  // Galéria: albumok csoportokba, a "Sorrend" szám szerint (üres = a végére)
  eleventyConfig.addFilter("albumGroups", (albums) => {
    const pos = (x) => { const n = parseInt(x.data.position, 10); return Number.isFinite(n) && n > 0 ? n : 9999; };
    const sorted = (albums || []).slice().sort((x, y) => pos(x) - pos(y) || String(x.data.title).localeCompare(String(y.data.title), "hu"));
    const groups = [];
    for (const al of sorted) {
      const name = String(al.data.category || "").trim();
      let g = groups.find((gr) => gr.name.toLowerCase() === name.toLowerCase());
      if (!g) { g = { name, albums: [] }; groups.push(g); }
      g.albums.push(al);
    }
    return groups;
  });

  // Egyenként szerkesztett tételek (előadások, szinkronszerepek): "Sorrend" szám szerint, üres = a végére
  eleventyConfig.addFilter("sortByPosition", (items) => {
    const pos = (x) => { const n = parseInt(x.data.position, 10); return Number.isFinite(n) && n > 0 ? n : 9999; };
    return (items || []).slice().sort((a, b) => pos(a) - pos(b) || String(a.data.title).localeCompare(String(b.data.title), "hu"));
  });
  const isoDate = (v) => (v instanceof Date && !isNaN(v) ? v.toISOString().slice(0, 10) : v);
  eleventyConfig.addFilter("itemData", (items) => (items || []).map((x) => ({ ...x.data, date: isoDate(x.data.date) })));

  // Életutam: látható fejezetek sorrendben
  eleventyConfig.addFilter("visibleChapters", (items) => {
    const pos = (x) => { const n = parseInt(x.data.position, 10); return Number.isFinite(n) && n > 0 ? n : 9999; };
    return (items || []).filter((x) => !x.data.hidden && x.url).sort((a, b) => pos(a) - pos(b));
  });
  eleventyConfig.addFilter("indexOfUrl", (items, url) => (items || []).findIndex((x) => x.url === url));

  // Szövegszerkesztős mezők (JSON-ban Markdownként mentve) átalakítása: linkek, félkövér, sortörés
  const md = require("markdown-it")({ html: true, breaks: true, linkify: true });
  eleventyConfig.addFilter("md", (s) => md.render(String(s || "")));
  eleventyConfig.addFilter("mdInline", (s) => md.renderInline(String(s || "").replace(/\s*\n+\s*/g, " ")));
  eleventyConfig.addFilter("nl2br", (s) => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\n/g, "<br>"));

  // Videók: YouTube / Vimeo link beágyazott lejátszóvá alakítása
  const videoEmbed = (url) => {
    const u = String(url || "").trim().replace(/&amp;/g, "&");
    let m = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    if (m) return `<div class="video"><iframe src="https://www.youtube-nocookie.com/embed/${m[1]}" title="Videó" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`;
    m = u.match(/tiktok\.com\/(?:@[^\/]+\/video|embed(?:\/v2)?|player\/v1)\/(\d+)/);
    if (m) return `<div class="video vertical"><iframe src="https://www.tiktok.com/player/v1/${m[1]}?description=1" title="TikTok videó" loading="lazy" allow="fullscreen; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>`;
    m = u.match(/instagram\.com\/(?:[^\/]+\/)?(p|reel|reels|tv)\/([A-Za-z0-9_-]+)/);
    if (m) return `<div class="video insta"><iframe src="https://www.instagram.com/${m[1] === "reels" ? "reel" : m[1]}/${m[2]}/embed" title="Instagram videó" loading="lazy" allow="encrypted-media; fullscreen" allowfullscreen scrolling="no"></iframe></div>`;
    if (/(facebook\.com\/.+\/videos\/|facebook\.com\/(?:watch|reel|share\/[rv])|fb\.watch\/)/.test(u)) {
      const vertical = /\/reel\/|\/share\/r\//.test(u);
      return `<div class="video${vertical ? " vertical" : ""}"><iframe src="https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(u)}&show_text=false" title="Facebook videó" loading="lazy" allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share; fullscreen" allowfullscreen scrolling="no"></iframe></div>`;
    }
    m = u.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (m) return `<div class="video"><iframe src="https://player.vimeo.com/video/${m[1]}" title="Videó" loading="lazy" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe></div>`;
    return "";
  };
  eleventyConfig.addFilter("embed", videoEmbed);
  // Ha egy bekezdésben csak egy YouTube/Vimeo link áll, lejátszóvá alakul
  eleventyConfig.addTransform("video-embeds", function (content) {
    if (!(this.page.outputPath || "").endsWith(".html")) return content;
    return content.replace(/<p>\s*(?:<a [^>]*href="([^"]+)"[^>]*>[^<]*<\/a>|(https?:\/\/[^\s<]+))\s*<\/p>/g, (all, href, bare) => {
      const e = videoEmbed(href || bare);
      return e || all;
    });
  });

  eleventyConfig.addFilter("huDate", (d) =>
    new Intl.DateTimeFormat("hu-HU", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(d)));
  const HU_MONTHS = ["január","február","március","április","május","június","július","augusztus","szeptember","október","november","december"];
  const HU_SHORT = ["jan.","febr.","márc.","ápr.","máj.","jún.","júl.","aug.","szept.","okt.","nov.","dec."];
  const HU_DAYS = ["vasárnap","hétfő","kedd","szerda","csütörtök","péntek","szombat"];
  const parts = (s) => { const [y, m, d] = String(s).slice(0, 10).split("-").map(Number); return { y, m, d, wd: new Date(Date.UTC(y, m - 1, d)).getUTCDay() }; };
  eleventyConfig.addFilter("huDay", (s) => parts(s).d);
  eleventyConfig.addFilter("huMonthShort", (s) => HU_SHORT[parts(s).m - 1]);
  eleventyConfig.addFilter("huMonthYear", (s) => { const p = parts(s); return `${p.y}. ${HU_MONTHS[p.m - 1]}`; });
  eleventyConfig.addFilter("huWeekday", (s) => HU_DAYS[parts(s).wd]);
  eleventyConfig.addFilter("huLong", (s) => { const p = parts(s); return `${HU_MONTHS[p.m - 1]} ${p.d}. (${HU_DAYS[p.wd]})`; });
  eleventyConfig.addFilter("upcoming", (items) => {
    const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Budapest" }).format(new Date());
    return (items || []).filter((i) => i && i.date && String(i.date).slice(0, 10) >= today)
      .map((i) => ({ ...i, date: String(i.date).slice(0, 10) }))
      .sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")));
  });
  // Műsor: minden előadás (a lejártak is) hónapokba csoportosítva. Alapból az aktuális hónap,
  // ha abban nincs előadás, a következő olyan hónap, amiben van; ha nincs ilyen, a legutolsó.
  eleventyConfig.addFilter("showsByMonth", (items) => {
    const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Budapest" }).format(new Date());
    const curKey = today.slice(0, 7);
    const list = (items || []).filter((i) => i && i.date).map((i) => ({ ...i, date: String(i.date).slice(0, 10) }))
      .sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")));
    const months = [];
    for (const it of list) {
      const key = it.date.slice(0, 7);
      let m = months.find((x) => x.key === key);
      if (!m) { const [y, mo] = key.split("-").map(Number); m = { key, label: `${y}. ${HU_MONTHS[mo - 1]}`, items: [] }; months.push(m); }
      it.past = it.date < today;
      m.items.push(it);
    }
    const def = months.find((m) => m.key === curKey) || months.find((m) => m.key > curKey) || months[months.length - 1];
    if (def) def.isDefault = true;
    return months;
  });
  eleventyConfig.addFilter("excerpt", (html) => {
    const t = String(html || "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
    return t.length > 170 ? t.slice(0, 170).replace(/\s+\S*$/, "") + "…" : t;
  });

  // Képek automatikus kicsinyítése webp formátumra. Ha valami miatt nem sikerül, az eredeti kép marad.
  eleventyConfig.addNunjucksAsyncFilter("img", async function (src, width, callback) {
    if (!src) return callback(null, "");
    const clean = String(src).replace(/^\/+/, "");
    if (/^https?:/.test(clean)) return callback(null, src);
    try {
      const meta = await Image(path.join(__dirname, clean), {
        widths: [width],
        formats: ["webp"],
        outputDir: path.join(__dirname, "_site", "img", "opt"),
        urlPath: "/img/opt/",
      });
      callback(null, meta.webp[meta.webp.length - 1].url);
    } catch (e) {
      console.warn("[kép] nem sikerült feldolgozni:", src, e.message);
      callback(null, "/" + clean);
    }
  });

  return { htmlTemplateEngine: "njk", markdownTemplateEngine: false };
};
