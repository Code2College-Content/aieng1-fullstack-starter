import { numberText, imageUrl } from "../lib/theme.js";

// S03: one card shows one record. The record arrives as the prop item.
// numberText(item.amount) gives the amount with your option's word for it, for example
// "3 spots left", and "1 spot left" when the amount is exactly 1.
// imageUrl(file) gives the address of a picture in theme/img.
export default function Card({ item, onSave }) {
  return (
    <article className="card">
      <h3>{item.name}</h3>
      {/* S03 step 2: the rest of the record goes here. Step 3's picture goes above the name. */}
      {onSave && (
        <button type="button" className="save" onClick={() => onSave(item)}>
          Save
        </button>
      )}
    </article>
  );
}
