import { redirect } from "next/navigation";
import { auth } from "~/server/auth";

export default async function Home() {
  const session = await auth();

  // If logged in → go straight to dashboard
  // If not → go to sign in
  if (session?.user) {
    redirect("/dashboard");
  } else {
    redirect("/auth/signin");
  }
}
