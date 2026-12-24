// Says in plain words where a JSON file went wrong, or gives back null when the file is fine.
export function jsonMistake(text, name) {
  try {
    JSON.parse(text);
    return null;
  } catch (error) {
    const line = (String(error.message).match(/line (\d+)/) || [])[1];
    const where = line
      ? "Look at line " + line + " and the line above it."
      : "Look at the last line you changed.";
    return name + " can't be read. " + where + " A quote mark, a comma or a bracket is missing, or there's one too many.";
  }
}
