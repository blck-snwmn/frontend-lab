import { Head, Link } from "@inertiajs/react";

type AboutProps = {
  title: string;
  stack: string[];
};

export default function About({ title, stack }: AboutProps) {
  return (
    <main className="page">
      <Head title={title} />

      <nav className="nav">
        <Link href="/" className="navLink">
          Home
        </Link>
        <Link href="/about" className="navLink active">
          About
        </Link>
        <Link href="/message" className="navLink">
          Message
        </Link>
      </nav>

      <section className="panel">
        <p className="eyebrow">Inertia page</p>
        <h1>{title}</h1>
        <p className="lead">
          A Hono route returns an Inertia page object, and React renders it as a page component.
        </p>
        <ul className="stackList">
          {stack.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <Link href="/" className="button secondary">
          Back to Home
        </Link>
      </section>
    </main>
  );
}
