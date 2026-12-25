import { CityGame } from '@/components/city/CityGame';
import { Principles } from '@/components/city/Principles';
import { ProjectLinks } from '@/components/city/ProjectLinks';
import { PortalHeader } from '@/components/PortalHeader';
import { DISTRICTS, ESTATE } from '@/config/estate';

export default function HubPage() {
  return (
    <div className="flex min-h-screen flex-col bg-surface-base">
      <PortalHeader />
      <main className="flex-1">
        <CityGame />

        <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:py-16">
          <section id="projects">
            <h2 className="font-display text-3xl font-black sm:text-4xl">
              Every project, no walking
            </h2>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-content-secondary">
              The same {ESTATE.length} projects as the city above, grouped by
              district. The Parquet tools have their documentation on this site.
              The rest keep theirs with the source.
            </p>
            {DISTRICTS.map((district) => (
              <div
                key={district.id}
                className="mt-10 grid gap-x-10 gap-y-4 border-t-2 border-edge-strong pt-4 lg:grid-cols-[14rem_1fr]"
              >
                <div>
                  <h3 className="font-display text-xl font-black">
                    {district.theme}
                  </h3>
                  <p className="mt-1 text-sm text-content-muted">
                    {district.name}. {district.summary}
                  </p>
                </div>
                <ul className="divide-y divide-edge-subtle">
                  {ESTATE.filter((p) => p.district === district.id).map(
                    (project) => (
                      <li
                        key={project.id}
                        id={project.id}
                        className="grid gap-x-6 gap-y-2 py-4 first:pt-0 md:grid-cols-[1fr_15rem]"
                      >
                        <div>
                          <h4 className="text-base font-bold text-content-primary">
                            {project.name}
                          </h4>
                          <p className="mt-0.5 text-base text-content-secondary">
                            {project.line}
                          </p>
                        </div>
                        <div className="space-y-1.5">
                          <p className="text-sm text-content-muted">
                            {project.status}. {project.stack}.
                          </p>
                          <ProjectLinks project={project} />
                        </div>
                      </li>
                    ),
                  )}
                </ul>
              </div>
            ))}
          </section>

          <section id="principles" className="mt-20">
            <h2 className="font-display text-3xl font-black sm:text-4xl">
              The six principles
            </h2>
            <p className="mt-3 mb-6 max-w-2xl text-base leading-relaxed text-content-secondary">
              What the city's people will tell you, with the project each one
              comes from. Skip this part if you would rather find them yourself.
            </p>
            <Principles />
          </section>
        </div>
      </main>
    </div>
  );
}
