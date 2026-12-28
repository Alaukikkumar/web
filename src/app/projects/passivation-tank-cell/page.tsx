import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { TankCellViewer } from "@/components/projects/tank-cell/TankCellViewer";
import { tankCell } from "@/components/projects/tank-cell/content";
import { steps } from "@/components/projects/tank-cell/cycle";
import { JsonLd } from "@/components/seo/JsonLd";
import { ButtonLink } from "@/components/ui/Primitives";
import { site } from "@/data/site";
import { breadcrumbNode, graph, ids } from "@/lib/seo";
import { pad } from "@/lib/utils";

const title = `${tankCell.title} — Interactive 3D Concept`;

export const metadata: Metadata = {
  title,
  description: tankCell.summary,
  alternates: { canonical: tankCell.path },
  openGraph: { type: "article", url: tankCell.path, title: `${title} | ${site.name}`, description: tankCell.summary },
  twitter: { card: "summary_large_image", title: `${title} | ${site.name}`, description: tankCell.summary },
};

const structuredData = graph(
  {
    "@type": "CreativeWork",
    "@id": `${site.url}${tankCell.path}#work`,
    name: title,
    description: tankCell.summary,
    url: `${site.url}${tankCell.path}`,
    image: `${site.url}${tankCell.poster}`,
    inLanguage: "en",
    author: { "@id": ids.person },
    isPartOf: { "@id": ids.website },
  },
  breadcrumbNode([
    { name: "Home", path: "/" },
    { name: tankCell.title, path: tankCell.path },
  ]),
);

export default function PassivationTankCellPage() {
  return (
    <article aria-labelledby="project-title">
      <JsonLd data={structuredData} />
      <header className="container-x pb-10 pt-28 md:pb-14 md:pt-36">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-3">
            <li>
              <Link href="/#projects" className="label flex items-center gap-2 text-muted transition-colors hover:text-fg">
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                Projects
              </Link>
            </li>
            <li className="label" aria-hidden="true">
              /
            </li>
            <li className="label text-fg" aria-current="page">
              {tankCell.title}
            </li>
          </ol>
        </nav>
        <h1 id="project-title" className="display mt-8 text-[clamp(2.3rem,6vw,5.5rem)]">
          {tankCell.title}
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">{tankCell.summary}</p>
      </header>

      <div className="container-x">
        <TankCellViewer />

        <section aria-labelledby="layout-title" className="py-14 md:py-20">
          <h2 id="layout-title" className="text-2xl font-semibold uppercase tracking-[-0.03em] text-fg md:text-3xl">
            What the layout works out
          </h2>
          <ul className="mt-8 grid gap-px border border-line bg-line md:grid-cols-2">
            {tankCell.parts.map((part) => (
              <li key={part.title} className="bg-bg p-6">
                <h3 className="text-lg font-semibold text-fg">{part.title}</h3>
                <p className="mt-2 leading-relaxed text-muted">{part.detail}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="cycle-title" className="border-t border-line py-14 md:py-20">
          <h2 id="cycle-title" className="text-2xl font-semibold uppercase tracking-[-0.03em] text-fg md:text-3xl">
            The cycle shown
          </h2>
          <ol className="mt-8 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {steps.map((step, i) => (
              <li key={i} className="flex items-baseline gap-4 bg-bg px-5 py-4">
                <span className="label text-accent">{pad(i + 1)}</span>
                <span className="text-fg">{step.label}</span>
              </li>
            ))}
          </ol>
          <p className="mt-6 max-w-2xl leading-relaxed text-muted">
            This is a concept model with a simplified robot. Timing is for viewing only. Reach, joint limits, tank sizing and
            guarding all need to be confirmed for a real installation, including a risk assessment.
          </p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/#contact">Discuss a robot cell</ButtonLink>
            <ButtonLink href="/#projects" variant="ghost">
              View all projects
            </ButtonLink>
          </div>
        </section>
      </div>
    </article>
  );
}
