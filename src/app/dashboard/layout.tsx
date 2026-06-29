import { auth } from "~/server/auth";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function DashboardLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	const session = await auth();
	
	// Server-side protection: redirect if not logged in
	if (!session) {
		redirect("/auth/signin");
	}

	return (
		<div className="min-h-screen bg-[#FAFAFA] text-gray-900 font-sans">
			{/* Top Navigation */}
			<nav className="bg-white border-b border-gray-200 px-8 py-4 flex justify-between items-center shadow-sm sticky top-0 z-40">
				<div className="flex items-center gap-2">
					<div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center shadow-inner">
						<span className="text-white font-bold text-xl leading-none">E</span>
					</div>
					<h1 className="text-2xl font-bold tracking-tight text-gray-800">
						Easy<span className="text-green-500">SLR</span>
					</h1>
				</div>
				<div className="flex items-center gap-6">
					<div className="flex flex-col items-end">
						<span className="text-sm font-semibold text-gray-800">
							{session.user.name}
						</span>
						<span className="text-xs text-gray-500">
							{session.user.email}
						</span>
					</div>
					<Link
						href="/api/auth/signout"
						className="px-4 py-2 text-sm font-medium text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
					>
						Sign Out
					</Link>
				</div>
			</nav>

			{/* Main Content Area */}
			<main className="max-w-6xl mx-auto p-8">
				{children}
			</main>
		</div>
	);
}
