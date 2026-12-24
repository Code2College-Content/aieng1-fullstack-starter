import Card from "../components/Card.jsx";

// The home page: one card for every record in the data.
export default function Home({ items, onSave }) {
  return (
    <main className="grid">
      {items.map((item) => (
        <Card key={item.id} item={item} onSave={onSave} />
      ))}
    </main>
  );
}
