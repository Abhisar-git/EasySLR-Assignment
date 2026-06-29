"use client";

import { use, useState, useRef } from "react";
import * as XLSX from "xlsx";
import { api } from "~/trpc/react";

// The exact column headers from the PubMed sample_article_import.xlsx
const COLUMN_MAP = {
	PMID: 0,
	
	Title: 1,
	Authors: 2,
	Citation: 3,
	"First Author": 4,
	"Journal/Book": 5,
	"Publication Year": 6,
	"Create Date": 7,
	PMCID: 8,
	"NIHMS ID": 9,
	DOI: 10,
};

const DECISION_STYLES = {
	INCLUDE: "border-green-500 text-green-600 bg-green-50",
	EXCLUDE: "border-red-500 text-red-600 bg-red-50",
	MAYBE: "border-yellow-500 text-yellow-600 bg-yellow-50",
	PENDING: "border-gray-200 text-gray-400 bg-white",
};

export default function ProjectPage({
	params,
}: {
	params: Promise<{ projectId: string }>;
}) {
	const { projectId } = use(params);
	const fileInputRef = useRef<HTMLInputElement>(null);
	const [isParsing, setIsParsing] = useState(false);
	const [importError, setImportError] = useState("");
	const [importSuccess, setImportSuccess] = useState("");

	// ── Queries ──────────────────────────────────────────────────────────────
	const { data: project } = api.project.get.useQuery({ id: projectId });
	const {
		data: articles,
		isLoading: articlesLoading,
		refetch: refetchArticles,
	} = api.article.list.useQuery({ projectId });

	// ── Mutations ─────────────────────────────────────────────────────────────
	const bulkCreate = api.article.bulkCreate.useMutation({
		onSuccess: (result) => {
			setImportSuccess(
				`✅ Import complete! ${result.count} new article(s) added.`,
			);
			void refetchArticles();
		},
		onError: (err) => setImportError(err.message),
	});

	const reviewMutation = api.review.upsert.useMutation({
		onSuccess: () => void refetchArticles(),
	});

	// ── Excel Upload ──────────────────────────────────────────────────────────
	const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) return;

		setIsParsing(true);
		setImportError("");
		setImportSuccess("");

		try {
			const arrayBuffer = await file.arrayBuffer();
			const workbook = XLSX.read(arrayBuffer, { type: "array" });
			const sheetName = workbook.SheetNames[0]!;
			const sheet = workbook.Sheets[sheetName]!;
			// header: 1 → returns array of arrays (first row = headers)
			const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1 });
			const dataRows = rows.slice(1) as unknown[][];

			if (dataRows.length === 0) {
				setImportError("The file appears to be empty.");
				setIsParsing(false);
				return;
			}

			// Map each row to the article schema, skip rows with no PMID or Title
			const articlesToImport = dataRows
				.map((row) => ({
					pmid: String(row[COLUMN_MAP.PMID] ?? "").trim(),
					title: String(row[COLUMN_MAP.Title] ?? "").trim(),
					authors: String(row[COLUMN_MAP.Authors] ?? "").trim(),
					citation: String(row[COLUMN_MAP.Citation] ?? "").trim() || undefined,
					firstAuthor:
						String(row[COLUMN_MAP["First Author"]] ?? "").trim() || undefined,
					journalBook:
						String(row[COLUMN_MAP["Journal/Book"]] ?? "").trim() || undefined,
					publicationYear: row[COLUMN_MAP["Publication Year"]]
						? (isNaN(Number(row[COLUMN_MAP["Publication Year"]])) ? undefined : Number(row[COLUMN_MAP["Publication Year"]]))
						: undefined,
					createDate:
						String(row[COLUMN_MAP["Create Date"]] ?? "").trim() || undefined,
					pmcid: String(row[COLUMN_MAP.PMCID] ?? "").trim() || undefined,
					nihmsId:
						String(row[COLUMN_MAP["NIHMS ID"]] ?? "").trim() || undefined,
					doi: String(row[COLUMN_MAP.DOI] ?? "").trim() || undefined,
					projectId,
				}))
				.filter((a) => a.pmid && a.title); // skip incomplete rows

			if (articlesToImport.length === 0) {
				setImportError(
					"No valid rows found. Each row must have a PMID and Title.",
				);
				setIsParsing(false);
				return;
			}

			bulkCreate.mutate(articlesToImport);
		} catch (err) {
			setImportError(
				"Failed to read the file. Make sure it is a valid .xlsx file.",
			);
		} finally {
			setIsParsing(false);
			// Reset input so the same file can be re-uploaded
			if (fileInputRef.current) fileInputRef.current.value = "";
		}
	};

	// ── Computed stats ────────────────────────────────────────────────────────
	const includedCount =
		articles?.filter((a) => a.reviews?.some((r) => r.decision === "INCLUDE"))
			.length ?? 0;

	// ── Render ────────────────────────────────────────────────────────────────
	return (
		<div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500 ease-out">
			{/* Header */}
			<div className="bg-white p-8 rounded-3xl border border-gray-200 shadow-sm flex justify-between items-center">
				<div>
					<p className="text-sm font-bold text-green-500 tracking-wider uppercase mb-1">
						Project Workspace
					</p>
					<h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">
						{project?.name ?? "Loading..."}
					</h2>
					{project?.description && (
						<p className="text-gray-500 mt-1 font-medium">
							{project.description}
						</p>
					)}
				</div>
				<div className="flex gap-4">
					<div className="bg-green-50 px-5 py-3 rounded-xl border border-green-100 flex flex-col items-center">
						<span className="text-2xl font-bold text-green-600">
							{articles?.length ?? 0}
						</span>
						<span className="text-xs font-semibold text-green-500 uppercase tracking-wide">
							Imported
						</span>
					</div>
					<div className="bg-blue-50 px-5 py-3 rounded-xl border border-blue-100 flex flex-col items-center">
						<span className="text-2xl font-bold text-blue-600">
							{includedCount}
						</span>
						<span className="text-xs font-semibold text-blue-500 uppercase tracking-wide">
							Included
						</span>
					</div>
				</div>
			</div>

			{/* Upload Zone */}
			<div className="bg-white rounded-3xl border-2 border-dashed border-gray-300 p-10 flex flex-col items-center justify-center transition-colors hover:bg-gray-50 hover:border-green-400">
				<div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center mb-4">
					<span className="text-2xl">📄</span>
				</div>
				<h3 className="text-lg font-bold text-gray-800">
					Upload Excel File of Articles
				</h3>
				<p className="text-gray-500 mt-1 text-center max-w-md text-sm font-medium">
					Upload a PubMed-exported <code>.xlsx</code> file. Duplicate PMIDs are
					automatically skipped.
				</p>

				<input
					type="file"
					accept=".xlsx,.xls"
					className="hidden"
					ref={fileInputRef}
					onChange={handleFileUpload}
				/>
				<button
					onClick={() => fileInputRef.current?.click()}
					disabled={isParsing || bulkCreate.isPending}
					className="mt-5 bg-green-500 hover:bg-green-600 text-white px-6 py-3 rounded-xl font-bold shadow-md transition-all active:scale-95 disabled:opacity-50"
				>
					{isParsing || bulkCreate.isPending ? "Importing..." : "Browse Files"}
				</button>

				{importSuccess && (
					<p className="mt-4 text-green-600 font-bold text-sm">
						{importSuccess}
					</p>
				)}
				{importError && (
					<p className="mt-4 text-red-500 font-bold text-sm">{importError}</p>
				)}
			</div>

			{/* Articles Table */}
			<div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
				<div className="p-6 border-b border-gray-100 bg-gray-50/50">
					<h3 className="text-lg font-bold text-gray-900">
						Articles for Review
					</h3>
				</div>

				{articlesLoading ? (
					<div className="flex justify-center items-center p-16">
						<div className="w-8 h-8 border-4 border-green-500 border-t-transparent rounded-full animate-spin" />
					</div>
				) : !articles || articles.length === 0 ? (
					<div className="py-20 flex flex-col items-center justify-center">
						<span className="text-4xl mb-4">🔬</span>
						<h4 className="text-lg font-bold text-gray-700">No articles yet</h4>
						<p className="text-gray-500 mt-1 text-sm">
							Upload an Excel file above to get started.
						</p>
					</div>
				) : (
					<div className="overflow-x-auto">
						<table className="w-full text-left border-collapse">
							<thead>
								<tr className="bg-gray-50 border-b border-gray-100 text-xs font-bold text-gray-500 uppercase tracking-wider">
									<th className="p-4 pl-6 w-24">PMID</th>
									<th className="p-4 w-2/5">Article Details</th>
									<th className="p-4">Journal & Year</th>
									<th className="p-4 pr-6 w-56 text-center">Decision</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-gray-100">
								{articles.map((article) => {
									const existingDecision =
										article.reviews?.[0]?.decision ?? "PENDING";

									return (
										<tr
											key={article.id}
											className="hover:bg-gray-50/50 transition-colors group"
										>
											<td className="p-4 pl-6 align-top">
												<a
													href={`https://pubmed.ncbi.nlm.nih.gov/${article.pmid}`}
													target="_blank"
													rel="noreferrer"
													className="text-blue-500 hover:underline font-medium text-sm"
												>
													{article.pmid}
												</a>
											</td>
											<td className="p-4 align-top">
												<h4 className="font-bold text-gray-900 text-sm leading-tight mb-1 group-hover:text-green-600 transition-colors">
													{article.title}
												</h4>
												<p className="text-xs text-gray-500 line-clamp-1">
													{article.authors}
												</p>
											</td>
											<td className="p-4 align-top">
												<p className="text-sm font-medium text-gray-900">
													{article.journalBook}
												</p>
												<p className="text-sm text-gray-500">
													{article.publicationYear}
												</p>
											</td>
											<td className="p-4 pr-6 align-middle">
												<div className="flex gap-1.5 justify-center">
													{(
														[
															["YES", "INCLUDE"],
															["?", "MAYBE"],
															["NO", "EXCLUDE"],
														] as const
													).map(([label, decision]) => (
														<button
															key={decision}
															onClick={() =>
																reviewMutation.mutate({
																	articleId: article.id,
																	projectId,
																	decision,
																})
															}
															className={`flex-1 py-2 rounded-lg border-2 font-bold text-xs transition-all
                                ${
																	existingDecision === decision
																		? DECISION_STYLES[decision]
																		: "border-gray-200 text-gray-400 hover:border-gray-400"
																}`}
														>
															{label}
														</button>
													))}
												</div>
											</td>
										</tr>
									);
								})}
							</tbody>
						</table>
					</div>
				)}
			</div>
		</div>
	);
}
