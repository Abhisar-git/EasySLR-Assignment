import { createTRPCRouter, protectedProcedure } from "~/server/api/trpc";

export const orgRouter = createTRPCRouter({
	getMyOrg: protectedProcedure.query(async ({ ctx }) => {
		return await ctx.db.organization.findFirst({
			where: { createdById: ctx.session.user.id },
		});
	})
});
