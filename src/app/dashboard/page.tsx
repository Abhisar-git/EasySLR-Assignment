"use client";

import { useState } from "react";
import Link from "next/link";
import { api } from "~/trpc/react";

export default function DashboardPage() {
	const [showModal, setShowModal] = useState(false);
	const [newProjectName, setNewProjectName] = useState("");
	const [newProjectDesc, setNewProjectDesc] = useState("");

	// Queries
	const { data: org, isLoading: orgLoading } = api.org.getMyOrg.useQuery();
	const { data: projects, isLoading: projectsLoading, refetch: refetchProjects } = api.project.list.useQuery();

	// Mutation
	const createProject = api.project.create.useMutation({
		onSuccess: () => {
			setNewProjectName("");
			setNewProjectDesc("");
			setShowModal(false);
			// Refresh the projects list to show the new one
			void refetchProjects();
		},
	});

	const handleCreateProject = (e: React.FormEvent) => {
		e.preventDefault();
		createProject.mutate({
			name: newProjectName,
			description: newProjectDesc,
		});
	};

	if (orgLoading || projectsLoading) {
		return (
			<div className="flex justify-center items-center h-64">
				<div className="flex flex-col items-center gap-4">
					<div className="w-8 h-8 border-4 border-green-500 border-t-transparent rounded-full animate-spin"></div>
					<p className="text-gray-500 font-medium animate-pulse">Loading workspace...</p>
				</div>
			</div>
		);
	}

	if (!org) {
		return (
			<div className="text-center mt-20 p-8 bg-red-50 rounded-2xl border border-red-100">
				<h2 className="text-xl font-bold text-red-600 mb-2">Workspace Not Found</h2>
				<p className="text-red-500/80">There was an issue loading your organization. Please contact support.</p>
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-10 animate-in fade-in slide-in-from-bottom-4 duration-500 ease-out">
			{/* Header Section */}
			<div className="flex justify-between items-end">
				<div>
					<p className="text-sm font-bold text-green-500 tracking-wider uppercase mb-1">Your Workspace</p>
					<h2 className="text-4xl font-extrabold text-gray-900 tracking-tight">{org.name}</h2>
				</div>
				<button
					onClick={() => setShowModal(true)}
					className="bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-xl font-bold shadow-md hover:shadow-lg transition-all active:scale-95 flex items-center gap-2"
				>
					<span className="text-xl leading-none">+</span> New Project
				</button>
			</div>

			{/* Projects Grid */}
			<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
				{projects?.length === 0 ? (
					<div className="col-span-full py-20 flex flex-col items-center justify-center bg-white rounded-3xl border-2 border-dashed border-gray-200">
						<div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
							<span className="text-2xl">📁</span>
						</div>
						<h3 className="text-xl font-bold text-gray-800">No projects yet</h3>
						<p className="text-gray-500 mt-2 font-medium">Create your first systematic review project to get started.</p>
						<button 
							onClick={() => setShowModal(true)}
							className="mt-6 text-green-500 font-bold hover:text-green-600 transition-colors"
						>
							Click here to create one →
						</button>
					</div>
				) : (
					projects?.map((project) => (
						<Link href={`/dashboard/${project.id}`} key={project.id} className="block group h-full">
							<div className="bg-white p-8 rounded-3xl border border-gray-200 shadow-sm hover:shadow-xl hover:border-green-300 transition-all duration-300 h-full flex flex-col relative overflow-hidden">
								{/* Decorative top border */}
								<div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-green-400 to-emerald-500 transform origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300"></div>
								
								<h3 className="text-2xl font-bold text-gray-900 group-hover:text-green-600 transition-colors">
									{project.name}
								</h3>
								<p className="text-gray-500 mt-3 flex-grow line-clamp-3 leading-relaxed">
									{project.description || <span className="italic text-gray-400">No description provided.</span>}
								</p>
								
								<div className="mt-8 pt-4 border-t border-gray-100 flex items-center justify-between">
									<span className="text-sm font-bold text-gray-400 uppercase tracking-wider">
										View Review
									</span>
									<div className="w-8 h-8 rounded-full bg-green-50 text-green-600 flex items-center justify-center group-hover:bg-green-500 group-hover:text-white transition-colors duration-300">
										→
									</div>
								</div>
							</div>
						</Link>
					))
				)}
			</div>

			{/* Create Project Modal */}
			{showModal && (
				<div className="fixed inset-0 bg-gray-900/40 flex justify-center items-center backdrop-blur-sm z-50 p-4">
					<div className="bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl animate-in zoom-in-95 duration-200">
						<div className="flex justify-between items-center mb-6">
							<h2 className="text-2xl font-extrabold text-gray-900">Create New Project</h2>
							<button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 text-xl font-bold">&times;</button>
						</div>
						
						<form onSubmit={handleCreateProject} className="flex flex-col gap-5">
							<div>
								<label className="block text-sm font-bold text-gray-700 mb-2 uppercase tracking-wide">Project Name</label>
								<input
									type="text"
									required
									className="w-full border-2 border-gray-200 rounded-xl p-4 text-lg focus:border-green-500 focus:ring-0 outline-none transition-all placeholder:text-gray-300 font-medium"
									placeholder="e.g. AI in Healthcare SLR"
									value={newProjectName}
									onChange={(e) => setNewProjectName(e.target.value)}
								/>
							</div>
							<div>
								<label className="block text-sm font-bold text-gray-700 mb-2 uppercase tracking-wide">Description <span className="text-gray-400 font-normal lowercase">(Optional)</span></label>
								<textarea
									className="w-full border-2 border-gray-200 rounded-xl p-4 text-base focus:border-green-500 focus:ring-0 outline-none transition-all min-h-[120px] resize-none placeholder:text-gray-300 font-medium"
									placeholder="Brief description of your review scope..."
									value={newProjectDesc}
									onChange={(e) => setNewProjectDesc(e.target.value)}
								/>
							</div>

							<div className="flex gap-3 mt-6">
								<button
									type="button"
									onClick={() => setShowModal(false)}
									className="flex-1 py-4 rounded-xl font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors"
								>
									Cancel
								</button>
								<button
									type="submit"
									disabled={createProject.isPending}
									className="flex-1 py-4 rounded-xl font-bold text-white bg-green-500 hover:bg-green-600 transition-colors disabled:opacity-50 shadow-md hover:shadow-lg"
								>
									{createProject.isPending ? "Creating..." : "Create Project"}
								</button>
							</div>
						</form>
					</div>
				</div>
			)}
		</div>
	);
}
