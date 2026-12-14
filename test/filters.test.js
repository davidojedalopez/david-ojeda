const assert = require("node:assert/strict");
const test = require("node:test");
const { readingTime, readableDate, htmlDateString } = require("../_11ty/filters");

test("reading time counts visible words at 300 per minute", () => {
  assert.equal(readingTime("<p>  </p>"), "0 min");
  assert.equal(readingTime("<em>café</em>\n".repeat(300)), "1 min");
  assert.equal(readingTime("word ".repeat(300) + '<a title="a > b">yes</a>'), "2 min");
  assert.equal(readingTime("word ".repeat(299) + '<a title="a > b">yes</a>'), "1 min");
});

test("dates retain UTC and zero-padded days across time zones", () => {
  const date = new Date("2025-12-31T23:30:00-06:00");
  assert.equal(readableDate(date), "January 01, 2026");
  assert.equal(htmlDateString(date), "2026-01-01");
});
