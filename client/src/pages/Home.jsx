import Card from "../components/Card.jsx";

// The home page. onSave is for session 5. Leave it there until then.
// S04 step 2: in place of the one card, loop over items here.
export default function Home({ items, onSave }) {
  return (
    <main className="grid">
      <Card item={items[items.length - 1]} />
    </main>
  );
}
