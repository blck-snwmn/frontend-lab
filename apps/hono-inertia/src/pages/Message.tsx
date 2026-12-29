import { Head, Link, useForm } from "@inertiajs/react";
import type { FormEvent } from "react";

type MessageProps = {
  title: string;
  message: string;
  updateCount: number;
  updatedAt: string | null;
};

function formatUpdatedAt(updatedAt: string | null) {
  if (!updatedAt) {
    return "Not updated yet";
  }

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "medium",
  }).format(new Date(updatedAt));
}

export default function Message({ title, message, updateCount, updatedAt }: MessageProps) {
  const { data, setData, post, processing } = useForm({
    message: "",
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    post("/message");
  }

  return (
    <main className="page">
      <Head title={title} />

      <nav className="nav">
        <Link href="/" className="navLink">
          Home
        </Link>
        <Link href="/about" className="navLink">
          About
        </Link>
        <Link href="/message" className="navLink active">
          Message
        </Link>
      </nav>

      <section className="panel">
        <p className="eyebrow">Update example</p>
        <h1>{title}</h1>
        <p className="lead">
          A POST updates the value on the server, and the page re-renders with the props from the
          redirect.
        </p>

        <section className="savedMessage" aria-labelledby="saved-message-heading">
          <p className="sectionLabel" id="saved-message-heading">
            Saved message
          </p>
          <p className="savedMessageText">{message}</p>
          <dl className="metaList">
            <div>
              <dt>Update count</dt>
              <dd>{updateCount}</dd>
            </div>
            <div>
              <dt>Last updated</dt>
              <dd>{formatUpdatedAt(updatedAt)}</dd>
            </div>
          </dl>
        </section>

        <form className="messageForm" onSubmit={submit}>
          <label className="fieldLabel" htmlFor="message">
            New message
          </label>
          <textarea
            id="message"
            className="messageInput"
            name="message"
            rows={4}
            value={data.message}
            onChange={(event) => setData("message", event.target.value)}
          />
          <button className="button" disabled={processing} type="submit">
            {processing ? "Updating..." : "Update message"}
          </button>
        </form>
      </section>
    </main>
  );
}
