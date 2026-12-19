import { JobForm } from "@/components/admin/JobForm";

export default async function EditJob({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <JobForm id={id} />;
}
