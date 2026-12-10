import { Suspense } from "react";
import { PageHeader, GridSkeleton } from "@/components/layout/primitives";
import { MoodShelf } from "@/components/shelf/mood-shelf";
import { getT, pageMeta } from "@/i18n/server";

export const generateMetadata = () => pageMeta("nav.bookshelf", "shelf.books.lead");

const PATHS = [
  {
    "id": "classics",
    "href": "/books?q=classics&field=subject"
  },
  {
    "id": "poetry",
    "href": "/books?q=poetry&field=subject"
  },
  {
    "id": "scifi",
    "href": "/books?q=science%20fiction&field=subject"
  },
  {
    "id": "philosophy",
    "href": "/books?q=philosophy&field=subject"
  },
  {
    "id": "latam",
    "href": "/books?q=latin%20american%20literature&field=subject"
  },
  {
    "id": "japan",
    "href": "/books?q=japanese%20literature&field=subject"
  }
];

export default async function Page() {
  const t = await getT();
  return (
    <>
      <PageHeader eyebrow={t("nav.bookshelf")} title={t("shelf.books.title")} lead={t("shelf.books.lead")} />
      <Suspense fallback={<GridSkeleton />}>
        <MoodShelf kind="books" paths={PATHS} />
      </Suspense>
    </>
  );
}
