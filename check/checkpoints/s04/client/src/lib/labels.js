// S01: the line under your product's name, for example "24 products"
export function countLabel(count, noun) {
  let words = noun + "s";
  if (count === 0) {
    words = noun + "s yet";
    return "No " + words;
  }
  if (count === 1) {
    return "1 " + noun;
  }
  return count + " " + words;
}
