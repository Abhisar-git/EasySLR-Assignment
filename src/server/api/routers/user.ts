import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";
import bcrypt from "bcryptjs";
import { db } from "~/server/db";

export const userRouter = createTRPCRouter({
	register: publicProcedure
		.input(
			z
				.object({
					name: z.string(),
					email: z.string().email(),
					password: z.string().min(8),
					verifyPassword: z.string(),
                    organization : z.string(),
				})
				.superRefine((data, ctx) => {
					if (data.password !== data.verifyPassword) {
						ctx.addIssue({
							code: z.ZodIssueCode.custom,
							message: "Passwords Don't Match",
							path: ["verifyPassword"],
						});
					}
				}),
		)

		.mutation(async ({ ctx, input }) => {
            const {name , email , password , organization} = input;
            const UserExist = await db.user.findUnique({where : {email}})

            if(UserExist){
                throw new TRPCError({
                    message: "User Already Exist",
                    code : "CONFLICT"
                });
            }
            const HashedPassword = await bcrypt.hash(password , 12);
            const {id} = await db.user.create({
                data : {
                    name,
                    email,
                    hashedPassword : HashedPassword,
                }
            })
            const newSlug = organization.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-")
            await db.organization.create({
                data : {
                    name : organization,
                    slug : newSlug,
                    createdById : id,
                }
            })
            return {
                message : "User Created Successfully"
            }
            
        }),
});
