import Login from "@/components/Login";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Sign in") };
}

export default function LoginPage() {
  return <Login />;
}