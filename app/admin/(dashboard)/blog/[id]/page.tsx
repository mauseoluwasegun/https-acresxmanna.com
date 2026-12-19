import { BlogForm } from "@/components/admin/BlogForm";

export default async function EditPost({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <BlogForm id={id} />;
}
