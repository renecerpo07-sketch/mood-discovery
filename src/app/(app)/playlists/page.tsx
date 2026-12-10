import { Suspense } from "react";
import { PageHeader, GridSkeleton } from "@/components/layout/primitives";
import { MoodShelf } from "@/components/shelf/mood-shelf";
import { getT, pageMeta } from "@/i18n/server";

export const generateMetadata = () => pageMeta("nav.playlists", "shelf.music.lead");

const PATHS = [
  {
    "id": "lofi",
    "href": "/music?q=lofi&field=track"
  },
  {
    "id": "jazz",
    "href": "/music?q=jazz&field=track"
  },
  {
    "id": "synth",
    "href": "/music?q=synthwave&field=track"
  },
  {
    "id": "classical",
    "href": "/music?q=classical&field=track"
  },
  {
    "id": "latin",
    "href": "/music?q=bossa%20nova&field=track"
  },
  {
    "id": "indie",
    "href": "/music?q=indie%20folk&field=track"
  }
];

export default async function Page() {
  const t = await getT();
  return (
    <>
      <PageHeader eyebrow={t("nav.playlists")} title={t("shelf.music.title")} lead={t("shelf.music.lead")} />
      <Suspense fallback={<GridSkeleton />}>
        <MoodShelf kind="music" paths={PATHS} />
      </Suspense>
    </>
  );
}
