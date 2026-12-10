import { Suspense } from "react";
import { PageHeader, GridSkeleton } from "@/components/layout/primitives";
import { MoodShelf } from "@/components/shelf/mood-shelf";
import { getT, pageMeta } from "@/i18n/server";

export const generateMetadata = () => pageMeta("nav.cinema", "shelf.movies.lead");

const PATHS = [
  {
    "id": "noir",
    "href": "/movies?q=film%20noir"
  },
  {
    "id": "nouvelle",
    "href": "/movies?q=Jean-Luc%20Godard&field=person"
  },
  {
    "id": "kurosawa",
    "href": "/movies?q=Akira%20Kurosawa&field=person"
  },
  {
    "id": "almodovar",
    "href": "/movies?q=Pedro%20Almod%C3%B3var&field=person"
  },
  {
    "id": "wongkarwai",
    "href": "/movies?q=Wong%20Kar-wai&field=person"
  },
  {
    "id": "ghibli",
    "href": "/movies?q=Hayao%20Miyazaki&field=person"
  }
];

export default async function Page() {
  const t = await getT();
  return (
    <>
      <PageHeader eyebrow={t("nav.cinema")} title={t("shelf.movies.title")} lead={t("shelf.movies.lead")} />
      <Suspense fallback={<GridSkeleton />}>
        <MoodShelf kind="movies" paths={PATHS} />
      </Suspense>
    </>
  );
}
