import type { Metadata } from "next";
import { notFound } from "next/navigation";
import StudyReader from "@/components/work/StudyReader";
import { STUDIES, getStudy, studyHref } from "@/content/work";
import styles from "./page.module.css";

/** The case study at its public address, under the new header. */
export function generateStaticParams() {
  return STUDIES.map((study) => ({ slug: study.slug }));
}

export async function generateMetadata({ params }: PageProps<"/temp/work/[slug]">): Promise<Metadata> {
  const study = getStudy((await params).slug);
  if (!study) return {};
  return {
    title: study.title,
    description: study.subtitle,
    alternates: { canonical: studyHref(study.slug) },
  };
}

export default async function StudyPage({ params }: PageProps<"/temp/work/[slug]">) {
  const study = getStudy((await params).slug);
  if (!study) notFound();
  return (
    <main id="main" className={styles.page} data-accent={study.accent ?? "blue"}>
      <StudyReader study={study} />
    </main>
  );
}
