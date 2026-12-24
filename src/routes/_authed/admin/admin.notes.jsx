import { createFileRoute } from "@tanstack/react-router";
import { ResourceManager } from "@/components/admin/ResourceManager";

export const Route = createFileRoute("/_authed/admin/notes")({
  component: () => <ResourceManager kind="note" />,
});