const longDate = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "long",
  day: "2-digit",
  year: "numeric",
});

function isSpace(ch) {
  const code = ch.charCodeAt(0);
  return code === 32 || (code >= 9 && code <= 13) || (code > 127 && /\s/.test(ch));
}

// Scan rendered post HTML once, without copying the text or building a word array.
function readingTime(html) {
  let words = 0;
  let quote = "";
  let inTag = false;
  let inWord = false;
  for (let i = 0; i < html.length; i++) {
    const ch = html[i];
    if (inTag) {
      if (quote) {
        if (ch === quote) quote = "";
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === ">") {
        inTag = false;
      }
    } else if (ch === "<") {
      inTag = true;
    } else if (isSpace(ch)) {
      inWord = false;
    } else if (!inWord) {
      words++;
      inWord = true;
    }
  }
  return `${Math.ceil(words / 300)} min`;
}

module.exports = {
  readingTime,
  readableDate: longDate.format,
  htmlDateString: (date) => date.toISOString().slice(0, 10),
};
