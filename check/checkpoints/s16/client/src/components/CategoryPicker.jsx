import { theme } from "../lib/theme.js";

// The category menu for the feature A view. It ships finished.
// picked is the category that shows now. onPick runs with the new one when a visitor picks it.
export default function CategoryPicker({ picked, onPick }) {
  return (
    <label className="picker">
      Category
      <select name="category" value={picked} onChange={(event) => onPick(event.target.value)}>
        {["All", ...theme.categories].map((category) => (
          <option key={category} value={category}>
            {category}
          </option>
        ))}
      </select>
    </label>
  );
}
