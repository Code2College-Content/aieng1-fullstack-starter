import themeFile from "../../../theme/theme.json" with { type: "json" };
import itemsFile from "../../../theme/items.json" with { type: "json" };
import mineFile from "../../../theme/mine.json" with { type: "json" };

// S02: buildProduct puts your option and your own records together.
export function buildProduct(theme, items, mine) {
  const name = mine.product_name.trim() !== "" ? mine.product_name : theme.name;
  const tagline = mine.tagline.trim() !== "" ? mine.tagline : theme.tagline;
  const own = mine.records
    .map((record, index) => ({ ...record, id: 101 + index }))
    .filter((record) => record.name.trim() !== "");
  return { name, tagline, items: [...items, ...own] };
}

export const theme = themeFile;
export const nouns = themeFile.nouns;
export const numberNoun = themeFile.nouns.number;
// The word for a number of exactly 1, for example "spot left" where numberNoun is "spots left".
export const numberNounOne = themeFile.nouns.number_one || themeFile.nouns.number;

// numberText(3) gives "3 spots left", and numberText(1) gives "1 spot left".
export function numberText(amount) {
  return amount + " " + (amount === 1 ? numberNounOne : numberNoun);
}
export const product = buildProduct(themeFile, itemsFile.items, mineFile);

export function imageUrl(file) {
  return "/img/" + file;
}

export const themeStyle = {
  "--accent": themeFile.colors.accent,
  "--surface": themeFile.colors.surface,
  "--text": themeFile.colors.text,
  "--background": themeFile.colors.background,
};
