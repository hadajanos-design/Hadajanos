const Image = require("@11ty/eleventy-img");
const path = require("path");

module.exports = function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy("img");
  eleventyConfig.addPassthroughCopy("css");
  eleventyConfig.addFilter("year", () => new Date().getFullYear());
  eleventyConfig.ignores.add("README.md");

  eleventyConfig.addFilter("huDate", (d) =>
    new Intl.DateTimeFormat("hu-HU", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(d)));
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
