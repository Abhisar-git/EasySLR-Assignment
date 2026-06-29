import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { createTRPCRouter, protectedProcedure } from "~/server/api/trpc";

export const reviewRouter = createTRPCRouter({
	// Submit or change a decision on an article (Include / Exclude / Maybe)
	upsert: protectedProcedure
		.input(
			z.object({
				articleId: z.string(),
				projectId: z.string(),
				decision: z.enum(["INCLUDE", "EXCLUDE", "MAYBE"]),
			}),
		)
		.mutation(async ({ ctx, input }) => {
			const membership = await ctx.db.projectMembership.findFirst({
				where: { projectId: input.projectId, userId: ctx.session.user.id }
			});
			if (!membership) {
				throw new TRPCError({ code: "FORBIDDEN", message: "You don't have access to this project." });
			}

			return await ctx.db.review.upsert({
                where : {
                    articleId_userId : {
                        articleId :
                        input.articleId,
                        userId : ctx.session.user.id
                    },
                },
                create : {
                    articleId : input.articleId,
                    userId : ctx.session.user.id,
                    decision : input.decision,
                },
                update : {
                    decision : input.decision,
                }
            })
		}),
});