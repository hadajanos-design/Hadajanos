const slug = (s) =>
  String(s || "fejezet").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "fejezet";

module.exports = {
  layout: "chapter.njk",
  tags: "eletut",
  eleventyComputed: {
    permalink: (data) => (data.hidden ? false : `/eletutam/${slug(data.title)}/`),
  },
};
