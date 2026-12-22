const slug = (s) =>
  String(s || "oldal").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "oldal";

module.exports = {
  layout: "page.njk",
  tags: "oldalak",
  eleventyComputed: {
    permalink: (data) => `/${slug(data.title)}/`,
  },
};
