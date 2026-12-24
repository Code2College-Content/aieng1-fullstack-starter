import { Link } from "react-router";
import { numberText, imageUrl, theme } from "../lib/theme.js";

// S03: one card shows one record. The record arrives as the prop item.
// numberText(item.amount) gives the amount with your option's word for it, for example
// "3 spots left", and "1 spot left" when the amount is exactly 1.
// imageUrl(file) gives the address of a picture in theme/img.
export default function Card({ item, onSave }) {
  return (
    <article className="card">
      {item.image && <img src={imageUrl(item.image)} alt="" />}
      <h3>{item.name}</h3>
      <p>{item.blurb}</p>
      <p className="category">{item.category}</p>
      <p className="amount">
        {numberText(item.amount)}
      </p>
      {item.amount === 0 ? (
        <p className="none">{theme.none_word}</p>
      ) : (
        <Link className="request" to={"/send?item=" + item.id}>
          {theme.nouns.request_button}
        </Link>
      )}
      {onSave && (
        <button type="button" className="save" onClick={() => onSave(item)}>
          Save
        </button>
      )}
    </article>
  );
}
