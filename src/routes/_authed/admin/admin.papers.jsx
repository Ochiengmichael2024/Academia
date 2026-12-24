import { createFileRoute } from "@tanstack/react-router";
import { ResourceManager } from "@/components/admin/ResourceManager";

export const Route = createFileRoute("/_authed/admin/papers")({
  component: () => <ResourceManager kind="paper" />,
});