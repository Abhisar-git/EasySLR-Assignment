import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { createTRPCRouter, protectedProcedure } from "~/server/api/trpc";

export const articleRouter = createTRPCRouter({

	bulkCreate: protectedProcedure
		.input(
			z.array(
				z.object({
					pmid: z.string(),
					title: z.string(),
					authors: z.string(),
					projectId: z.string(),
					citation: z.string().optional(),
					firstAuthor: z.string().optional(),
					journalBook: z.string().optional(),
					publicationYear: z.number().optional(),
					createDate: z.string().optional(),
					pmcid: z.string().optional(),
					nihmsId: z.string().optional(),
					doi: z.string().optional(),
				}),
			),
		)
		.mutation(async ({ ctx, input }) => {
			const firstInput = input[0];
			if (!firstInput) return { count: 0 };
			const projectId = firstInput.projectId; // All articles in bulkCreate have the same projectId

			const membership = await ctx.db.projectMembership.findFirst({
				where: { projectId, userId: ctx.session.user.id }
			});
			if (!membership) {
				throw new TRPCError({ code: "FORBIDDEN", message: "You don't have access to this project." });
			}

			return await ctx.db.article.createMany({
				data: input,
				skipDuplicates: true,
			});
		}),

	
	list: protectedProcedure
		.input(z.object({ projectId: z.string() }))
		.query(async ({ ctx, input }) => {
			const membership = await ctx.db.projectMembership.findFirst({
				where: { projectId: input.projectId, userId: ctx.session.user.id }
			});
			if (!membership) {
				throw new TRPCError({ code: "FORBIDDEN", message: "You don't have access to this project." });
			}

			return await ctx.db.article.findMany({
				where: { projectId: input.projectId },
				orderBy: { createdAt: "desc" },
				include: { reviews: true }, 
			});
		}),
});
