const pluginRss = require("@11ty/eleventy-plugin-rss");
const filters = require("./_11ty/filters");

module.exports = function (eleventyConfig) {
  eleventyConfig.addPlugin(pluginRss.default);
  for (const [name, filter] of Object.entries(filters)) {
    eleventyConfig.addFilter(name, filter);
  }

  for (const asset of ["img", "fonts", "long-swell.js", "robots.txt", "humans.txt", "cv.pdf"]) {
    eleventyConfig.addPassthroughCopy(asset);
  }
  eleventyConfig.addPassthroughCopy({ "styles/base.css": "base.css" });

  return {
    templateFormats: ["md", "njk"],
    markdownTemplateEngine: "njk",
  };
};
