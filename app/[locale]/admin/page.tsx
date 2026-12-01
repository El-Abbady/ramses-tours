import { redirect } from "@/i18n/routing";
import { createClient } from "@/lib/supabase/server";
import { isAllowedAdminEmail } from "@/lib/admin-auth";
import AdminDashboardClient from "../../../components/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !isAllowedAdminEmail(user.email)) {
    redirect({ href: "/admin/login", locale });
  }

  const [{ data: tours }, { data: bookings }] = await Promise.all([
    supabase
      .from("tours")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("bookings")
      .select("*")
      .order("created_at", { ascending: false }),
  ]);

  return (
    <div className="pb-16">
      <AdminDashboardClient
        initialTours={tours || []}
        initialBookings={bookings || []}
        userEmail={user?.email || ""}
      />
    </div>
  );
}
