import Link from "next/link";
import { SearchForm } from "@/components/SearchForm";

export default function NotFound() {
  return (
    <div className="container prose">
      <h1>Page not found</h1>
      <p>This car may have been sold, or the link is wrong. Try a new search:</p>
      <SearchForm compact />
      <p><Link href="/">Back to home</Link></p>
    </div>
  );
}
