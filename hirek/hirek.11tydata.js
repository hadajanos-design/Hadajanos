const slug = (s) =>
  String(s || "hir").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "hir";

module.exports = {
  layout: "post.njk",
  tags: "hirek",
  eleventyComputed: {
    permalink: (data) => `/hirek/${slug(data.title)}/`,
  },
};
