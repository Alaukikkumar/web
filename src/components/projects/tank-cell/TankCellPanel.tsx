import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { DemoBadge } from "@/components/ui/Primitives";
import { tankCell } from "./content";

/** Home-page card. Shows a still image so the home page never downloads the 3D viewer. */
export function TankCellPanel() {
  return (
    <article
      aria-labelledby="project-tank-cell-title"
      className="group relative mt-6 grid gap-10 border border-line bg-surface/40 p-5 transition-colors duration-500 hover:border-line-strong sm:p-8 md:mt-8 lg:grid-cols-12 lg:items-center lg:gap-12 lg:p-10"
    >
      <div className="lg:col-span-5">
        <DemoBadge>Concept design</DemoBadge>
        <h3 id="project-tank-cell-title" className="display mt-8 text-[clamp(2rem,3.4vw,3.2rem)] leading-[0.95]">
          {tankCell.title}
        </h3>
        <p className="mt-4 font-mono text-[11px] uppercase leading-relaxed tracking-[0.1em] text-muted">{tankCell.category}</p>
        <p className="mt-6 leading-relaxed text-fg/90">{tankCell.summary}</p>
        <Link
          href={tankCell.path}
          className="btn btn-ghost mt-8 after:absolute after:inset-0 after:content-[''] group-hover:border-fg"
        >
          Open 3D animation
          <ArrowUpRight className="btn-arrow size-4" aria-hidden="true" />
        </Link>
      </div>
      <div className="panel corner-marks grid-bg lg:col-span-7">
        {/* eslint-disable-next-line @next/next/no-img-element -- static export serves pre-optimized images */}
        <img src={tankCell.poster} alt={tankCell.alt} width={1200} height={900} loading="lazy" decoding="async" className="h-auto w-full" />
      </div>
    </article>
  );
}
