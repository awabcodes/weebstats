import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-24">
      <h1 className="text-4xl">Nothing here</h1>
      <p className="mt-3 text-muted-foreground">That profile isn&apos;t connected to this install, or the page doesn&apos;t exist.</p>
      <Link href="/" className="mt-6 inline-block text-neon hover:underline">Go to the start page</Link>
    </main>
  );
}
