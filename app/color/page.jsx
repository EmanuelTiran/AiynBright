import ColorChanger from "@/components/Color";
import { getT } from "@/lib/i18n/server";
import ColorLanding from "@/components/ColorLanding";
import { getCurrentUserDTO } from "@/server/data/current-user";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Color screening") };
}

export default async function ColorPage() {
  const user = await getCurrentUserDTO();

  if (!user) {
    return <ColorLanding />;
  }

  return <ColorChanger user={user} />;
}
