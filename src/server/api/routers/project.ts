import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { createTRPCRouter, protectedProcedure } from "~/server/api/trpc";

export const projectRouter = createTRPCRouter({
    list : protectedProcedure.query(async ({ctx}) => {
        const orgs = await ctx.db.organization.findFirst({
            where : {
                createdById : ctx.session.user.id
            }
        })
        return await ctx.db.project.findMany({
            where : {
                orgId : orgs?.id
            }
        })
    }),
    create : protectedProcedure.input(
        z.object({
            name : z.string(),
            description : z.string().optional(),
        })
    )
    .mutation(async ({ctx , input}) => {
        const orgs = await ctx.db.organization.findFirst({
            where : {
                createdById : ctx.session.user.id
            }
        })
        if(!orgs) throw new TRPCError({
            code : "NOT_FOUND",
            message : "Organization Not found"
        })
        const {name , description}= input;
        const project = await ctx.db.project.create({
            data: {
                name,
                description,
                orgId : orgs.id,
            }
        })

        await ctx.db.projectMembership.create({
            data : {
                userId : ctx.session.user.id,
                projectId : project.id,
                role : "OWNER"
            }
        })

        return project;

    }),
    get : protectedProcedure.
        input(z.object({
            id : z.string()
        }))
        .query(async ({ctx , input}) => {
            const membership = await ctx.db.projectMembership.findFirst({
                where: { projectId: input.id, userId: ctx.session.user.id }
            });
            if (!membership) {
                throw new TRPCError({ code: "FORBIDDEN", message: "You don't have access to this project." });
            }

            return await ctx.db.project.findFirst({
                where : {
                    id : input.id
                }
            });
        })
})