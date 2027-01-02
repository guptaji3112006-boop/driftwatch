import { Link, Navigate, useParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

// The docs are read from the docs/ folder when the site is built, so the site always matches those files
const files = import.meta.glob("../../../docs/*.md", { query: "?raw", import: "default", eager: true });

const pages = Object.entries(files)
  .map(([path, text]) => {
    const file = path.split("/").pop().replace(/\.md$/, "");
    const slug = file === "README" ? "index" : file;
    const heading = text.match(/^#\s+(.+)$/m);
    const title = heading ? heading[1].replace(/^\d+\.\s*/, "") : file;
    return { slug, title, text };
  })
  .sort((a, b) => (a.slug === "index" ? -1 : b.slug === "index" ? 1 : a.slug.localeCompare(b.slug)));

// Links such as "02-setup.md" inside the docs become links to the matching docs page
function docLink(href) {
  const match = href.match(/^(?:\.\/)?((?:\d\d-[\w-]+)|README)\.md(#.*)?$/);
  if (!match) return null;
  const slug = match[1] === "README" ? "index" : match[1];
  return { to: slug === "index" ? "/docs" : `/docs/${slug}`, hash: match[2] || "" };
}

const components = {
  a({ href = "", children }) {
    const doc = docLink(href);
    if (doc) {
      return (
        <Link className="text-indigo-700 underline" to={`${doc.to}${doc.hash}`}>
          {children}
        </Link>
      );
    }
    const external = /^https?:/.test(href);
    return (
      <a
        href={href}
        className="text-indigo-700 underline"
        {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
      >
        {children}
      </a>
    );
  },
  h1: ({ children }) => <h1 className="mt-2 text-4xl font-semibold tracking-tight">{children}</h1>,
  h2: ({ children }) => <h2 className="mb-3 mt-12 text-2xl font-semibold">{children}</h2>,
  h3: ({ children }) => <h3 className="mb-2 mt-8 text-lg font-semibold">{children}</h3>,
  p: ({ children }) => <p className="my-4 text-slate-700">{children}</p>,
  ul: ({ children }) => <ul className="my-4 list-disc space-y-1 pl-6 text-slate-700">{children}</ul>,
  ol: ({ children }) => <ol className="my-4 list-decimal space-y-1 pl-6 text-slate-700">{children}</ol>,
  pre: ({ children }) => (
    <pre className="my-4 overflow-x-auto rounded-lg bg-slate-950 p-4 text-sm leading-6 text-slate-100">{children}</pre>
  ),
  code: ({ className, children }) =>
    className ? (
      <code className={className}>{children}</code>
    ) : (
      <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-sm">{children}</code>
    ),
  table: ({ children }) => (
    <div className="my-4 overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="border-b border-slate-300 py-2 pr-4 font-semibold">{children}</th>,
  td: ({ children }) => <td className="border-b border-slate-200 py-2 pr-4 align-top">{children}</td>,
};

function DocsPage() {
  const { slug = "index" } = useParams();
  const page = pages.find((p) => p.slug === slug);
  if (!page) return <Navigate to="/docs" replace />;

  return (
    <div className="gap-10 py-10 md:grid md:grid-cols-[14rem_1fr]">
      <nav aria-label="Documentation pages" className="mb-8 flex flex-col gap-2 text-sm md:sticky md:top-6 md:self-start">
        {pages.map((p) => (
          <Link
            key={p.slug}
            to={p.slug === "index" ? "/docs" : `/docs/${p.slug}`}
            aria-current={p.slug === slug ? "page" : undefined}
            className={p.slug === slug ? "font-semibold text-indigo-700" : "text-slate-600 hover:text-indigo-700"}
          >
            {p.title}
          </Link>
        ))}
      </nav>
      <article className="min-w-0 max-w-3xl leading-7">
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
          {page.text}
        </ReactMarkdown>
      </article>
    </div>
  );
}

export default DocsPage;
