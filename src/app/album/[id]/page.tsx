import { portfolioData } from "@/data/projects";
import CinematicAlbum from "@/components/Gallery/CinematicAlbum";
import { notFound } from "next/navigation";

interface AlbumPageProps {
  params: Promise<{ id: string }>;
}

export default async function AlbumPage({ params }: AlbumPageProps) {
  const { id } = await params;
  const project = portfolioData.projects.find((p) => p.id === id);

  if (!project) {
    notFound();
  }

  return <CinematicAlbum project={project!} />;
}
