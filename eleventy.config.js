module.exports = function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy("img");
  eleventyConfig.addFilter("year", () => new Date().getFullYear());
  eleventyConfig.ignores.add("README.md");
  return { htmlTemplateEngine: "njk" };
};
