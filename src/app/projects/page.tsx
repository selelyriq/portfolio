import { redirect } from "next/navigation";

// The catalog folded into the homepage. Keep this route as a redirect so existing
// /projects links land on the homepage albums section.
export default function ProjectsPage() {
  redirect("/#albums");
}
