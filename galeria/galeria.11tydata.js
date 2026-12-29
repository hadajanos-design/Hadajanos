const slug = (s) =>
  String(s || "album").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "album";

module.exports = {
  layout: "album.njk",
  tags: "albumok",
  eleventyComputed: {
    permalink: (data) => `/galeria/${slug(data.title)}/`,
  },
};
