import Field from "@/components/Field";
import { getT } from "@/lib/i18n/server";
import GuestProductPreview from "@/components/GuestProductPreview";
import { getCurrentUserDTO } from "@/server/data/current-user";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Visual-field screening") };
}

export default async function FieldPage() {
  const user = await getCurrentUserDTO();

  if (!user) {
    return <GuestProductPreview product="field" />;
  }

  return <Field user={user} />;
}
